// tsn2_acccnt.h — the access census (TSN_V2_ACC_COUNT=1 at build time, src/acccount.rs): every property, method, element,
// private-name and global access of generated code owns a TsnAccN2 entry in section tsn2_acc and says, each time it runs, where
// the key was (own slot, prototype, absent, ...) and what answered (nothing: proven; a class test; the site's cache; the
// program's cache; neither). Looking never runs code of the program and changes no cache. Dumped at exit to $TSN_V2_ACC_OUT
// (stderr when unset), one line per site that ran: tools/v2-acc.py reads it. Only in programs built for it.
#ifndef TSN2_ACCCNT_H
#define TSN2_ACCCNT_H
#ifdef TSN2_ACC
// where the key is
enum { TSN2_AW_OWN, TSN2_AW_OVF, TSN2_AW_PROTO, TSN2_AW_GETTER, TSN2_AW_ABSENT, TSN2_AW_PRIM, TSN2_AW_LEN, TSN2_AW_ADD, TSN2_AW_INDEX, TSN2_AW_TA, TSN2_AW_STRIDX, TSN2_AW_ODD, TSN2_AW_N };
// what answers
enum { TSN2_AC_STATIC, TSN2_AC_GUARD, TSN2_AC_SITE, TSN2_AC_SITE2, TSN2_AC_PROG, TSN2_AC_NONE, TSN2_AC_N };
#define TSN2_ACC_HCS 6
#define TSN2_ORG_N 8
typedef struct TsnAccN2 {
  uint64_t id; uint32_t bi, j; const char *op, *key, *where;
  uint64_t n, c[TSN2_AW_N][TSN2_AC_N];
  TsnHC2 *hc[TSN2_ACC_HCS]; uint64_t hn[TSN2_ACC_HCS], hmore;       // receiver classes
  TsnStr2 *ek[4]; uint64_t en[4], emore, eint;                      // element keys: strings (eint: those not interned yet)
  TsnCode2 code[3]; uint64_t cn[3], cmore; uint32_t nenv, user;      // methods: the functions called
  int32_t off, offs;                                                // own slot: its offset; offs 0 unset, 1 one, 2 several
#ifdef TSN2_ORG
  uint32_t og[TSN2_ORG_N]; uint64_t ogn[TSN2_ORG_N], ogmore;        // receivers' origins (tsn2_org_of)
#endif
#ifdef TSN2_ACCINIT
  uint64_t ai_n[2], ai_clean[2]; void *ai_o[2][4]; uint64_t ai_on[2][4], ai_more[2]; // receivers [0] / callees [1] made by the library inits (tsn2_ain_*)
#endif
} TsnAccN2;
#ifdef TSN2_ACCINIT
// The module-init census (TSN_V2_ACC_INIT=1 with TSN_V2_ACC_COUNT=1, docs/REPORT-v2assume.md): main calls
// tsn2_ain_boundary(0) before the first module init, (1) before the entry module's (the libraries are initialized), (2)
// after it. At (1) every live object (a major collection first: blocks tile the heap) is recorded with a hash of its class
// and own slots (array: length and elements). Every access then says whether its receiver / callee is such an object and
// whether it is still as it was at (1) (written / reshaped since: `changed`, sticky); at exit the objects are compared once
// more. Map / Set contents and closures' captured variables are not part of the hash. With the link flags of
// tools/v2-assume.sh (INIT=1: -Wl,--wrap=...) the calls of the clock, the environment, files and the random source during
// phases 0 and 1 are counted, with the JS stack of the first of each kind.
typedef struct { void *p; uint64_t h; uint8_t changed, kind; } TsnAinE2;
TSN2_VAR int tsn2_ain_phase TSN2_I(= -1);
TSN2_VAR TsnAinE2 *tsn2_ain_tab; TSN2_VAR size_t tsn2_ain_cap, tsn2_ain_n;
TSN2_VAR uint64_t tsn2_ain_ev[8][3]; TSN2_VAR char *tsn2_ain_where[8][2]; TSN2_VAR int tsn2_ain_busy;
TSN2_VAR uint64_t tsn2_ain_bykind[16], tsn2_ain_words;
TSN2_FN uint64_t tsn2_ain_hash(TsnObj2 *o) {
  TsnHC2 *c = o->hc; uint64_t h = (uint64_t)(uintptr_t)c * 0x9E3779B97F4A7C15ull;
  if (c->kind == TSN2_K_ARRAY) { TsnArr2 *a = (TsnArr2 *)(void *)o; h ^= a->len; for (uint32_t i = 0; i < a->len; i++) h = (h ^ tsn2_arr_get(a, i)) * 0x100000001B3ull; }
  else if (c->kind == TSN2_K_PLAIN || c->kind == TSN2_K_FUNC) for (uint32_t j = 0; j < c->nkeys; j++) h = (h ^ *tsn2_slot(o, j)) * 0x100000001B3ull;
  return h;
}
TSN2_FN TsnAinE2 *tsn2_ain_find(void *p) {
  if (!tsn2_ain_cap) return NULL;
  size_t i = ((uintptr_t)p >> 3) * 0x9E3779B97F4A7C15ull & (tsn2_ain_cap - 1);
  while (tsn2_ain_tab[i].p) { if (tsn2_ain_tab[i].p == p) return &tsn2_ain_tab[i]; i = (i + 1) & (tsn2_ain_cap - 1); }
  return NULL;
}
TSN2_FN void tsn2_ain_boundary(int ph) {
  if (ph == 1) {
    tsn2_gc_collect(true);
    size_t n = 0;
    for (char *h = tsn2_gc.lo; h < tsn2_gc.hi; h += ((size_t)((TsnGcHdr2 *)(void *)h)->words + 1) * 8) if (((TsnGcHdr2 *)(void *)h)->kind == TSN2_GK_OBJ) n++;
    tsn2_ain_cap = 64; while (tsn2_ain_cap < 2 * n + 64) tsn2_ain_cap *= 2;
    tsn2_ain_tab = calloc(tsn2_ain_cap, sizeof *tsn2_ain_tab);
    for (char *h = tsn2_gc.lo; h < tsn2_gc.hi; h += ((size_t)((TsnGcHdr2 *)(void *)h)->words + 1) * 8) {
      TsnGcHdr2 *hd = (TsnGcHdr2 *)(void *)h;
      if (hd->kind != TSN2_GK_OBJ) continue;
      TsnObj2 *o = (TsnObj2 *)(void *)(h + 8);
      if (!o->hc) continue;
      size_t i = ((uintptr_t)o >> 3) * 0x9E3779B97F4A7C15ull & (tsn2_ain_cap - 1);
      while (tsn2_ain_tab[i].p) i = (i + 1) & (tsn2_ain_cap - 1);
      tsn2_ain_tab[i] = (TsnAinE2){ o, tsn2_ain_hash(o), 0, (uint8_t)(o->hc->kind & 15) };
      tsn2_ain_n++; tsn2_ain_bykind[o->hc->kind & 15]++; tsn2_ain_words += hd->words + 1;
    }
  }
  tsn2_ain_phase = ph;
}
TSN2_FN void tsn2_ain_see(TsnAccN2 *a, TsnV v, int r) {
  if (!tsn2_isobj(v) || tsn2_ain_phase < 1) return;
  TsnObj2 *o = tsn2_o(v);
  TsnAinE2 *e = tsn2_ain_find(o);
  if (!e) return;
  a->ai_n[r]++;
  if (!e->changed && tsn2_ain_hash(o) != e->h) e->changed = 1;
  if (!e->changed) a->ai_clean[r]++;
  int i = 0; while (i < 4 && a->ai_o[r][i] && a->ai_o[r][i] != o) i++;
  if (i == 4) a->ai_more[r]++; else { a->ai_o[r][i] = o; a->ai_on[r][i]++; }
}
// at exit: compare every recorded object once more (one that died: its block is no longer this object, `changed`)
TSN2_FN void tsn2_ain_final(void) {
  for (size_t i = 0; i < tsn2_ain_cap; i++) {
    TsnAinE2 *e = &tsn2_ain_tab[i];
    if (!e->p || e->changed) continue;
    TsnObj2 *o = e->p;
    if (TSN2_HDR(o)->kind != TSN2_GK_OBJ || !o->hc || tsn2_ain_hash(o) != e->h) e->changed = 1;
  }
}
static const char *const tsn2_ain_evn[8] = { "clock", "time", "env", "file", "random", "pid", "argv", "other" };
TSN2_FN void tsn2_ain_event(int k) {
  if (tsn2_ain_phase < 0 || tsn2_ain_busy) return;
  int ph = tsn2_ain_phase > 2 ? 2 : tsn2_ain_phase;
  tsn2_ain_ev[k][ph]++;
  if (ph < 2 && !tsn2_ain_where[k][ph] && tsn2_gc.inited && !tsn2_gc.phase) {
    tsn2_ain_busy = 1;
    TsnBuf2 b = {0}; tsn2_bt_format(tsn2_bt_capture(0), &b, NULL);
    tsn2_ain_where[k][ph] = b.p ? strndup(b.p, b.n < 400 ? b.n : 400) : strdup("(no frames)");
    for (char *q = tsn2_ain_where[k][ph]; *q; q++) if (*q == '\n' || *q == '\t') *q = '|';
    free(b.p);
    tsn2_ain_busy = 0;
  }
}
#if TSN2_RT_UNIT
#include <sys/random.h>
#include <sys/time.h>
#include <stdarg.h>
int __real_clock_gettime(clockid_t c, struct timespec *t); int __wrap_clock_gettime(clockid_t c, struct timespec *t) { tsn2_ain_event(0); return __real_clock_gettime(c, t); }
int __real_gettimeofday(struct timeval *t, void *z); int __wrap_gettimeofday(struct timeval *t, void *z) { tsn2_ain_event(1); return __real_gettimeofday(t, z); }
time_t __real_time(time_t *t); time_t __wrap_time(time_t *t) { tsn2_ain_event(1); return __real_time(t); }
char *__real_getenv(const char *n); char *__wrap_getenv(const char *n) { if (strncmp(n, "TSN", 3)) tsn2_ain_event(2); return __real_getenv(n); }
int __real_open(const char *p, int fl, ...); int __wrap_open(const char *p, int fl, ...) { va_list ap; va_start(ap, fl); int m = va_arg(ap, int); va_end(ap); if (strncmp(p, "/proc/self", 10)) tsn2_ain_event(3); return __real_open(p, fl, m); }
int __real_openat(int d, const char *p, int fl, ...); int __wrap_openat(int d, const char *p, int fl, ...) { va_list ap; va_start(ap, fl); int m = va_arg(ap, int); va_end(ap); if (strncmp(p, "/proc/self", 10)) tsn2_ain_event(3); return __real_openat(d, p, fl, m); }
FILE *__real_fopen(const char *p, const char *m); FILE *__wrap_fopen(const char *p, const char *m) { if (strncmp(p, "/proc/self", 10)) tsn2_ain_event(3); return __real_fopen(p, m); }
ssize_t __real_getrandom(void *b, size_t n, unsigned f); ssize_t __wrap_getrandom(void *b, size_t n, unsigned f) { tsn2_ain_event(4); return __real_getrandom(b, n, f); }
#endif
#endif
#ifdef TSN2_ORG
// The origin census (TSN_V2_ACC_ORIGIN=1 with TSN_V2_ACC_COUNT=1, src/acccount.rs `tag`): every instruction of generated code
// that makes an object (literal, `new`, spread / rest copy) or returns one from a call owns a TsnOrg2 entry in section tsn2_org
// and writes the entry's number (1-based) into the new object's header aux (free in every block but arrays): literal, new and
// spread always; a call result only when the object has no origin yet (made by the runtime: JSON.parse's root, Object.create,
// ...), and `Object.assign`'s target always (op "call:assign"). Every access site then counts its receivers by origin.
// Origins >= 0xF000 are pseudo-origins: 0xFFFE not an object, 0xFFFD an array, 0xFFFC an object outside the heap (static),
// TSN2_ORG_JSON / TSN2_ORG_LITTREE (tsn2_gc.h), 0xF000 | kind an untagged object of another kind; 0 an untagged plain object.
typedef struct TsnOrg2 { const char *op, *where; uint64_t n; } TsnOrg2;
extern TsnOrg2 __start_tsn2_org[] __attribute__((weak)), __stop_tsn2_org[] __attribute__((weak));
static inline bool tsn2_org_inheap(const void *p) { return (uintptr_t)p - (uintptr_t)tsn2_gc.lo < TSN2_HEAP_RESERVE; }
TSN2_FN __attribute__((noinline)) void tsn2_org_tag(TsnV o, TsnOrg2 *g, int keep) {
  if (!tsn2_isobj(o)) return;
  TsnObj2 *p = tsn2_o(o);
  if (!tsn2_org_inheap(p) || p->hc->kind == TSN2_K_ARRAY) return;
  TsnGcHdr2 *h = TSN2_HDR(p);
  if (keep && h->aux) return;
  size_t id = (size_t)(g - __start_tsn2_org) + 1;
  h->aux = id < 0xF000 ? (uint16_t)id : 0xFFFB; g->n++;
}
TSN2_FN uint32_t tsn2_org_of(TsnV o) {
  if (!tsn2_isobj(o)) return 0xFFFE;
  TsnObj2 *p = tsn2_o(o);
  if (!tsn2_org_inheap(p)) return 0xFFFC;
  if (p->hc->kind == TSN2_K_ARRAY) return 0xFFFD;
  uint32_t a = TSN2_HDR(p)->aux;
  return a ? a : p->hc->kind != TSN2_K_PLAIN ? 0xF000u | (p->hc->kind & 0xFFF) : 0;
}
#endif
extern TsnAccN2 __start_tsn2_acc[] __attribute__((weak)), __stop_tsn2_acc[] __attribute__((weak));
TSN2_FN TsnHC2 *tsn2_acn_hc(TsnV o) { return tsn2_isobj(o) ? tsn2_o(o)->hc : tsn2_isstr(o) ? TSN2_GETC_STR : tsn2_isnum(o) ? TSN2_GETC_NUM : (TsnHC2 *)(uintptr_t)24; }
// where o.k is; *v: the value when it is a data property; *off: the offset of an own inline slot
TSN2_FN __attribute__((noinline)) int tsn2_acn_where(TsnV o, TsnStr2 *k, TsnV *v, int32_t *off, bool store) {
  *v = TSN2_UNDEF; *off = 0;
  TsnObj2 *q;
  if (tsn2_isobj(o)) {
    TsnObj2 *p = tsn2_o(o);
    if (p->hc->kind == TSN2_K_PROXY || p->hc->kind == TSN2_K_MODNS) return TSN2_AW_ODD;
    if (k == tsn2_k_length && (p->hc->kind == TSN2_K_ARRAY || p->hc->kind == TSN2_K_BYTES)) return TSN2_AW_LEN;
    int j = tsn2_hc_find(p->hc, k);
    if (j >= 0) {
      if (tsn2_hc_attr(p->hc, (uint32_t)j) & TSN2_A_ACC) return TSN2_AW_GETTER;
      TsnV *s = tsn2_slot(p, (uint32_t)j); *v = *s;
      if (s == &p->s[j]) { *off = (int32_t)(offsetof(TsnObj2, s) + sizeof(TsnV) * (size_t)j); return TSN2_AW_OWN; }
      return TSN2_AW_OVF;
    }
    if (!tsn2p_chain_only(p->hc, k)) return TSN2_AW_ODD;
    if (tsn2_key_private(k)) return store ? TSN2_AW_ADD : TSN2_AW_ODD;
    q = p->hc->proto;
  } else if (tsn2_isstr(o)) { if (k == tsn2_k_length) return TSN2_AW_LEN; q = tsn2_string_proto; }
  else if (tsn2_isnum(o)) q = tsn2_number_proto;
  else return TSN2_AW_ODD;
  for (; q; q = q->hc->proto) {
    if (q->hc->kind == TSN2_K_PROXY) return TSN2_AW_ODD;
    int j = tsn2_hc_find(q->hc, k);
    if (j < 0) continue;
    if (tsn2_hc_attr(q->hc, (uint32_t)j) & TSN2_A_ACC) return TSN2_AW_GETTER;
    *v = *tsn2_slot(q, (uint32_t)j);
    return store ? TSN2_AW_ADD : tsn2_isobj(o) ? TSN2_AW_PROTO : TSN2_AW_PRIM;
  }
  return store ? TSN2_AW_ADD : TSN2_AW_ABSENT;
}
TSN2_FN void tsn2_acn_note(TsnAccN2 *a, TsnV o, int w, int c, int32_t off) {
  a->n++; a->c[w][c]++;
#ifdef TSN2_ACCINIT
  tsn2_ain_see(a, o, 0);
#endif
  TsnHC2 *h = tsn2_acn_hc(o);
  int i = 0; while (i < TSN2_ACC_HCS && a->hc[i] && a->hc[i] != h) i++;
  if (i == TSN2_ACC_HCS) a->hmore++; else { a->hc[i] = h; a->hn[i]++; }
#ifdef TSN2_ORG
  { uint32_t g = tsn2_org_of(o); int k = 0; while (k < TSN2_ORG_N && a->ogn[k] && a->og[k] != g) k++;
    if (k == TSN2_ORG_N) a->ogmore++; else { a->og[k] = g; a->ogn[k]++; } }
#endif
  if (w != TSN2_AW_OWN) a->offs = 2;
  else if (!a->offs) { a->offs = 1; a->off = off; }
  else if (a->off != off) a->offs = 2;
}
TSN2_FN void tsn2_acn_code(TsnAccN2 *a, TsnV f) {
#ifdef TSN2_ACCINIT
  tsn2_ain_see(a, f, 1);
#endif
  TsnCode2 c = NULL;
  if (tsn2_isfn(f)) { TsnFn2 *fn = (TsnFn2 *)tsn2_o(f); c = fn->code; if (fn->nenv) a->nenv = 1; if (fn->flags & TSN2_FN_USER) a->user = 1; }
  int i = 0; while (i < 3 && a->cn[i] && a->code[i] != c) i++;
  if (i == 3) a->cmore++; else { a->code[i] = c; a->cn[i]++; }
}
// behind the site's cache: the program's
TSN2_FN int tsn2_acn_prog(TsnV o, TsnStr2 *k, bool store) {
  TsnHC2 *h = tsn2_acn_hc(o);
  if (store) { TsnSetE2 *e = tsn2_scache && tsn2_isobj(o) ? tsn2_setc_at(h, k) : NULL; return e && e->h == h && e->k == k && (!e->c || e->ep == tsn2_proto_epoch) ? TSN2_AC_PROG : TSN2_AC_NONE; }
  if (!tsn2_gcache) return TSN2_AC_NONE;
  TsnGetE2 *e = &tsn2_gcache[(((uintptr_t)h >> 4) * 31 ^ ((uintptr_t)k >> 4)) & (TSN2_GETC_N - 1)];
  return e->h == h && e->k == k && (e->what <= TSN2_GC_OWNACC || e->ep == tsn2_proto_epoch) ? TSN2_AC_PROG : TSN2_AC_NONE;
}
// a read / store through a class test (`known` >= 0 says what answers) or a TsnIC2
TSN2_FN __attribute__((noinline)) void tsn2_acn_ic(TsnAccN2 *a, TsnV o, TsnStr2 *k, const TsnIC2 *ic, int known, bool store, bool call) {
  TsnV v; int32_t off; int w = tsn2_acn_where(o, k, &v, &off, store);
  int c = known >= 0 ? known : ic && tsn2_isobj(o) && tsn2_o(o)->hc == ic->hc ? TSN2_AC_SITE : w == TSN2_AW_LEN ? TSN2_AC_SITE : tsn2_acn_prog(o, k, store);
  tsn2_acn_note(a, o, w, c, off);
  if (call) tsn2_acn_code(a, v);
}
// through a TsnPIC2
TSN2_FN __attribute__((noinline)) void tsn2_acn_pic(TsnAccN2 *a, TsnV o, TsnStr2 *k, const TsnPIC2 *p, bool call) {
  TsnV v; int32_t off; int w = tsn2_acn_where(o, k, &v, &off, false), c = -1;
  TsnHC2 *h = tsn2_acn_hc(o);
  if (w == TSN2_AW_LEN) c = TSN2_AC_SITE;
  else if (p) for (int i = 0; i < TSN2_PIC_N && c < 0; i++) if (p->e[i].hc == h && (p->e[i].off || p->e[i].ep == tsn2_proto_epoch)) c = i ? TSN2_AC_SITE2 : TSN2_AC_SITE;
#if TSN2_PIC_XN > 0
  if (c < 0 && p && p->x && h) { const TsnPICE2 *xe = &p->x[tsn2p_pic_xi(h)]; if (xe->hc == h && (xe->off || xe->ep == tsn2_proto_epoch)) c = TSN2_AC_SITE2; }
#endif
  if (c < 0) c = tsn2_acn_prog(o, k, false);
  tsn2_acn_note(a, o, w, c, off);
  if (call) tsn2_acn_code(a, v);
}
// a ProtoDirect call (CallMD / CallMDF): the method is the predicted function `c` → its direct entry, no callee look
TSN2_FN bool tsn2_acn_isd(TsnV f, TsnCode2 c) { return tsn2_isfn(f) && ((TsnFn2 *)tsn2_o(f))->code == c; }
TSN2_FN __attribute__((noinline)) void tsn2_acn_picd(TsnAccN2 *a, TsnV o, TsnStr2 *k, const TsnPIC2 *p, TsnCode2 c) {
  TsnV v; int32_t off; int w = tsn2_acn_where(o, k, &v, &off, false), ci = -1;
  TsnHC2 *h = tsn2_acn_hc(o);
  if (w == TSN2_AW_LEN) ci = TSN2_AC_SITE;
  else if (p) for (int i = 0; i < 2 && ci < 0; i++) if (p->e[i].hc == h && (p->e[i].off || p->e[i].ep == tsn2_proto_epoch)) ci = i ? TSN2_AC_SITE2 : TSN2_AC_SITE;
  if (ci < 0) ci = tsn2_acn_prog(o, k, false);
  tsn2_acn_note(a, o, w, ci, off);
  if (!tsn2_acn_isd(v, c)) tsn2_acn_code(a, v);
}
TSN2_FN __attribute__((noinline)) void tsn2_acn_priv(TsnAccN2 *a, TsnV o, TsnV name, const TsnPIC2 *p, bool store) {
  TsnV v; int32_t off; int w = tsn2_acn_where(o, tsn2_s(name), &v, &off, store);
  tsn2_acn_note(a, o, w, p && tsn2_acn_hc(o) == p->e[0].hc && (TsnStr2 *)(void *)p->e[0].p == tsn2_s(name) ? TSN2_AC_SITE : TSN2_AC_NONE, off);
}
// o[k]
TSN2_FN __attribute__((noinline)) void tsn2_acn_elem(TsnAccN2 *a, TsnV o, TsnV k, bool store, bool call) {
  if (tsn2_isnum(k)) {
    int w = tsn2_isarr(o) ? TSN2_AW_INDEX : tsn2_isobj(o) && tsn2_o(o)->hc->kind == TSN2_K_BYTES ? TSN2_AW_TA : tsn2_isstr(o) ? TSN2_AW_STRIDX : TSN2_AW_ODD;
    tsn2_acn_note(a, o, w, w == TSN2_AW_ODD ? TSN2_AC_NONE : TSN2_AC_SITE, 0);
    return;
  }
  if (!tsn2_isstr(k) && !tsn2_issym(k)) { tsn2_acn_note(a, o, TSN2_AW_ODD, TSN2_AC_NONE, 0); return; }
  TsnStr2 *s = tsn2_issym(k) ? tsn2_sym(k) : tsn2_s(k);
  if (tsn2_isstr(k) && !s->interned) { a->eint++; s = tsn2_intern_str(s); }
  int i = 0; while (i < 4 && a->ek[i] && a->ek[i] != s) i++;
  if (i == 4) a->emore++; else { a->ek[i] = s; a->en[i]++; }
  TsnV v; int32_t off; int w = tsn2_acn_where(o, s, &v, &off, store);
  tsn2_acn_note(a, o, w, tsn2_acn_prog(o, s, store), off);
  if (call) tsn2_acn_code(a, v);
}
// a call of a function value
TSN2_FN __attribute__((noinline)) void tsn2_acn_call(TsnAccN2 *a, TsnV f, bool known) { a->n++; a->c[TSN2_AW_OWN][known ? TSN2_AC_STATIC : TSN2_AC_NONE]++; tsn2_acn_code(a, f); }
TSN2_FN __attribute__((noinline)) void tsn2_acn_calld(TsnAccN2 *a, TsnV f, TsnCode2 c) {
  if (tsn2_acn_isd(f, c)) { a->n++; a->c[TSN2_AW_OWN][TSN2_AC_STATIC]++; } else tsn2_acn_call(a, f, true);
}
static inline void tsn2_acn_hit(TsnAccN2 *a) { a->n++; a->c[TSN2_AW_OWN][TSN2_AC_STATIC]++; }
TSN2_FN const char *tsn2_acn_kstr(TsnStr2 *k, char *b, size_t n) {
  if (!k) return ""; if (tsn2_key_symbol(k)) return "@sym"; k = tsn2_flat(k); size_t m = 0;
  if (k->kind != TSN2_S1) return "wide";
  for (; m < k->len && m + 1 < n; m++) b[m] = k->b[m] < 33 || k->b[m] > 126 || k->b[m] == ',' ? '?' : k->b[m];
  b[m] = 0; return b;
}
// a class: the constructor its prototype names, and its keys
TSN2_FN void tsn2_acn_hcname(FILE *f, TsnHC2 *h) {
  char b[40];
  if ((uintptr_t)h <= 24) { fputs(h == TSN2_GETC_STR ? "string" : h == TSN2_GETC_NUM ? "number" : "other", f); return; }
  static const char *const kn[] = { "", "fn", "arr", "acc", "Map", "Set", "Error" };
  if (h->kind) { if (h->kind < 7) fputs(kn[h->kind], f); else fprintf(f, "k%u", h->kind); }
  if (h->kind == TSN2_K_PLAIN && h->proto && h->proto != tsn2_object_proto) {
    TsnV v; int32_t off; TsnV pv = tsn2_ov(h->proto);
    if (!(h->proto->hc->kind == TSN2_K_PROXY)) { int w = tsn2_acn_where(pv, tsn2_k_constructor, &v, &off, false); if (w != TSN2_AW_GETTER && tsn2_isfn(v)) fputs(((TsnFn2 *)tsn2_o(v))->name ? ((TsnFn2 *)tsn2_o(v))->name : "?", f); }
  }
  fputc(h->oflags & TSN2_HC_PROTO ? '!' : '{', f);
  for (uint32_t i = 0; i < h->nkeys && i < 5; i++) fprintf(f, "%s%s", i ? " " : "", tsn2_acn_kstr(h->keys[i], b, sizeof b));
  if (h->nkeys > 5) fprintf(f, " +%u", h->nkeys - 5);
  fprintf(f, "}%u", h->cap);
}
TSN2_FN void tsn2_acn_dump(void) {
  if (!__start_tsn2_acc || __start_tsn2_acc == __stop_tsn2_acc) return;
  const char *p = getenv("TSN_V2_ACC_OUT");
  const char *ap = getenv("TSN_V2_ACC_APPEND");   // (several runs into one file: tools/ago-profile.py sums them)
  FILE *f = p && *p ? fopen(p, ap && *ap && *ap != '0' ? "a" : "w") : stderr;
  if (!f) return;
#ifdef TSN2_ACCINIT
  tsn2_ain_final();
  { size_t ch = 0; for (size_t i = 0; i < tsn2_ain_cap; i++) if (tsn2_ain_tab[i].p && tsn2_ain_tab[i].changed) ch++;
    fprintf(f, "#ain\tobjects %zu changed %zu words %llu", tsn2_ain_n, ch, (unsigned long long)tsn2_ain_words);
    for (int k = 0; k < 16; k++) if (tsn2_ain_bykind[k]) fprintf(f, " k%d=%llu", k, (unsigned long long)tsn2_ain_bykind[k]);
    fputc('\n', f);
    for (int k = 0; k < 8; k++) if (tsn2_ain_ev[k][0] + tsn2_ain_ev[k][1] + tsn2_ain_ev[k][2])
      fprintf(f, "#ainev\t%s\t%llu\t%llu\t%llu\t%s\t%s\n", tsn2_ain_evn[k], (unsigned long long)tsn2_ain_ev[k][0], (unsigned long long)tsn2_ain_ev[k][1], (unsigned long long)tsn2_ain_ev[k][2], tsn2_ain_where[k][0] ? tsn2_ain_where[k][0] : "-", tsn2_ain_where[k][1] ? tsn2_ain_where[k][1] : "-"); }
#endif
  static const char *const gn[16] = { "getk", "intern", NULL, "getc-fill", "get-uncached", "set-slow", "addkey", "hc-new", "hc-find-big", "get-slow", "get-elem", "set-elem" };
  for (int i = 0; i < 16; i++) if (gn[i]) fprintf(f, "#\t%s\t%llu\n", gn[i], (unsigned long long)tsn2_accn[i]);
  for (TsnAccN2 *a = __start_tsn2_acc; a < __stop_tsn2_acc; a++) {
    if (!a->n) continue;
    fprintf(f, "%016llx\t%u\t%u\t%s\t%s\t%s\t%llu\t", (unsigned long long)a->id, a->bi, a->j, a->op, a->key, a->where, (unsigned long long)a->n);
    for (int w = 0, first = 1; w < TSN2_AW_N; w++) for (int c = 0; c < TSN2_AC_N; c++) if (a->c[w][c]) { fprintf(f, "%s%d.%d=%llu", first ? "" : " ", w, c, (unsigned long long)a->c[w][c]); first = 0; }
    fprintf(f, "\t%d\t", a->offs == 1 ? a->off : 0);
    for (int i = 0; i < 3 && a->cn[i]; i++) fprintf(f, "%s%lx:%llu", i ? " " : "", a->code[i] ? (unsigned long)((uintptr_t)(void *)a->code[i]) : 0ul, (unsigned long long)a->cn[i]);
    fprintf(f, "\t%llu\t%u\t%u\t", (unsigned long long)a->cmore, a->nenv, a->user);
    for (int i = 0; i < TSN2_ACC_HCS && a->hc[i]; i++) { fprintf(f, "%s%llu*", i ? ", " : "", (unsigned long long)a->hn[i]); tsn2_acn_hcname(f, a->hc[i]); }
    fprintf(f, "\t%llu\t", (unsigned long long)a->hmore);
    char b[40]; for (int i = 0; i < 4 && a->ek[i]; i++) fprintf(f, "%s%llu*%s", i ? ", " : "", (unsigned long long)a->en[i], tsn2_acn_kstr(a->ek[i], b, sizeof b));
    fprintf(f, "\t%llu\t%llu", (unsigned long long)a->emore, (unsigned long long)a->eint);
#ifdef TSN2_ACCINIT
    for (int r = 0; r < 2; r++) { uint64_t ex = 0; for (int i = 0; i < 4 && a->ai_o[r][i]; i++) { TsnAinE2 *e = tsn2_ain_find(a->ai_o[r][i]); if (e && !e->changed) ex += a->ai_on[r][i]; }
      fprintf(f, "\tA%c %llu %llu %llu %llu", r ? 'C' : 'R', (unsigned long long)a->ai_n[r], (unsigned long long)a->ai_clean[r], (unsigned long long)ex, (unsigned long long)a->ai_more[r]); }
#endif
#ifdef TSN2_ORG
    fputc('\t', f);
    for (int i = 0; i < TSN2_ORG_N && a->ogn[i]; i++) fprintf(f, "%s%x:%llu", i ? " " : "", a->og[i], (unsigned long long)a->ogn[i]);
    fprintf(f, "\t%llu", (unsigned long long)a->ogmore);
#endif
    fputc('\n', f);
  }
#ifdef TSN2_ORG
  for (TsnOrg2 *g = __start_tsn2_org; g && g < __stop_tsn2_org; g++)
    if (g->n) fprintf(f, "@org\t%x\t%s\t%s\t%llu\n", (unsigned)(g - __start_tsn2_org + 1), g->op, g->where, (unsigned long long)g->n);
#endif
  if (f != stderr) fclose(f); else fflush(f);
}
#if TSN2_RT_UNIT
__attribute__((constructor)) TSN2_FN void tsn2_acn_init(void) { atexit(tsn2_acn_dump); }
#endif
#endif
#endif
