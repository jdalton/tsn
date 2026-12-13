// Private fields through the sites' inline caches.
#ifndef TSN2_PRIV_H
#define TSN2_PRIV_H
// OOp::PrivGet / PrivSet: tsn2_priv_get / tsn2_priv_set (tsn2_class.h) through the site's cache: entry 0 holds a class and (as p) the name of a data property of
// it (PrivSet: one that can be written); its place as for tsn2p_getm (tsn2_opt.h). Never stale: a class's keys are fixed and alive for good.
TSN2_FN __attribute__((noinline)) void tsn2p_priv_fill(TsnV o, TsnV name, TsnPIC2 **cp, uint8_t not) {
  int j = tsn2_priv_find(o, name);
  if (j < 0 || (tsn2_hc_attr(tsn2_o(o)->hc, (uint32_t)j) & not) || (tsn2_o(o)->hc->oflags & TSN2_HC_DICT)) return;
  TsnPICE2 *e = &(*cp ? *cp : tsn2p_pic_new(cp))->e[0];
  TsnHC2 *h = tsn2_o(o)->hc;
  e->hc = h; e->p = (TsnV *)(void *)tsn2_s(name); tsn2p_pic_own(e, h, (uint32_t)j);
}
static inline TsnV *tsn2p_priv_slot(TsnV o, TsnV name, TsnPIC2 *c) {
  if (__builtin_expect(!c || !tsn2_isobj(o), 0)) return NULL;
  TsnObj2 *p = tsn2_o(o); TsnPICE2 *e = &c->e[0];
  if (__builtin_expect(p->hc != e->hc || (TsnStr2 *)(void *)e->p != tsn2_s(name), 0)) return NULL;
  return tsn2p_pic_slot(p, e);
}
TSN2_FN __attribute__((noinline)) TsnV tsn2p_priv_get_slow(TsnV o, TsnV name, TsnPIC2 **cp) {
  tsn2p_priv_fill(o, name, cp, TSN2_A_ACC);
  return tsn2_priv_get(o, name);
}
TSN2_FN __attribute__((noinline)) TsnV tsn2p_priv_set_slow(TsnV o, TsnV name, TsnV v, TsnPIC2 **cp) {
  tsn2p_priv_fill(o, name, cp, TSN2_A_ACC | TSN2_A_RO);
  return tsn2_priv_set(o, name, v);
}
// (the cache's hit inline: a few loads; everything else out of line)
static inline __attribute__((always_inline)) TsnV tsn2p_priv_get(TsnV o, TsnV name, TsnPIC2 **cp) {
  TsnV *s = tsn2p_priv_slot(o, name, *cp);
  if (__builtin_expect(s != NULL, 1)) return *s;
  return tsn2p_priv_get_slow(o, name, cp);
}
static inline __attribute__((always_inline)) TsnV tsn2p_priv_set(TsnV o, TsnV name, TsnV v, TsnPIC2 **cp) {
  TsnV *s = tsn2p_priv_slot(o, name, *cp);
  if (__builtin_expect(s != NULL, 1)) { *s = v; tsn2_wb(s); return TSN2_UNDEF; }
  return tsn2p_priv_set_slow(o, name, v, cp);
}
// A constructor's run of field definitions (lir_opt.rs init_run): `#a = x; b = y; #m() {}` add their keys to `this` one
// after the other with nothing between them that could look at the object (the initial values are constants, fresh arrays /
// literals / closures, captured variables: computed before the run). a = { o, mask, k0, v0, k1, v1, ... }: key i is a private
// name (tsn2_priv_add; bit i of mask: a method) or a field's key (tsn2_def_field). The site remembers one starting class h0,
// the keys and the class h1 that the n additions gave: an object of class h0 with the same keys takes the n values in its
// next slots and h1. That is what the single additions would do again: a class's keys, attributes, flags and the class a
// (key, attributes) transition leads to never change; h0 is a plain extensible class that is no prototype's and has no kinded slot,
// none of the keys was in it, and all of h1's keys are inline. A field's value that is a function without a name gets the key as its
// name: such a run takes the single steps. The cache is malloc'd: its keys are keys of h1, which keeps them alive.
// Up to four starting classes per site (a base class's constructor runs on the instances of each subclass: their classes
// start from other prototypes), the last one used first; only the first is tested inline.
typedef struct TsnInitC2 { TsnHC2 *h0, *h1; struct TsnInitC2 *next; uint32_t n; TsnV k[]; } TsnInitC2;
TSN2_FN __attribute__((noinline)) TsnV tsn2p_init_run_slow(TsnInitC2 **cp, const TsnV *a, uint32_t n) {
  TsnV o = a[0]; uint64_t mask = (uint64_t)tsn2_d(a[1]);
  TsnHC2 *h0 = tsn2_isobj(o) ? tsn2_o(o)->hc : NULL;
  bool named = false;
  for (uint32_t i = 0; i < n; i++) {
    TsnV k = a[2 + 2 * i], v = a[3 + 2 * i];
    if (tsn2_isstr(k) && tsn2_key_private(tsn2_s(k))) tsn2_priv_add(o, k, v, mask >> i & 1 ? TSN2_A_RO : 0);
    else { named |= tsn2_isfn(v) && !(((TsnFn2 *)tsn2_o(v))->name && *((TsnFn2 *)tsn2_o(v))->name); tsn2_def_field(o, k, v); }
    if (tsn2_pend) return TSN2_UNDEF;
  }
  if (!h0 || named) return TSN2_UNDEF;
  int depth = 0;
  for (TsnInitC2 **q = cp; *q; q = &(*q)->next, depth++) {
    TsnInitC2 *c = *q;
    if (c->h0 != h0) continue;
    bool same = true;
    for (uint32_t i = 0; i < n; i++) same &= c->k[i] == a[2 + 2 * i];
    if (!same) return TSN2_UNDEF;   // (the class is taken by other keys: another evaluation of the class body)
    if (q != cp) { *q = c->next; c->next = *cp; *cp = c; }
    return TSN2_UNDEF;
  }
  if (depth >= 4) return TSN2_UNDEF;
  TsnHC2 *h1 = tsn2_o(o)->hc;
  uint32_t b = h0->nkeys;
  if (h0->kind != TSN2_K_PLAIN || h0->oflags || h1->oflags || h1->cap != h0->cap || h1->nkeys != b + n || h1->nkeys > h1->cap || tsn2_hc_kinded(h1) || tsn2_hc_kinded(h0)) return TSN2_UNDEF;
  for (uint32_t i = 0; i < n; i++) {
    TsnV k = a[2 + 2 * i];
    if (!tsn2_isstr(k) || h1->keys[b + i] != tsn2_s(k)) return TSN2_UNDEF;   // (a field's key: the interned string itself)
  }
  TsnInitC2 *c = (TsnInitC2 *)malloc(sizeof(TsnInitC2) + sizeof(TsnV) * n);
  if (!c) tsn2_oom();
  c->h0 = h0; c->h1 = h1; c->n = n; c->next = *cp;
  for (uint32_t i = 0; i < n; i++) c->k[i] = a[2 + 2 * i];
  *cp = c;
  return TSN2_UNDEF;
}
static inline __attribute__((always_inline)) TsnV tsn2p_init_run_(TsnInitC2 **cp, const TsnV *a, uint32_t n) {
  TsnInitC2 *c = *cp; TsnV o = a[0];
  if (__builtin_expect(c && tsn2_isobj(o) && tsn2_o(o)->hc == c->h0, 1)) {
    uint64_t bad = 0, mask = (uint64_t)tsn2_d(a[1]);
    for (uint32_t i = 0; i < n; i++) {
      TsnV v = a[3 + 2 * i];
      bad |= a[2 + 2 * i] ^ c->k[i];
      if (!(mask >> i & 1) && tsn2_isfn(v) && !tsn2_key_private(tsn2_s(c->k[i]))) bad |= !(((TsnFn2 *)tsn2_o(v))->name && *((TsnFn2 *)tsn2_o(v))->name);
    }
    if (__builtin_expect(!bad, 1)) {
      TsnObj2 *p = tsn2_o(o); TsnV *s = &p->s[c->h0->nkeys];
      for (uint32_t i = 0; i < n; i++) s[i] = a[3 + 2 * i];
      tsn2_wb_range(s, n);
      p->hc = c->h1;
      return TSN2_UNDEF;
    }
  }
  return tsn2p_init_run_slow(cp, a, n);
}
// (out of line: one call per run; the argument count is a constant there)
TSN2_FN __attribute__((noinline)) TsnV tsn2p_init_run_o(TsnInitC2 **cp, const TsnV *a, uint32_t n) { return tsn2p_init_run_(cp, a, n); }
#define tsn2p_init_run(...) ({ static TsnInitC2 *ir_ TSN2_ICSEC; tsn2p_init_run_o(&ir_, (const TsnV[]){ __VA_ARGS__ }, (uint32_t)((sizeof((const TsnV[]){ __VA_ARGS__ }) / sizeof(TsnV) - 2) / 2)); })
#endif
