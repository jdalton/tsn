// [[Set]] of a named key on a plain object through one cache for the whole program: (hidden class, key) -> where the value
// goes. Behind the sites' inline caches, which only hold "an own property": keys being added, receivers of many classes at
// one site, computed keys. Included by tsn2_obj.h before tsn2_set_slow.
//
// An entry says what tsn2_set_slow would do to an object of class h (kind PLAIN, so the class decides alone):
//  - c == NULL: k is an own writable data property at position i. A class's keys and attributes never change.
//  - c != NULL: k is added, which makes the class c. Right while tsn2_proto_epoch is ep: when the entry was made no
//    prototype had a setter or a read-only property k and all of them had PROTO classes, so that any change to one raises
//    the epoch. h is extensible and no PROTO class (adding a key to a prototype must itself raise the epoch).
// A key that was collected cannot come back as another one that matches: k is in class h or c, and classes are never freed.
#ifndef TSN2_SETCACHE_H
#define TSN2_SETCACHE_H
typedef struct { const TsnHC2 *h; const TsnStr2 *k; TsnHC2 *c; uint64_t ep; uint32_t i; } TsnSetE2;
TSN2_VAR TsnSetE2 *tsn2_scache;
#define TSN2_SETC_N 4096
static inline TsnSetE2 *tsn2_setc_at(const TsnHC2 *h, const TsnStr2 *k) { return &tsn2_scache[(((uintptr_t)h >> 4) * 31 ^ ((uintptr_t)k >> 4)) & (TSN2_SETC_N - 1)]; }
// o.k = v by the cache; false: not in it
static inline bool tsn2_setc_hit(TsnV o, TsnStr2 *k, TsnV v, TsnIC2 *ic) {
  TsnObj2 *p = tsn2_o(o); TsnHC2 *h = p->hc;
  if (!tsn2_scache) return false;
  TsnSetE2 *e = tsn2_setc_at(h, k);
  if (e->h != h || e->k != k) return false;
  if (!e->c) {
    // (a kinded slot, tsn2_kind.h: the store tests the value every time, so no inline cache — the entry saves the key search)
    if (__builtin_expect(tsn2_kind_slot(h, e->i), 0)) { tsn2_kind_w(p, e->i, v); TsnV *s = tsn2_slot(p, e->i); *s = v; if (tsn2_isheapv(v)) tsn2_wb(s); return true; }
    if (ic) tsn2_ic_fill(ic, h, e->i);
    TsnV *s = tsn2_slot(p, e->i); *s = v; if (tsn2_isheapv(v)) tsn2_wb(s);
    return true;
  }
  if (e->ep != tsn2_proto_epoch) return false;
  if (e->c->nkeys <= e->c->cap) {
    TsnV *s = &p->s[h->nkeys]; *s = v; if (tsn2_isheapv(v)) tsn2_wb(s); p->hc = e->c;
#if TSN2_SET_ADDIC
    if (ic && (!ic->hc || ((uintptr_t)ic->hc & 1))) tsn2_ic_add_fill(ic, h, e->c);   // (a store entry stays)
#endif
  }
  else tsn2_obj_add_ovf(o, e->c, v);
  return true;
}
TSN2_FN void tsn2_setc_put(const TsnHC2 *h, TsnStr2 *k, TsnHC2 *c, uint32_t i) {
  if (h->kind != TSN2_K_PLAIN || (h->oflags & TSN2_HC_DICT) || (c && (c->oflags & TSN2_HC_DICT))) return;
  if (!tsn2_scache) { tsn2_scache = (TsnSetE2 *)calloc(TSN2_SETC_N, sizeof *tsn2_scache); if (!tsn2_scache) tsn2_oom(); }
  *tsn2_setc_at(h, k) = (TsnSetE2){ h, k, c, tsn2_proto_epoch, i };
}
#endif
