// Copying the own enumerable properties of a plain object (Object.assign, object spread and rest) straight from its slots:
// no list of entries in between. Included by tsn2_syn.h.
#ifndef TSN2_COPYPROPS_H
#define TSN2_COPYPROPS_H
// may k be an array index ("0", "17")? Keys are flat.
static inline bool tsn2_maybe_index(const TsnStr2 *k) { return k->kind == TSN2_S1 && k->len && (uint8_t)(k->b[0] - '0') <= 9 && !tsn2_key_symbol(k); }
// o's own property order is its class's key order, strings before symbols (a plain object without canonical index keys)
// (the first question about a class: out of line, once per class; the answer is kept in h->order)
TSN2_FN __attribute__((noinline)) bool tsn2_plain_order_fill(TsnHC2 *h) {
  bool ok = h->kind == TSN2_K_PLAIN;
  for (uint32_t i = 0; ok && i < h->nkeys; i++) if (tsn2_maybe_index(h->keys[i]) && tsn2_index_key(h->keys[i]) >= 0) ok = false;
  h->order |= ok ? 1 : 2;   // (a class's keys and kind are fixed)
  return ok;
}
static inline bool tsn2_plain_order(const TsnObj2 *o) {
  TsnHC2 *h = o->hc;
  if (__builtin_expect(h->order & 3, 1)) return h->order & 1;
  return tsn2_plain_order_fill(h);
}
// has the class no enumerable key that is a string?
static inline bool tsn2_no_enum(TsnHC2 *h) {
  if (h->order & 12) return h->order & 4;
  bool some = false;
  for (uint32_t i = 0; !some && i < h->nkeys; i++) some = !(tsn2_hc_attr(h, i) & TSN2_A_NOENUM) && !tsn2_key_symbol(h->keys[i]) && !tsn2_key_private(h->keys[i]);
  h->order |= some ? 8 : 4;
  return !some;
}
// ---- copy plans: (source class, target class) -> the target's class afterwards and where each value goes ----
// What tsn2_copy_plain did once for a pair of classes is done again for the same pair by slots: the values of the source's
// enumerable string-keyed data properties are stored straight into the target's slots and the target takes its final class
// at once. Only where nothing can run in between: the source has no accessor and no symbol key, the target is a plain
// extensible object that is not a prototype, every key it has already is a writable data property (an [[Set]] there is a
// store), and for Object.assign ([[Set]]) no prototype of the target has the keys it adds (the plan is of the prototypes'
// epoch: tsn2_proto_epoch). Classes are never freed, so a plan stays right for its pair.
typedef struct TsnCopyPlan2 {
  const TsnHC2 *hs, *h0; TsnHC2 *h1;
  uint64_t ep;            // tsn2_proto_epoch it was made in (Object.assign that adds keys); ~0: any
  uint64_t exmask;        // bitmask of excluded source key indices (0: none; used for plain-order rest destructuring)
  uint32_t n; bool set, ident;
  uint16_t pr[];          // n pairs: source key position, target key position (by h1)
} TsnCopyPlan2;
#define TSN2_CPLAN_N 4096
TSN2_VAR TsnCopyPlan2 **tsn2_cplans;
TSN2_VAR uint32_t tsn2_cplan_fail[TSN2_CPLAN_N];   // pairs that got no plan, by slot (a few tries, then no more)
static inline uint32_t tsn2_cplan_at(const TsnHC2 *hs, const TsnHC2 *h0, bool set, uint64_t exmask) {
  uint64_t x = ((uintptr_t)hs >> 4) * 31 ^ ((uintptr_t)h0 >> 4) * 7 ^ (uint64_t)set ^ (exmask * 0x9E3779B97F4A7C15ull);
  return (uint32_t)((x ^ (x >> 16)) & (TSN2_CPLAN_N - 1));
}
// the plan for copying from class hs into class h0 (h1: the class tsn2_copy_plain gave the target): NULL when there is none
TSN2_FN TsnCopyPlan2 *tsn2_cplan_make(const TsnHC2 *hs, TsnHC2 *h0, const TsnHC2 *h1, bool set, uint64_t exmask) {
  if (h0->kind != TSN2_K_PLAIN || (h0->oflags & (TSN2_HC_NOEXT | TSN2_HC_PROTO)) || hs->nkeys > 0xFFFF) return NULL;
  uint32_t n = 0;
  for (uint32_t i = 0; i < hs->nkeys; i++) {
    if (exmask && i < 64 && (exmask & (1ull << i))) continue;
    TsnStr2 *k = hs->keys[i]; uint8_t a = tsn2_hc_attr(hs, i);
    if (tsn2_key_symbol(k) || (a & TSN2_A_ACC)) return NULL;
    if (!tsn2_key_private(k) && !(a & TSN2_A_NOENUM)) n++;
  }
  TsnCopyPlan2 *p = (TsnCopyPlan2 *)malloc(sizeof *p + sizeof(uint16_t) * 2 * n);
  if (!p) tsn2_oom();
  p->hs = hs; p->h0 = h0; p->n = 0; p->set = set; p->ident = false; p->ep = ~(uint64_t)0; p->exmask = exmask;
  TsnHC2 *c = h0;
  bool ident = h0->nkeys == 0 && hs->nkeys <= hs->cap;
  for (uint32_t i = 0; i < hs->nkeys; i++) {
    if (exmask && i < 64 && (exmask & (1ull << i))) { ident = false; continue; }
    TsnStr2 *k = hs->keys[i]; uint8_t a = tsn2_hc_attr(hs, i);
    if (tsn2_key_private(k) || (a & TSN2_A_NOENUM)) { ident = false; continue; }
    if (k == tsn2_iname("__proto__")) goto none;
    int j = tsn2_hc_find(c, k);
    if (j >= 0) {   // a store into a key the target has (defining it again changes nothing only when it is a plain data property)
      uint8_t b = tsn2_hc_attr(c, (uint32_t)j);
      if (set ? (b & (TSN2_A_RO | TSN2_A_ACC | TSN2_A_WATCH)) != 0 : b != 0) goto none;
    } else {
      if (set) {   // OrdinarySet adds the key when no prototype has it (each prototype's changes bump the epoch)
        for (TsnObj2 *q = c->proto; q; q = q->hc->proto) {
          if (!(q->hc->oflags & TSN2_HC_PROTO) || q->hc->kind == TSN2_K_PROXY || q->hc->kind == TSN2_K_FUNC || tsn2_hc_find(q->hc, k) >= 0) goto none;
        }
        p->ep = tsn2_proto_epoch;
      }
      j = (int)c->nkeys;
      c = tsn2_hc_add_a(c, k, 0);
    }
    if ((uint32_t)j != i) ident = false;
    p->pr[2 * p->n] = (uint16_t)i; p->pr[2 * p->n + 1] = (uint16_t)j; p->n++;
  }
  if (c != h1 || c->nkeys > 0xFFFF || !c->cap || c->cap != h0->cap) goto none;
  p->h1 = c;
  p->ident = ident && c->nkeys <= c->cap && p->n == c->nkeys;
  return p;
none:
  free(p);
  return NULL;
}
// copy by the plan for (src's class, to's class, exmask), when there is one; false: nothing done
static inline bool tsn2_cplan_run(TsnV to, TsnV src, bool set, uint64_t exmask) {
  if (!tsn2_cplans) return false;
  TsnObj2 *d = tsn2_o(to), *s = tsn2_o(src);
  const TsnHC2 *h0 = d->hc;
  TsnCopyPlan2 *p = tsn2_cplans[tsn2_cplan_at(s->hc, h0, set, exmask)];
  if (!p || p->hs != s->hc || p->h0 != h0 || p->set != set || p->exmask != exmask || (p->ep != ~(uint64_t)0 && p->ep != tsn2_proto_epoch)) return false;
  TsnHC2 *h1 = p->h1;
  uint32_t cap = h1->cap;
  if (__builtin_expect(p->ident, 1)) {
    if (p->n) {
      memcpy(d->s, s->s, sizeof(TsnV) * p->n);
      tsn2_wb_range(d->s, p->n);
    }
    d->hc = h1;
    return true;
  }
  if (__builtin_expect(h1->nkeys <= cap && s->hc->nkeys <= s->hc->cap, 1)) {
    for (uint32_t i = 0; i < p->n; i++) d->s[p->pr[2 * i + 1]] = s->s[p->pr[2 * i]];
    if (p->n) tsn2_wb_range(d->s, h1->nkeys);
    d->hc = h1;
    return true;
  }
  TsnV *ovf = NULL;
  if (h1->nkeys > cap) {   // the overflow layout (tsn2_obj_addkey_a): positions >= cap-1 in the array slot cap-1 points at
    uint32_t novf = h1->nkeys - (cap - 1);
    if (h0->nkeys > h0->cap) {
      ovf = (TsnV *)(uintptr_t)d->s[cap - 1];
      uint32_t have = TSN2_HDR(ovf)->words;
      if (novf > have) {
        uint32_t w = have; while (w < novf) w *= 2;
        TsnV *nv = (TsnV *)tsn2_alloc(TSN2_GK_VALS, sizeof(TsnV) * w);
        d = tsn2_o(to); s = tsn2_o(src); ovf = (TsnV *)(uintptr_t)d->s[cap - 1];
        if (h1->oflags & TSN2_HC_PROTO) tsn2_gc_pin(nv);
        memcpy(nv, ovf, sizeof(TsnV) * (h0->nkeys - (cap - 1)));
        ovf = nv; d->s[cap - 1] = (TsnV)(uintptr_t)ovf; tsn2_wb(&d->s[cap - 1]);
      }
    } else {
      uint32_t w = 8; while (w < novf) w *= 2;
      ovf = (TsnV *)tsn2_alloc(TSN2_GK_VALS, sizeof(TsnV) * w);
      d = tsn2_o(to); s = tsn2_o(src);
      if (h1->oflags & TSN2_HC_PROTO) tsn2_gc_pin(ovf);
      if (h0->nkeys == cap) ovf[0] = d->s[cap - 1];
      d->s[cap - 1] = (TsnV)(uintptr_t)ovf; tsn2_wb(&d->s[cap - 1]);
    }
  }
  for (uint32_t i = 0; i < p->n; i++) {
    TsnV v = *tsn2_slot(s, p->pr[2 * i]);
    uint32_t j = p->pr[2 * i + 1];
    TsnV *t = ovf && j >= cap - 1 ? &ovf[j - (cap - 1)] : &d->s[j];
    *t = v; tsn2_wb(t);
  }
  d->hc = h1;
  return true;
}
TSN2_FN __attribute__((noinline)) void tsn2_cplan_note(TsnV to, const TsnHC2 *hs, TsnHC2 *h0, bool set, uint64_t exmask) {
  uint32_t at = tsn2_cplan_at(hs, h0, set, exmask);
  if (tsn2_cplan_fail[at] > 8 || ((hs->oflags | h0->oflags | tsn2_o(to)->hc->oflags) & TSN2_HC_DICT)) return;
  TsnCopyPlan2 *p = tsn2_cplan_make(hs, h0, tsn2_o(to)->hc, set, exmask);
  if (!p) { tsn2_cplan_fail[at]++; return; }
  if (!tsn2_cplans) { tsn2_cplans = (TsnCopyPlan2 **)calloc(TSN2_CPLAN_N, sizeof *tsn2_cplans); if (!tsn2_cplans) tsn2_oom(); }
  free(tsn2_cplans[at]);
  tsn2_cplans[at] = p;
}
TSN2_FN TsnV tsn2_getc_only(TsnV src, TsnStr2 *k) { TsnIC2 ic = {0}; return tsn2_get(src, k, &ic); }
// copy the properties of src (tsn2_plain_order) to `to`: [[Set]] (Object.assign) or CreateDataProperty (spread/rest).
// Getters and setters may run any code, so src's class is looked at again before each key: a key gone or made non-enumerable
// is left out, and keys added since are not copied (the key list was taken first). May collect; may throw (tsn2_pend).
TSN2_FN void tsn2_copy_plain_ex(TsnV to, TsnV src, bool set, uint64_t exmask) {
  if (tsn2_cplan_run(to, src, set, exmask)) return;
  const TsnHC2 *h = tsn2_o(src)->hc;
  TsnHC2 *h0 = tsn2_o(to)->hc;
  for (int symbols = 0; symbols < 2; symbols++) {
    uint32_t nsym = 0;
    for (uint32_t i = 0; i < h->nkeys; i++) {
      if (exmask && i < 64 && (exmask & (1ull << i))) continue;
      TsnStr2 *k = h->keys[i];
      if (tsn2_key_symbol(k)) { nsym++; if (!symbols) continue; }
      else if (symbols || tsn2_key_private(k)) continue;
      TsnObj2 *o = tsn2_o(src);
      int j = o->hc == h ? (int)i : tsn2_hc_find(o->hc, k);
      if (j < 0) continue;
      uint8_t at = tsn2_hc_attr(o->hc, (uint32_t)j);
      if (at & TSN2_A_NOENUM) continue;
      TsnV v = at & TSN2_A_ACC ? tsn2_getc_only(src, k) : *tsn2_slot(o, (uint32_t)j);
      if (tsn2_pend) return;
      if (set) { TsnIC2 ic = {0}; tsn2_set_wb(to, k, v, &ic); } else tsn2_def_own(to, k, v, 0);
      if (tsn2_pend) return;
    }
    if (!nsym) { if (tsn2_isobj(to) && h0->kind == TSN2_K_PLAIN) tsn2_cplan_note(to, h, h0, set, exmask); return; }
  }
}
TSN2_FN void tsn2_copy_plain(TsnV to, TsnV src, bool set) { tsn2_copy_plain_ex(to, src, set, 0); }
#endif
