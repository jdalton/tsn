// lru.c — the lru-cache benchmark (bench/compare/libs/lru-cache/bench.ts + lru-cache's get / #get / set / #set / #evict /
// #moveToTail) written as "ideal static code": the floor of a C back end with static layouts (docs/REPORT-v2gap.md, table 4).
// Options the benchmark never passes (ttl, dispose, fetchMethod, sizes, status) are folded away, as a whole-program
// compiler that knows the constructor's arguments could; what is left is exactly the work the library does on this load.
// Ablations, each one layer of v2's present way swapped in (cc -DBOX etc.; -DALL: all of them):
//   BOX    values are 64-bit NaN-boxed words: every array / map slot holds one, each use checks the tag and unboxes,
//          map keys hash and compare as JS values (SameValueZero), indexes come out of the box as doubles
//   HC     the cache object's fields live in slots found through a per-site inline cache (hidden class compare + slot
//          offset load); keyList / valList are JS arrays (header, length, bounds and hole checks); next / prev typed
//          arrays (kind, bounds checks)
//   CALLS  get / #get / #moveToTail / #connect / #isBackgroundFetch / set / #set / #evict are separate functions called
//          through a function object (code-pointer guard, then the call; not inlined), arguments and result boxed
//   ALLOC  the default option objects (`getOptions = {}`, `setOptions = {}`) are allocated per call (malloc/free: a
//          free-list allocator); strings malloc'd instead of bump-allocated
//   STR    strings: no cached hash (hashed at every map operation), `'k' + n` builds the number's string first and copies
//          both into a new string (two allocations)
// Two more rows that are not v2 layers but what JS semantics cost on this program (Node pays them too, or removes them):
//   MAP    the key map is a JS Map as engines build it: insertion-ordered entries + a bucket array of chains, a deleted
//          entry leaves a hole until the table is rebuilt (V8's OrderedHashMap; v2's TsnColl2 is the same idea); the
//          base program uses an unordered open-addressing table (iteration order is never observed here)
//   OPTS   the default option objects and their destructuring: get() / set() each allocate `{}` and read 3 / 4 absent
//          properties through an inline cache (hidden class + prototype epoch check) before taking the `this.x` default;
//          `metrics.hasSubscribers` is read per call (V8 removes the objects by inlining + escape analysis)
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#ifdef ALL
#define BOX 1
#define HC 1
#define CALLS 1
#define ALLOC 1
#define STR 1
#endif
#ifdef ALLJS
#define BOX 1
#define HC 1
#define CALLS 1
#define ALLOC 1
#define STR 1
#define MAP 1
#define OPTS 1
#endif
#define NOINL __attribute__((noinline))

// ---------------------------------------------------------------- allocation
static char *bp, *be;
static void *bump(size_t n) {
  n = (n + 15) & ~(size_t)15;
  if ((size_t)(be - bp) < n) { size_t c = 1 << 20; bp = malloc(c); be = bp + c; }
  void *r = bp; bp += n; return r;
}
#ifdef ALLOC
#define SALLOC(n) malloc(n)
#else
#define SALLOC(n) bump(n)
#endif

// ---------------------------------------------------------------- strings
typedef struct Str { uint32_t len, hash; char b[]; } Str;
static uint32_t hbytes(const char *p, uint32_t n) { uint32_t h = 2166136261u; for (uint32_t i = 0; i < n; i++) h = (h ^ (uint8_t)p[i]) * 16777619u; return h; }
static int utoa_(char *o, uint32_t v) { char t[12]; int n = 0; do { t[n++] = '0' + v % 10; v /= 10; } while (v); for (int i = 0; i < n; i++) o[i] = t[n - 1 - i]; return n; }
static Str *str_cat_num(char c, uint32_t v) {   // c + String(v)
#ifdef STR
  char t[12]; int n = utoa_(t, v);
  Str *ns = SALLOC(sizeof(Str) + n); ns->len = n; ns->hash = 0; memcpy(ns->b, t, n);   // the number's own string
  Str *s = SALLOC(sizeof(Str) + n + 1); s->len = n + 1; s->hash = 0; s->b[0] = c; memcpy(s->b + 1, ns->b, n);
  return s;
#else
  Str *s = SALLOC(sizeof(Str) + 12); s->b[0] = c; s->len = 1 + utoa_(s->b + 1, v); s->hash = hbytes(s->b, s->len); return s;
#endif
}
static inline uint32_t str_hash(Str *s) {
#ifdef STR
  return hbytes(s->b, s->len);
#else
  return s->hash;
#endif
}
static inline int str_eq(Str *a, Str *b) { return a == b || (a->len == b->len && !memcmp(a->b, b->b, a->len)); }

// ---------------------------------------------------------------- values
#ifdef BOX
typedef uint64_t V;   // NaN-boxing: doubles as themselves; pointers under a tag; undefined a constant
#define TAG_PTR 0xfffc000000000000ull
#define UNDEF 0xfffa000000000000ull
static inline V num(double d) { V v; memcpy(&v, &d, 8); return v; }
static inline int isnum(V v) { return v < 0xfff9000000000000ull; }
static inline double dbl(V v) { double d; memcpy(&d, &v, 8); return d; }
static inline V ptr(void *p) { return TAG_PTR | (uint64_t)(uintptr_t)p; }
static inline int isptr(V v) { return (v & 0xffff000000000000ull) == TAG_PTR; }
static inline void *unp(V v) { return (void *)(uintptr_t)(v & 0x0000ffffffffffffull); }
static NOINL void type_error(void) { fprintf(stderr, "type error\n"); exit(1); }
static inline double D(V v) { if (__builtin_expect(!isnum(v), 0)) type_error(); return dbl(v); }
#define IDX(v) ((uint32_t)D(v))
#define KI(x) num((double)(x))
#define KS(x) ptr(x)
static inline uint32_t vhash(V v) { if (isptr(v)) return str_hash(unp(v)); double d = dbl(v); if (d == 0) d = 0; uint64_t b; memcpy(&b, &d, 8); b ^= b >> 33; b *= 0xff51afd7ed558ccdull; b ^= b >> 33; return (uint32_t)b; }
static inline int vsame(V a, V b) { if (a == b) return 1; if (isptr(a) && isptr(b)) return str_eq(unp(a), unp(b)); if (isnum(a) && isnum(b)) { double x = dbl(a), y = dbl(b); return x == y || (x != x && y != y); } return 0; }
#endif

// ---------------------------------------------------------------- one cache type, instantiated twice (number and string keys)
#define MAX_I 10000
#define MAX_S 1000

#ifdef HC
typedef struct HCls { int id; } HCls;
typedef struct IC { HCls *hc; int off; } IC;
static HCls cache_hc = {1};
typedef struct Obj { HCls *hc; int64_t s[16]; } Obj;   // the cache object: fields in slots
static NOINL int64_t *slow_slot(Obj *o, IC *ic, int off) { ic->hc = o->hc; ic->off = off; return &o->s[off]; }
#define FLD(o, name, ofs) (*({ static IC ic_; Obj *o_ = (o); __builtin_expect(o_->hc == ic_.hc, 1) ? &o_->s[ic_.off] : slow_slot(o_, &ic_, ofs); }))
typedef struct JArr { HCls *hc; uint32_t len, cap; uint64_t *e; } JArr;   // a JS array: elements are boxed words
typedef struct TArr { HCls *hc; int kind; uint32_t len; uint32_t *d; } TArr;   // a Uint32Array
static HCls arr_hc = {2}, ta_hc = {3};
#define HOLE 0xfffe000000000000ull   // an array hole (no element)
static NOINL void bad(void) { fprintf(stderr, "bad\n"); exit(1); }
static inline uint64_t aget(JArr *a, uint32_t i) { if (__builtin_expect(a->hc != &arr_hc || i >= a->len, 0)) bad(); uint64_t v = a->e[i]; if (__builtin_expect(v == HOLE, 0)) bad(); return v; }
static inline void aset(JArr *a, uint32_t i, uint64_t v) { if (__builtin_expect(a->hc != &arr_hc, 0)) bad(); if (i >= a->len) { if (i >= a->cap) bad(); a->len = i + 1; } a->e[i] = v; }
static inline uint32_t tget(TArr *t, uint32_t i) { if (__builtin_expect(t->hc != &ta_hc || t->kind != 7, 0)) bad(); return i < t->len ? t->d[i] : 0; }
static inline void tset(TArr *t, uint32_t i, uint32_t v) { if (__builtin_expect(t->hc != &ta_hc || t->kind != 7, 0)) bad(); if (i < t->len) t->d[i] = v; }
#endif

// key / value types of the two instantiations
#ifdef BOX
typedef V KI_t; typedef V VI_t; typedef V KS_t; typedef V VS_t;
#define KEY_EQ_I(a, b) vsame(a, b)
#define KEY_EQ_S(a, b) vsame(a, b)
#define KEY_H_I(k) vhash(k)
#define KEY_H_S(k) vhash(k)
#define NOKEY UNDEF
#else
typedef int32_t KI_t; typedef int32_t VI_t; typedef Str *KS_t; typedef Str *VS_t;
#define KEY_EQ_I(a, b) ((a) == (b))
#define KEY_EQ_S(a, b) str_eq(a, b)
#define KEY_H_I(k) ((uint32_t)(k) * 2654435761u)
#define KEY_H_S(k) str_hash(k)
#endif

#ifdef MAP
#define DEFINE_CACHE(P, K_t, V_t, KEQ, KH, MAXV)                                                                          \
  /* insertion-ordered entries + buckets of chains (V8's OrderedHashMap) */                                            \
  typedef struct P##Ent { K_t k; int32_t i; int32_t chain; int32_t live; } P##Ent;                                     \
  typedef struct P##Map { uint32_t nb, cap, n, ndel; int32_t *b; P##Ent *e; } P##Map;                                  \
  static void P##rehash(P##Map *m) {                                                                                   \
    uint32_t j = 0; for (uint32_t i = 0; i < m->n; i++) if (m->e[i].live) m->e[j++] = m->e[i];                         \
    m->n = j; m->ndel = 0; for (uint32_t i = 0; i < m->nb; i++) m->b[i] = -1;                                           \
    for (uint32_t i = 0; i < m->n; i++) { uint32_t h = KH(m->e[i].k) & (m->nb - 1); m->e[i].chain = m->b[h]; m->b[h] = i; } \
  }                                                                                                                     \
  static inline int32_t P##find(P##Map *m, K_t k) {                                                                    \
    for (int32_t i = m->b[KH(k) & (m->nb - 1)]; i >= 0; i = m->e[i].chain) if (m->e[i].live && KEQ(m->e[i].k, k)) return i; \
    return -1;                                                                                                          \
  }                                                                                                                     \
  static inline int32_t P##map_get(P##Map *m, K_t k) { int32_t i = P##find(m, k); return i < 0 ? -1 : m->e[i].i; }    \
  static inline void P##map_set(P##Map *m, K_t k, int32_t v) {                                                         \
    int32_t i = P##find(m, k); if (i >= 0) { m->e[i].i = v; return; }                                                  \
    if (m->n == m->cap) P##rehash(m);                                                                                  \
    uint32_t h = KH(k) & (m->nb - 1); P##Ent *e = &m->e[m->n]; e->k = k; e->i = v; e->live = 1; e->chain = m->b[h]; m->b[h] = m->n++; \
  }                                                                                                                     \
  static inline void P##map_del(P##Map *m, K_t k) { int32_t i = P##find(m, k); if (i >= 0) { m->e[i].live = 0; m->ndel++; } }
#else
#define DEFINE_CACHE(P, K_t, V_t, KEQ, KH, MAXV)                                                                          \
  /* the key map: open addressing, linear probing, backward-shift deletion (JS Map: SameValueZero keys) */               \
  typedef struct P##Ent { K_t k; int32_t i; int32_t used; } P##Ent;                                                     \
  typedef struct P##Map { uint32_t cap; P##Ent *e; } P##Map;                                                            \
  static inline int32_t P##map_get(P##Map *m, K_t k) {                                                                  \
    uint32_t j = KH(k) & (m->cap - 1);                                                                                  \
    for (;; j = (j + 1) & (m->cap - 1)) { P##Ent *e = &m->e[j]; if (!e->used) return -1; if (KEQ(e->k, k)) return e->i; } \
  }                                                                                                                     \
  static inline void P##map_set(P##Map *m, K_t k, int32_t i) {                                                          \
    uint32_t j = KH(k) & (m->cap - 1);                                                                                  \
    for (;; j = (j + 1) & (m->cap - 1)) { P##Ent *e = &m->e[j]; if (!e->used) { e->used = 1; e->k = k; e->i = i; return; } if (KEQ(e->k, k)) { e->i = i; return; } } \
  }                                                                                                                     \
  static inline void P##map_del(P##Map *m, K_t k) {                                                                     \
    uint32_t c = m->cap - 1, j = KH(k) & c;                                                                             \
    for (;; j = (j + 1) & c) { if (!m->e[j].used) return; if (KEQ(m->e[j].k, k)) break; }                              \
    for (uint32_t i = j, n = (j + 1) & c;; n = (n + 1) & c) {                                                           \
      if (!m->e[n].used) { m->e[i].used = 0; return; }                                                                  \
      uint32_t h = KH(m->e[n].k) & c;                                                                                   \
      if (((n - h) & c) >= ((n - i) & c)) { m->e[i] = m->e[n]; i = n; }                                                 \
    }                                                                                                                   \
  }
#endif

DEFINE_CACHE(I, KI_t, VI_t, KEY_EQ_I, KEY_H_I, MAX_I)
DEFINE_CACHE(S, KS_t, VS_t, KEY_EQ_S, KEY_H_S, MAX_S)

// The cache object. Ideal: a struct. HC: an Obj whose slots hold the same fields.
#ifndef HC
typedef struct Cache {
  uint32_t max, size, head, tail, nfree; uint64_t moves;
  void *keyMap; void *keyList, *valList; uint32_t *next, *prev, *free;
} Cache;
#define F(c, f, off) ((c)->f)
#define KL(c, T, i) (((T *)(c)->keyList)[i])
#define VL(c, T, i) (((T *)(c)->valList)[i])
#define SET_KL(c, T, i, v) (((T *)(c)->keyList)[i] = (v))
#define SET_VL(c, T, i, v) (((T *)(c)->valList)[i] = (v))
#define NX(c, i) ((c)->next[i])
#define PV(c, i) ((c)->prev[i])
#define SET_NX(c, i, v) ((c)->next[i] = (v))
#define SET_PV(c, i, v) ((c)->prev[i] = (v))
#else
typedef Obj Cache;
enum { O_MAX, O_SIZE, O_HEAD, O_TAIL, O_NFREE, O_MOVES, O_MAP, O_KL, O_VL, O_NX, O_PV, O_FREE, O_HASFETCH, O_TTLS };
#define F(c, f, off) FLD(c, f, off)
#define KL(c, T, i) ((T)aget((JArr *)(uintptr_t)FLD(c, keyList, O_KL), i))
#define VL(c, T, i) ((T)aget((JArr *)(uintptr_t)FLD(c, valList, O_VL), i))
#define SET_KL(c, T, i, v) aset((JArr *)(uintptr_t)FLD(c, keyList, O_KL), i, (uint64_t)(v))
#define SET_VL(c, T, i, v) aset((JArr *)(uintptr_t)FLD(c, valList, O_VL), i, (uint64_t)(v))
#define NX(c, i) tget((TArr *)(uintptr_t)FLD(c, next, O_NX), i)
#define PV(c, i) tget((TArr *)(uintptr_t)FLD(c, prev, O_PV), i)
#define SET_NX(c, i, v) tset((TArr *)(uintptr_t)FLD(c, next, O_NX), i, v)
#define SET_PV(c, i, v) tset((TArr *)(uintptr_t)FLD(c, prev, O_PV), i, v)
#endif
#ifdef HC
#define FMAX(c) F(c, max, O_MAX)
#define FSIZE(c) F(c, size, O_SIZE)
#define FHEAD(c) F(c, head, O_HEAD)
#define FTAIL(c) F(c, tail, O_TAIL)
#define FNFREE(c) F(c, nfree, O_NFREE)
#define FMOVES(c) F(c, moves, O_MOVES)
#define FMAP(c) ((void *)(uintptr_t)F(c, keyMap, O_MAP))
#define FHASFETCH(c) F(c, hasFetch, O_HASFETCH)
#define FTTLS(c) F(c, ttls, O_TTLS)
#else
#define FMAX(c) ((c)->max)
#define FSIZE(c) ((c)->size)
#define FHEAD(c) ((c)->head)
#define FTAIL(c) ((c)->tail)
#define FNFREE(c) ((c)->nfree)
#define FMOVES(c) ((c)->moves)
#define FMAP(c) ((c)->keyMap)
#define FHASFETCH(c) 0
#define FTTLS(c) 0
#endif

static Cache *cache_new(uint32_t max, size_t ksz) {
  uint32_t cap = 1; while (cap < max * 2) cap <<= 1;
#ifdef MAP
  struct { uint32_t nb, cap, n, ndel; int32_t *b; void *e; } *m = calloc(1, 32);
  m->nb = cap / 2; m->cap = cap; m->b = malloc(m->nb * 4); for (uint32_t i = 0; i < m->nb; i++) m->b[i] = -1; m->e = calloc(cap, 32);
#else
  struct { uint32_t cap; void *e; } *m = calloc(1, 16); m->cap = cap; m->e = calloc(cap, 24);
#endif
#ifndef HC
  Cache *c = calloc(1, sizeof *c); c->max = max; c->keyMap = m;
  c->keyList = calloc(max, ksz); c->valList = calloc(max, ksz);
  c->next = calloc(max, 4); c->prev = calloc(max, 4); c->free = calloc(max, 4);
#else
  (void)ksz;
  Cache *c = calloc(1, sizeof *c); c->hc = &cache_hc; c->s[O_MAX] = max; c->s[O_MAP] = (int64_t)(uintptr_t)m;
  JArr *kl = calloc(1, sizeof *kl); kl->hc = &arr_hc; kl->cap = max; kl->e = malloc(max * 8); for (uint32_t i = 0; i < max; i++) kl->e[i] = HOLE; c->s[O_KL] = (int64_t)(uintptr_t)kl;
  JArr *vl = calloc(1, sizeof *vl); vl->hc = &arr_hc; vl->cap = max; vl->e = malloc(max * 8); for (uint32_t i = 0; i < max; i++) vl->e[i] = HOLE; c->s[O_VL] = (int64_t)(uintptr_t)vl;
  TArr *nx = calloc(1, sizeof *nx); nx->hc = &ta_hc; nx->kind = 7; nx->len = max; nx->d = calloc(max, 4); c->s[O_NX] = (int64_t)(uintptr_t)nx;
  TArr *pv = calloc(1, sizeof *pv); pv->hc = &ta_hc; pv->kind = 7; pv->len = max; pv->d = calloc(max, 4); c->s[O_PV] = (int64_t)(uintptr_t)pv;
  c->s[O_FREE] = (int64_t)(uintptr_t)calloc(max, 4);
#endif
  return c;
}

// ---------------------------------------------------------------- the library's methods
#ifdef CALLS
#define M static NOINL
#else
#define M static inline __attribute__((always_inline))
#endif
#ifdef OPTS
typedef struct OptObj { void *hc; } OptObj;
static int empty_hc; static volatile uint64_t proto_epoch = 7; static volatile int metrics_has_subscribers;
static NOINL int absent_slow(void) { return 0; }
// an absent property of `{}` through the site's cache: the object's class and the prototype epoch, then the default
#define ABSENT(o) ({ static struct { void *hc; uint64_t ep; } ic_ = { &empty_hc, 7 }; \
  __builtin_expect(((OptObj *)(o))->hc == ic_.hc && ic_.ep == proto_epoch, 1) ? 0 : absent_slow(); })
#ifdef ALLOC
static inline void *opts_new(void) { OptObj *o = malloc(48); memset(o, 0, 48); o->hc = &empty_hc; return o; }   // `= {}`
static inline void opts_done(void *o) { free(o); }   // (dies young: what a collector would reclaim)
#else
static char nursery[1 << 20]; static size_t nur;   // a young generation where nothing survives: bump, wrap around
static inline void *opts_new(void) { if (nur + 48 > sizeof nursery) nur = 0; OptObj *o = (OptObj *)(nursery + nur); nur += 48; memset(o, 0, 48); o->hc = &empty_hc; return o; }
#define opts_done(o) ((void)(o))
#endif
#define OPTS_GET(c, o) ((void)metrics_has_subscribers, (void)ABSENT(o), (void)ABSENT(o), (void)ABSENT(o), (void)ABSENT(o))      /* status, allowStale, updateAgeOnGet, noDeleteOnStaleGet */
#define OPTS_SET(c, o) ((void)metrics_has_subscribers, (void)ABSENT(o), (void)ABSENT(o), (void)ABSENT(o), (void)ABSENT(o), (void)ABSENT(o), (void)ABSENT(o))   /* status, ttl, start, noDisposeOnSet, sizeCalculation, noUpdateTTL */
#else
#define opts_new() NULL
#define opts_done(o) ((void)(o))
#define OPTS_GET(c, o) ((void)0)
#define OPTS_SET(c, o) ((void)0)
#endif

#define DEFINE_METHODS(P, K_t, V_t, NONE)                                                                               \
  M void P##connect(Cache *c, uint32_t p, uint32_t n) { SET_PV(c, n, p); SET_NX(c, p, n); }                            \
  M void P##moveToTail(Cache *c, uint32_t index) {                                                                     \
    if (index != FTAIL(c)) {                                                                                           \
      FMOVES(c)++;                                                                                                     \
      if (index == FHEAD(c)) FHEAD(c) = NX(c, index);                                                                  \
      else P##connect(c, PV(c, index), NX(c, index));                                                                  \
      P##connect(c, FTAIL(c), index);                                                                                  \
      FTAIL(c) = index;                                                                                                \
    }                                                                                                                  \
  }                                                                                                                    \
  M int P##isBackgroundFetch(Cache *c, V_t v) { (void)v; return FHASFETCH(c) ? 1 : 0; }                                \
  M uint32_t P##evict(Cache *c) {                                                                                      \
    uint32_t head = FHEAD(c); FMOVES(c)++;                                                                             \
    K_t k = KL(c, K_t, head); V_t v = VL(c, V_t, head);                                                                \
    (void)P##isBackgroundFetch(c, v);                                                                                  \
    if (FSIZE(c) == 1) { FHEAD(c) = 0; FTAIL(c) = 0; FNFREE(c) = 0; }                                                  \
    else FHEAD(c) = NX(c, head);                                                                                       \
    P##map_del((P##Map *)FMAP(c), k);                                                                                  \
    FSIZE(c)--;                                                                                                        \
    return head;                                                                                                       \
  }                                                                                                                    \
  M int P##get_(Cache *c, K_t k, void *opts, V_t *out) {                                                               \
    OPTS_GET(c, opts);                                                                                                 \
    int32_t index = P##map_get((P##Map *)FMAP(c), k);                                                                  \
    if (index < 0) return 0;                                                                                           \
    V_t value = VL(c, V_t, index);                                                                                     \
    int fetching = P##isBackgroundFetch(c, value);                                                                     \
    if (FTTLS(c)) return 0;   /* #isStale: no ttls */                                                                  \
    P##moveToTail(c, index);                                                                                           \
    *out = fetching ? NONE : value;                                                                                    \
    return 1;                                                                                                          \
  }                                                                                                                    \
  M int P##get(Cache *c, K_t k, V_t *out) {                                                                            \
    void *opts = opts_new(); int r = P##get_(c, k, opts, out); opts_done(opts); return r;                              \
  }                                                                                                                    \
  M void P##set_(Cache *c, K_t k, V_t v, void *opts) {                                                                 \
    OPTS_SET(c, opts); (void)P##isBackgroundFetch(c, v);                                                               \
    int32_t index = FSIZE(c) == 0 ? -1 : P##map_get((P##Map *)FMAP(c), k);                                            \
    if (index < 0) {                                                                                                   \
      index = FSIZE(c) == 0 ? (int32_t)FTAIL(c) : FNFREE(c) != 0 ? -1 : FSIZE(c) == FMAX(c) ? (int32_t)P##evict(c) : (int32_t)FSIZE(c); \
      SET_KL(c, K_t, index, k); SET_VL(c, V_t, index, v);                                                              \
      P##map_set((P##Map *)FMAP(c), k, index);                                                                         \
      SET_NX(c, FTAIL(c), index); SET_PV(c, index, FTAIL(c)); FTAIL(c) = index; FSIZE(c)++;                            \
    } else {                                                                                                           \
      P##moveToTail(c, index);                                                                                         \
      V_t old = VL(c, V_t, index);                                                                                     \
      if (!(old == v)) { (void)P##isBackgroundFetch(c, old); SET_VL(c, V_t, index, v); }                               \
    }                                                                                                                  \
  }                                                                                                                    \
  M void P##set(Cache *c, K_t k, V_t v) { void *opts = opts_new(); P##set_(c, k, v, opts); opts_done(opts); }

#ifdef BOX
DEFINE_METHODS(I, KI_t, VI_t, UNDEF)
DEFINE_METHODS(S, KS_t, VS_t, UNDEF)
#else
DEFINE_METHODS(I, KI_t, VI_t, 0)
DEFINE_METHODS(S, KS_t, VS_t, NULL)
#endif

#ifdef CALLS
// calls through function objects: the guard of a predicted direct call (is the callee the expected code) — the callee
// pointer is loaded from the cache object's prototype, so the compiler cannot see through it
typedef struct Fn { void *code; } Fn;
static Fn fn_iget = {(void *)Iget}, fn_iset = {(void *)Iset}, fn_sget = {(void *)Sget}, fn_sset = {(void *)Sset};
static Fn *volatile proto_iget = &fn_iget, *volatile proto_iset = &fn_iset, *volatile proto_sget = &fn_sget, *volatile proto_sset = &fn_sset;
#define CALL(fp, f, ...) ({ Fn *f_ = (fp); if (__builtin_expect(f_->code != (void *)f, 0)) bad2(); f(__VA_ARGS__); })
static NOINL void bad2(void) { exit(3); }
#else
#define CALL(fp, f, ...) f(__VA_ARGS__)
#endif

int main(void) {
  const int N = 4000000;
  Cache *c = cache_new(MAX_I, sizeof(KI_t)), *s = cache_new(MAX_S, sizeof(KS_t));
  uint32_t seed = 12345;
  int64_t hits = 0, misses = 0, sum = 0;
  for (int i = 0; i < N; i++) {
    seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5;
    uint32_t r = seed;
    int32_t k = r % 30000;
    if ((r >> 20) % 10 < 7) {
#ifdef BOX
      V v; int got = CALL(proto_iget, Iget, c, KI(k), &v);
      if (!got || v == UNDEF) misses++; else { hits++; sum = (int64_t)(sum + D(v)) % 1000000007; }
#else
      int32_t v; int got = CALL(proto_iget, Iget, c, k, &v);
      if (!got) misses++; else { hits++; sum = (sum + v) % 1000000007; }
#endif
    } else {
#ifdef BOX
      CALL(proto_iset, Iset, c, KI(k), KI(i));
#else
      CALL(proto_iset, Iset, c, k, i);
#endif
    }
    if (i % 16 == 0) {
      Str *sk = str_cat_num('k', (r >> 8) % 3000);
#ifdef BOX
      V sv; int got = CALL(proto_sget, Sget, s, KS(sk), &sv);
      if (!got) CALL(proto_sset, Sset, s, KS(sk), KS(str_cat_num('v', i)));
      else sum = (sum + ((Str *)unp(sv))->len) % 1000000007;
#else
      Str *sv; int got = CALL(proto_sget, Sget, s, sk, &sv);
      if (!got) CALL(proto_sset, Sset, s, sk, str_cat_num('v', i));
      else sum = (sum + sv->len) % 1000000007;
#endif
    }
  }
  printf("hits %lld misses %lld sum %lld size %u %u\n", (long long)hits, (long long)misses, (long long)sum, (unsigned)FSIZE(c), (unsigned)FSIZE(s));
  return 0;
}
