// tsn2_kind.h — slot kinds of class instances: the write side keeps them, reads trust them (docs/REPORT-v2slot.md R4;
// included by tsn2_obj.h before the set cache).
//
// A kinded class K is a copy of the class P that a constructor's init-prefix keys reach (tsn2p_new_inst): the same keys,
// slots, attributes, prototype and flags, but reached by no transition (only tsn2p_new_inst gives it), with a kind per slot
// in K->rare->kinds. TSN2_SK_NUM: slot i holds a number in every object whose class is K. Compiled code reads such a slot
// without a check behind its test of the class (OOp::InstGet of a kinded slot, src/lir_opt.rs).
// Every write keeps it true:
// - compiled stores into a kinded slot test the value (OOp::InstSet / InstDef), or the value is already a number;
// - generic stores (tsn2_set_slow, tsn2_def_own, the set cache, super.k = v, Reflect.set / proxies) call tsn2_kind_w first,
//   and no inline cache is ever filled for a kinded slot, so they always get here (the set cache may hold the slot: its
//   hit calls tsn2_kind_w too, tsn2_setcache.h).
// A value of another kind moves the object back to P first (K->rare->unkind: the same layout): legal JS stays legal, the
// object only leaves the class the check-free reads test for (2026-12-09, rule (a)). Other operations that reshape
// an object (adding / deleting keys, changing attributes, prototype or integrity level) already give it another class.
// tsn2_hc_kind is the table's interface: (P, kind per slot) → K, for any source of slot facts (speculative ones too).
#ifndef TSN2_KIND_H
#define TSN2_KIND_H
#define TSN2_SK_ANY 0
#define TSN2_SK_NUM 1
TSN2_VAR uint64_t tsn2_kind_nbreak;   // objects moved back to their plain class
static inline bool tsn2_hc_kinded(const TsnHC2 *h) { return h->rare && h->rare->unkind; }
static inline bool tsn2_kind_ok(uint8_t k, TsnV v) { return k == TSN2_SK_ANY || (k == TSN2_SK_NUM && tsn2_isnum(v)); }
TSN2_FN __attribute__((noinline, cold)) void tsn2_kind_break(TsnObj2 *p) { p->hc = p->hc->rare->unkind; tsn2_kind_nbreak++; }
// before a generic store of v into slot i (< nkeys) of p
static inline void tsn2_kind_w(TsnObj2 *p, uint32_t i, TsnV v) {
  const TsnHC2 *h = p->hc;
  if (__builtin_expect(h->rare != NULL, 0) && h->rare->unkind && !tsn2_kind_ok(h->rare->kinds[i], v)) tsn2_kind_break(p);
}
// slot i of class h has a kind: no inline cache may store into it
static inline bool tsn2_kind_slot(const TsnHC2 *h, uint32_t i) { return h->rare && h->rare->unkind && h->rare->kinds[i] != TSN2_SK_ANY; }
// the kinded class of P with kinds ks[0 .. P->nkeys): P itself when no slot has a kind, when P's keys overflow the inline
// slots, or when P already has a kinded class with other kinds (one per P)
TSN2_FN TsnHC2 *tsn2_hc_kind(TsnHC2 *P, const uint8_t *ks) {
  uint32_t n = P->nkeys, any = 0;
  for (uint32_t i = 0; i < n; i++) any |= ks[i];
  if (!any || tsn2_hc_kinded(P) || n > P->cap) return P;
  TsnHCRare2 *r = tsn2_hc_rare(P);
  if (r->kinded) return memcmp(r->kinded->rare->kinds, ks, n) ? P : r->kinded;
  TsnHC2 *K = tsn2_hc_new();
  K->nkeys = n; K->cap = P->cap; K->kind = P->kind; K->ekind = P->ekind; K->order = P->order & (uint8_t)~64; K->oflags = P->oflags; K->proto = P->proto;
  K->keys = P->keys;     // (shared like a sibling transition's: tsn2_hckeys.h copies when a second class appends)
  K->parent = P->parent; // (tsn2_hc_base and replays from the root work as from P)
  K->attr = tsn2_attr_copy(P->attr, n, n);
  TsnHCRare2 *kr = tsn2_hc_rare(K);
  kr->kinds = (uint8_t *)malloc(n);
  if (!kr->kinds) tsn2_oom();
  memcpy(kr->kinds, ks, n);
  kr->unkind = P;
  r->kinded = K;
  return K;
}
#endif
