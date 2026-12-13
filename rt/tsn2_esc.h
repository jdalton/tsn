// tsn2_esc.h — the escape census (TSN_V2_ESC_COUNT=1 at build time, src/esccount.rs; docs/REPORT-v2stack.md; design-v2-ir.md
// §12.4 step 1). Measurement only: never in an ordinary build (every hook below is behind TSN2_ESC).
//
// Question: how many allocations (and bytes) never outlive the C frame of the generated function that made them, per place?
// Model:
//  - Every generated function pushes a frame on entry and pops it on every exit (TSN2_ESC_ENTER: a cleanup variable). A frame is
//    (depth, id); ids are never reused. Runtime C code pushes nothing: what the runtime allocates belongs to the innermost
//    generated frame (a `new C()` wrapper, an array made by a runtime helper, ...).
//  - Every block the GC hands out gets a record (side table by payload address): its place (the generated instruction running:
//    tsn2_esc_cur), its frame, and its "life": the shallowest frame depth it must survive to (initially its own depth).
//  - Life only goes down (towards 0 = forever). It goes down when the value
//      * is stored into a heap block (tsn2_wb: the container's life; a container outside the heap or without record: 0),
//      * is stored into a module variable (generated StoreMod: 0),
//      * is seen by generated code in a frame shallower than its own, or after its frame died (the result of every instruction
//        is checked: call results, values read back out of containers, caught exceptions, generator resumptions).
//    When an object's life goes below its own depth it has escaped (once; the cause is the first one). When a block's life goes
//    down, every block it references (walked with the collector's tracers) goes down to the same life: a literal stored in a
//    fresh array that is then returned escapes with it.
//  - A value given as argument (or receiver) to a call whose target is not known statically is flagged UNK; to a C runtime /
//    native function RT. Objects that never escape but carry a flag are what a static summary analysis would lose.
// Known holes (each makes "local" an over-estimate): values stored by the runtime into malloc'd tables or registered roots
// without a barrier and read back by the runtime only; stores without a barrier into a block allocated since the last call
// (the collector's rule 4) are covered by the walk only when the container's life goes down later.
// Dump at exit to $TSN_V2_ESC_OUT (stderr when unset), one line per (place, category): tools/v2-esc.py reads it.
#ifndef TSN2_ESC_H
#define TSN2_ESC_H
#ifdef TSN2_ESC
#include <sys/mman.h>
enum { TSN2_ESF_GEN = 1 };   // the place is in a generator / async body (its frame is on the heap: not stackable in step 1)
// categories
// (strings by what they are when the next allocation happens: one character, a slice view, a rope / concatenation, other flat)
enum { TSN2_EC_LIT, TSN2_EC_INST, TSN2_EC_FN, TSN2_EC_CELL, TSN2_EC_ARR, TSN2_EC_VALS, TSN2_EC_ITER, TSN2_EC_PLAINRT, TSN2_EC_STR, TSN2_EC_OTHER, TSN2_EC_RAW,
       TSN2_EC_STR1, TSN2_EC_STRSLICE, TSN2_EC_STRROPE, TSN2_EC_N };
static const char *const tsn2_esc_cname[TSN2_EC_N] = { "lit", "inst", "fn", "cell", "arr", "vals", "iter", "plainrt", "str", "other", "raw", "str1", "strslice", "strrope" };
// final lengths of local arrays (read when the frame that made them returns): 0, 1, 2, 3-4, 5-8, 9-16, 17-64, more
#define TSN2_EAL 8
// causes
enum { TSN2_ER_RET, TSN2_ER_STORE, TSN2_ER_GLOBAL, TSN2_ER_THROW, TSN2_ER_LATE, TSN2_ER_N };
static const char *const tsn2_esc_rname[TSN2_ER_N] = { "ret", "store", "global", "throw", "late" };
// record flags
enum { TSN2_EF_ESC = 1, TSN2_EF_UNK = 2, TSN2_EF_RT = 4, TSN2_EF_SET = 8 /* counted (category known) */, TSN2_EF_STL = 16 /* stored into another block of a live frame */ };
typedef struct TsnEscC2 { uint64_t n, b, en[TSN2_ER_N], eb[TSN2_ER_N], un, ub, rn, rb, sn, sb; } TsnEscC2;
typedef struct TsnEscR2 { TsnEsc2 *site; uint64_t fid; uint32_t cdep, life; uint32_t bytes; uint8_t cat, flags, pad[2]; } TsnEscR2;
TSN2_VAR TsnEsc2 tsn2_esc_start TSN2_I(= { "startup", "(runtime)", 0, 0 });
TSN2_VAR TsnEscR2 *tsn2_esc_recs;
TSN2_VAR uint64_t *tsn2_esc_ids;      // frame id by depth
TSN2_VAR uint64_t tsn2_esc_nfid;
TSN2_VAR TsnEscC2 *tsn2_esc_cnt; TSN2_VAR size_t tsn2_esc_ccap;   // by site index * TSN2_EC_N
TSN2_VAR TsnEsc2 **tsn2_esc_sites; TSN2_VAR uint32_t tsn2_esc_nsites;
TSN2_VAR void *tsn2_esc_pend;        // the last block allocated: its category is known once its class is stored
TSN2_VAR void **tsn2_esc_wl; TSN2_VAR uint32_t *tsn2_esc_wll; TSN2_VAR size_t tsn2_esc_nwl, tsn2_esc_cwl; TSN2_VAR uint32_t tsn2_esc_wlife;
TSN2_VAR uint64_t tsn2_esc_maxdep;
TSN2_VAR uint64_t *tsn2_esc_bits;
TSN2_VAR uint64_t *tsn2_esc_alen;     // by site index * TSN2_EAL: local arrays by final length
TSN2_VAR void **tsn2_esc_arrs; TSN2_VAR uint64_t *tsn2_esc_arrf; TSN2_VAR size_t tsn2_esc_narr, tsn2_esc_carr;   // arrays made, not yet looked at
TSN2_VAR uint32_t *tsn2_esc_amark;    // by depth: tsn2_esc_narr when the frame was entered     // one bit per heap granule: a block handed out since starts here (cleared under newer blocks)

#define TSN2_ESC_MAXDEP (1u << 22)
static inline TsnEscR2 *tsn2_esc_rec(const void *p) { return &tsn2_esc_recs[((uintptr_t)p - (uintptr_t)tsn2_gc.lo) >> 4]; }
static inline bool tsn2_esc_inheap(const void *p) { return tsn2_esc_recs && (uintptr_t)p - (uintptr_t)tsn2_gc.lo < (uintptr_t)(tsn2_gc.hi - tsn2_gc.lo); }
TSN2_FN TSN2_RCOLD void tsn2_esc_init(void) {
  if (tsn2_esc_recs) return;
#ifndef MAP_ANONYMOUS
#define MAP_ANONYMOUS MAP_ANON
#endif
#ifndef MAP_NORESERVE
#define MAP_NORESERVE 0
#endif
  tsn2_esc_recs = (TsnEscR2 *)mmap(NULL, (TSN2_HEAP_RESERVE >> 4) * sizeof(TsnEscR2), PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
  tsn2_esc_ids = (uint64_t *)mmap(NULL, TSN2_ESC_MAXDEP * 8, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
  tsn2_esc_bits = (uint64_t *)mmap(NULL, TSN2_HEAP_RESERVE >> 6, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
  tsn2_esc_amark = (uint32_t *)mmap(NULL, TSN2_ESC_MAXDEP * 4, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
  if (tsn2_esc_amark == MAP_FAILED || tsn2_esc_bits == MAP_FAILED || tsn2_esc_recs == MAP_FAILED || tsn2_esc_ids == MAP_FAILED) { fputs("tsn: escape census: mmap failed\n", stderr); abort(); }
}
static inline TsnEscC2 *tsn2_esc_c(TsnEsc2 *s, int cat) {
  if (!s->idx) {
    s->idx = ++tsn2_esc_nsites;
    if ((size_t)s->idx >= tsn2_esc_ccap) {
      size_t n = tsn2_esc_ccap ? tsn2_esc_ccap * 2 : 4096;
      tsn2_esc_cnt = (TsnEscC2 *)realloc(tsn2_esc_cnt, n * TSN2_EC_N * sizeof(TsnEscC2));
      memset(tsn2_esc_cnt + tsn2_esc_ccap * TSN2_EC_N, 0, (n - tsn2_esc_ccap) * TSN2_EC_N * sizeof(TsnEscC2));
      tsn2_esc_sites = (TsnEsc2 **)realloc(tsn2_esc_sites, n * sizeof(void *));
      tsn2_esc_alen = (uint64_t *)realloc(tsn2_esc_alen, n * TSN2_EAL * sizeof(uint64_t));
      memset(tsn2_esc_alen + tsn2_esc_ccap * TSN2_EAL, 0, (n - tsn2_esc_ccap) * TSN2_EAL * sizeof(uint64_t));
      tsn2_esc_ccap = n;
    }
    tsn2_esc_sites[s->idx] = s;
  }
  return &tsn2_esc_cnt[(size_t)s->idx * TSN2_EC_N + cat];
}
TSN2_FN int tsn2_esc_cat(void *p, TsnEsc2 *s) {
  TsnGcHdr2 *h = TSN2_HDR(p);
  const char *op = s->op;
  switch (h->kind) {
  case TSN2_GK_STR: {
    TsnStr2 *x = (TsnStr2 *)p;
    if (x->kind == TSN2_SROPE) return x->pad == TSN2_SLICE ? TSN2_EC_STRSLICE : TSN2_EC_STRROPE;
    return x->len == 1 ? TSN2_EC_STR1 : TSN2_EC_STR;
  }
  case TSN2_GK_VALS: return (!strcmp(op, "cell") && h->words == 1) ? TSN2_EC_CELL : TSN2_EC_VALS;
  case TSN2_GK_OBJ: break;
  default: return TSN2_EC_RAW;
  }
  TsnHC2 *hc = ((TsnObj2 *)p)->hc;
  if (!hc) return TSN2_EC_OTHER;
  switch (hc->kind) {
  case TSN2_K_PLAIN:
    if (!strcmp(op, "lit") || !strcmp(op, "spread")) return TSN2_EC_LIT;
    if (!strcmp(op, "new")) return TSN2_EC_INST;
    if (!strcmp(op, "iter")) return TSN2_EC_ITER;
    return TSN2_EC_PLAINRT;
  case TSN2_K_FUNC: return TSN2_EC_FN;
  case TSN2_K_ARRAY: return TSN2_EC_ARR;
  case 7: case 9: case 0x49: case 0x4c: return TSN2_EC_ITER;
  default: return TSN2_EC_OTHER;
  }
}
// count the pending block (its class is stored by now)
TSN2_FN void tsn2_esc_settle(void) {
  void *p = tsn2_esc_pend;
  if (!p) return;
  tsn2_esc_pend = NULL;
  TsnEscR2 *r = tsn2_esc_rec(p);
  if (r->flags & TSN2_EF_SET) return;
  r->cat = (uint8_t)tsn2_esc_cat(p, r->site);
  r->flags |= TSN2_EF_SET;
  TsnEscC2 *c = tsn2_esc_c(r->site, r->cat);
  c->n++; c->b += r->bytes;
  if (r->cat == TSN2_EC_ARR) {
    if (tsn2_esc_narr == tsn2_esc_carr) {
      tsn2_esc_carr = tsn2_esc_carr ? tsn2_esc_carr * 2 : 4096;
      tsn2_esc_arrs = (void **)realloc(tsn2_esc_arrs, tsn2_esc_carr * sizeof(void *)); tsn2_esc_arrf = (uint64_t *)realloc(tsn2_esc_arrf, tsn2_esc_carr * 8);
    }
    tsn2_esc_arrs[tsn2_esc_narr] = p; tsn2_esc_arrf[tsn2_esc_narr++] = r->fid;
  }
}
// a frame returns: the arrays it made that are still local, by length (those of outer frames stay listed)
TSN2_FN __attribute__((noinline)) void tsn2_esc_arrays(uint32_t d) {
  size_t k = tsn2_esc_amark[d];
  for (size_t i = k; i < tsn2_esc_narr; i++) {
    void *p = tsn2_esc_arrs[i];
    TsnEscR2 *r = tsn2_esc_rec(p);
    if (!r->site || r->fid != tsn2_esc_arrf[i]) continue;   // gone (the memory holds another block)
    if (r->cdep < d) { tsn2_esc_arrs[k] = p; tsn2_esc_arrf[k++] = tsn2_esc_arrf[i]; continue; }
    if (r->flags & TSN2_EF_ESC) continue;
    uint32_t n = ((TsnArr2 *)p)->len;
    int b = n == 0 ? 0 : n == 1 ? 1 : n == 2 ? 2 : n <= 4 ? 3 : n <= 8 ? 4 : n <= 16 ? 5 : n <= 64 ? 6 : 7;
    tsn2_esc_alen[(size_t)r->site->idx * TSN2_EAL + b]++;
  }
  tsn2_esc_narr = k;
}
// called by tsn2_alloc* (tsn2_gc.h) for every block handed out
TSN2_FN void *tsn2_esc_new(void *p, uint8_t kind, size_t w) {
  (void)kind;
  if (!tsn2_esc_recs) tsn2_esc_init();
  tsn2_esc_settle();
  {   // the block's start bit; none inside it (bits of dead blocks this one covers)
    size_t g = ((uintptr_t)p - (uintptr_t)tsn2_gc.lo) >> 3, e = g + w;
    for (size_t k = g + 1; k <= e && k < g + 1 + 64 * 1024; ) {
      if (!(k & 63) && k + 64 <= e + 1) { tsn2_esc_bits[k >> 6] = 0; k += 64; }
      else { tsn2_esc_bits[k >> 6] &= ~(1ull << (k & 63)); k++; }
    }
    tsn2_esc_bits[g >> 6] |= 1ull << (g & 63);
  }
  TsnEscR2 *r = tsn2_esc_rec(p);
  TsnEsc2 *s = tsn2_esc_cur ? tsn2_esc_cur : &tsn2_esc_start;
  uint32_t d = tsn2_esc_dep;
  *r = (TsnEscR2){ s, tsn2_esc_ids[d], d, d, (uint32_t)((w + 1) * 8), 0, 0, { 0, 0 } };
  tsn2_esc_pend = p;
  return p;
}
static inline void tsn2_esc_unflag(TsnEscR2 *r) {
  TsnEscC2 *c = tsn2_esc_c(r->site, r->cat);
  if (r->flags & TSN2_EF_UNK) { c->un--; c->ub -= r->bytes; }
  else if (r->flags & TSN2_EF_RT) { c->rn--; c->rb -= r->bytes; }
}
// the block a word refers to (a tagged pointer or a raw, possibly interior, pointer into the heap), or NULL
static inline void *tsn2_esc_block(uint64_t w) {
  uint64_t t = w >> 48;
  if (t == TSN2_STR || t == TSN2_OBJ || t == TSN2_BIG || t == TSN2_SYM) {
    void *p = (void *)(uintptr_t)(w & TSN2_PTRMASK);
    return tsn2_esc_inheap(p) ? p : NULL;   // a tagged pointer is a block's payload address
  }
  if (t || !w || !tsn2_esc_inheap((void *)(uintptr_t)w)) return NULL;
  // the nearest start at or below w (a raw pointer: a payload or an interior address)
  size_t g = (w - (uintptr_t)tsn2_gc.lo) >> 3, k = g >> 6;
  uint64_t m = tsn2_esc_bits[k] & ((g & 63) == 63 ? ~0ull : (2ull << (g & 63)) - 1);
  for (int n = 0; !m; n++) { if (!k || n > 1 << 14) return NULL; m = tsn2_esc_bits[--k]; }
  char *p = tsn2_gc.lo + ((k * 64 + 63 - (size_t)__builtin_clzll(m)) << 3);
  TsnGcHdr2 *h = TSN2_HDR(p);
  if (h->kind == TSN2_GK_FREE || (uintptr_t)w >= (uintptr_t)p + (size_t)h->words * 8) return NULL;
  return p;
}
// a block met by the walk (tsn2_gc_mark while tsn2_esc_walk is set)
TSN2_FN void tsn2_esc_child(void *p) {
  if (!tsn2_esc_inheap(p)) return;
  TsnEscR2 *r = tsn2_esc_rec(p);
  if (!r->site || r->life <= tsn2_esc_wlife) return;
  if (tsn2_esc_nwl == tsn2_esc_cwl) { tsn2_esc_cwl = tsn2_esc_cwl ? tsn2_esc_cwl * 2 : 1024; tsn2_esc_wl = (void **)realloc(tsn2_esc_wl, tsn2_esc_cwl * sizeof(void *)); }
  tsn2_esc_wl[tsn2_esc_nwl++] = p;
}
static inline void tsn2_esc_lower(void *p, uint32_t life, int why) {
  TsnEscR2 *r = tsn2_esc_rec(p);
  if (!r->site || life >= r->life) return;
  if (p == tsn2_esc_pend) tsn2_esc_settle();
  r->life = life;
  if (!(r->flags & TSN2_EF_ESC) && life < r->cdep) {
    r->flags |= TSN2_EF_ESC;
    if (r->flags & TSN2_EF_SET) { tsn2_esc_unflag(r); if (r->flags & TSN2_EF_STL) { TsnEscC2 *s = tsn2_esc_c(r->site, r->cat); s->sn--; s->sb -= r->bytes; } TsnEscC2 *c = tsn2_esc_c(r->site, r->cat); c->en[why]++; c->eb[why] += r->bytes; }
  }
  // its references
  TsnGcHdr2 *h = TSN2_HDR(p);
  if (h->kind == TSN2_GK_RAW || (h->kind == TSN2_GK_STR && ((TsnStr2 *)p)->kind != TSN2_SROPE)) return;
  if (h->kind == TSN2_GK_OBJ && !((TsnObj2 *)p)->hc) return;
  size_t base = tsn2_esc_nwl;
  uint32_t sl = tsn2_esc_wlife; tsn2_esc_wlife = life;
  tsn2_esc_walk = 1; tsn2_trace_block(p); tsn2_esc_walk = 0;
  tsn2_esc_wlife = sl;
  (void)base;
}
TSN2_FN __attribute__((noinline)) void tsn2_esc_raise(void *p, uint32_t life, int why) {
  size_t base = tsn2_esc_nwl;
  tsn2_esc_lower(p, life, why);
  while (tsn2_esc_nwl > base) { void *q = tsn2_esc_wl[--tsn2_esc_nwl]; tsn2_esc_lower(q, life, why); }
}
// after a store into the heap (tsn2_wb)
TSN2_FN __attribute__((noinline)) void tsn2_esc_store(const void *slot) {
  if (!tsn2_esc_recs) return;
  void *v = tsn2_esc_block(*(const uint64_t *)slot);
  if (!v) return;
  if (v == tsn2_esc_pend) tsn2_esc_settle();
  void *c = tsn2_esc_block((uint64_t)(uintptr_t)slot);
  TsnEscR2 *cr = c ? tsn2_esc_rec(c) : NULL;
  if (cr && cr->site) tsn2_esc_raise(v, cr->life, TSN2_ER_STORE);
  else tsn2_esc_raise(v, 0, TSN2_ER_GLOBAL);
  // still local, but held by another block (which must then be in a frame too; in a loop, a growing container is not stackable)
  TsnEscR2 *r = tsn2_esc_rec(v);
  if (c != v && r->site && (r->flags & (TSN2_EF_SET | TSN2_EF_ESC | TSN2_EF_STL)) == TSN2_EF_SET) {
    r->flags |= TSN2_EF_STL;
    TsnEscC2 *e = tsn2_esc_c(r->site, r->cat); e->sn++; e->sb += r->bytes;
  }
}
TSN2_FN void tsn2_esc_store_range(const void *p, size_t n) { for (size_t i = 0; i < n; i++) tsn2_esc_store((const uint64_t *)p + i); }
// generated code: a module variable stored
TSN2_FN __attribute__((noinline)) void tsn2_esc_global(TsnV v) {
  void *p = tsn2_esc_block(v);
  if (p) tsn2_esc_raise(p, 0, TSN2_ER_GLOBAL);
}
// generated code: the result of an instruction (why: TSN2_ER_RET, or TSN2_ER_THROW for a caught value)
TSN2_FN __attribute__((noinline)) void tsn2_esc_seen_s(TsnV v, int why) {
  void *p = tsn2_esc_block(v);
  if (!p) return;
  TsnEscR2 *r = tsn2_esc_rec(p);
  if (!r->site) return;
  uint32_t d = tsn2_esc_dep;
  if (r->cdep > d) { if (r->life > d) tsn2_esc_raise(p, d, why); }
  else if (tsn2_esc_ids[r->cdep] != r->fid && r->life >= r->cdep) tsn2_esc_raise(p, r->cdep ? r->cdep - 1 : 0, TSN2_ER_LATE);
}
static inline void tsn2_esc_seen(TsnV v, int why) {
  uint64_t t = v >> 48;
  if (t == TSN2_STR || t == TSN2_OBJ) tsn2_esc_seen_s(v, why);
}
// generated code: an argument / receiver of a call whose target is unknown (TSN2_EF_UNK) or a runtime function (TSN2_EF_RT)
TSN2_FN __attribute__((noinline)) void tsn2_esc_arg(TsnV v, int f) {
  uint64_t t = v >> 48;
  if (t != TSN2_OBJ) return;
  void *p = tsn2_esc_block(v);
  if (!p) return;
  if (p == tsn2_esc_pend) tsn2_esc_settle();
  TsnEscR2 *r = tsn2_esc_rec(p);
  if (!r->site || (r->flags & TSN2_EF_ESC) || !(r->flags & TSN2_EF_SET) || (r->flags & TSN2_EF_UNK)) return;
  if (f == TSN2_EF_RT && (r->flags & TSN2_EF_RT)) return;
  tsn2_esc_unflag(r);
  r->flags |= (uint8_t)f;
  TsnEscC2 *c = tsn2_esc_c(r->site, r->cat);
  if (r->flags & TSN2_EF_UNK) { c->un++; c->ub += r->bytes; } else { c->rn++; c->rb += r->bytes; }
}
// frames
static inline uint32_t tsn2_esc_push(void) {
  uint32_t d = ++tsn2_esc_dep;
  if (__builtin_expect(!tsn2_esc_ids, 0)) tsn2_esc_init();
  if (__builtin_expect(d >= TSN2_ESC_MAXDEP, 0)) { fputs("tsn: escape census: frames too deep\n", stderr); abort(); }
  tsn2_esc_ids[d] = ++tsn2_esc_nfid;
  tsn2_esc_amark[d] = (uint32_t)tsn2_esc_narr;
  return d;
}
static inline void tsn2_esc_pop(uint32_t *d) {
  if (tsn2_esc_narr > tsn2_esc_amark[*d]) { if (tsn2_esc_pend) tsn2_esc_settle(); tsn2_esc_arrays(*d); }
  tsn2_esc_dep = *d - 1;
}
#define TSN2_ESC_ENTER uint32_t esc_d_ __attribute__((cleanup(tsn2_esc_pop))) = tsn2_esc_push(); (void)esc_d_
#define TSN2_ESC_AT(op, where, fl) do { static TsnEsc2 es_ = { op, where, fl, 0 }; tsn2_esc_cur = &es_; } while (0)

TSN2_FN void tsn2_esc_dump(void) {
  tsn2_esc_settle();
  const char *fn = getenv("TSN_V2_ESC_OUT");
  FILE *f = fn && *fn ? fopen(fn, "w") : stderr;
  if (!f) f = stderr;
  fprintf(f, "#esc\top\twhere\tflags\tcat\tn\tbytes");
  for (int k = 0; k < TSN2_ER_N; k++) fprintf(f, "\tn_%s", tsn2_esc_rname[k]);
  for (int k = 0; k < TSN2_ER_N; k++) fprintf(f, "\tb_%s", tsn2_esc_rname[k]);
  fprintf(f, "\tn_unk\tb_unk\tn_rt\tb_rt\tn_stl\tb_stl\n");
  for (uint32_t i = 1; i <= tsn2_esc_nsites; i++) {   // local arrays by final length
    uint64_t *a = &tsn2_esc_alen[(size_t)i * TSN2_EAL], t = 0;
    for (int k = 0; k < TSN2_EAL; k++) t += a[k];
    if (!t) continue;
    fprintf(f, "@alen\t%u\t%s\t%s", i, tsn2_esc_sites[i]->op, tsn2_esc_sites[i]->where);
    for (int k = 0; k < TSN2_EAL; k++) fprintf(f, "\t%llu", (unsigned long long)a[k]);
    fputc('\n', f);
  }
  for (uint32_t i = 1; i <= tsn2_esc_nsites; i++) {
    TsnEsc2 *s = tsn2_esc_sites[i];
    for (int c = 0; c < TSN2_EC_N; c++) {
      TsnEscC2 *e = &tsn2_esc_cnt[(size_t)i * TSN2_EC_N + c];
      if (!e->n) continue;
      fprintf(f, "%u\t%s\t%s\t%u\t%s\t%llu\t%llu", i, s->op, s->where, s->flags, tsn2_esc_cname[c], (unsigned long long)e->n, (unsigned long long)e->b);
      for (int k = 0; k < TSN2_ER_N; k++) fprintf(f, "\t%llu", (unsigned long long)e->en[k]);
      for (int k = 0; k < TSN2_ER_N; k++) fprintf(f, "\t%llu", (unsigned long long)e->eb[k]);
      fprintf(f, "\t%llu\t%llu\t%llu\t%llu\t%llu\t%llu\n", (unsigned long long)e->un, (unsigned long long)e->ub, (unsigned long long)e->rn, (unsigned long long)e->rb, (unsigned long long)e->sn, (unsigned long long)e->sb);
    }
  }
  if (f != stderr) fclose(f); else fflush(f);
}
#if TSN2_RT_UNIT
__attribute__((constructor)) TSN2_FN void tsn2_esc_reg(void) { atexit(tsn2_esc_dump); }
#endif
#else
#define TSN2_ESC_ENTER
#endif
#endif
