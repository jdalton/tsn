// tsn2_dict.h — dictionary-mode objects (docs/REPORT-v2compat.md §3; included by tsn2_obj.h after tsn2_obj_addkey).
//
// A plain object whose named keys get deleted (a cache, a map of ids: `o[k] = v; ... delete o[k]`) leaves the shared
// hidden classes for good and gets a class of its own, the dictionary (TSN2_HC_DICT): a TsnHC2 like any other — the
// keys in insertion order, the attributes, the prototype, the flags — so everything that reads an object through its class
// (own keys and their order, for-in, JSON, spread, descriptors, inspect) works on it unchanged. What differs:
//  - the class is the object's alone and is changed in place: adding a key appends to its key array, deleting one leaves
//    a tombstone (tsn2_dict_tomb, a private name: no enumeration sees it, no lookup asks for it) whose slot holds
//    undefined; tombstones are squeezed out when they are half of the keys (and trailing ones at once). O(1) amortized
//    for both, against a re-lay of all keys on a new class chain per delete;
//  - keys are found through an open-addressing index of the class (key pointer -> position), not the program-wide
//    (class, key) cache;
//  - NO CACHE EVER HOLDS A DICTIONARY CLASS: inline caches (tsn2_ic_fill), the get / set caches, prototype-chain PICs
//    (tsn2p_chain_only), copy plans, private-name caches refuse it where they are filled, entry contracts check it on every call (tsn2_contract.h), so their
//    tests of an object's class never hit and the object takes the dictionary path of the slow functions. That is what
//    makes the in-place changes safe; and since no dictionary class is ever in a cache, the block can be freed.
//  - the class, its key array, attributes and index are GC blocks, kept alive by the object (tsn2_trace_block marks
//    o->hc of a plain object whose class has the flag) and freed with it. Other classes are malloc'd and never freed.
//  - layout: always the overflow layout (nkeys > cap; tombstones pad a small one), so slots never change place between
//    inline and overflow while the class is changed in place.
// No way back: a dictionary stays one. Its prototype, integrity level and attributes change in place (tsn2_integ.h,
// tsn2_def_own); when it is a prototype (TSN2_HC_PROTO, set in place) every change raises tsn2_proto_epoch like the
// changes of any prototype.
// Which objects: kind PLAIN, no class flags (not a prototype, extensible), at least one inline slot, not the global
// object. Others keep the re-lay (tsn2_delete).
#ifndef TSN2_DICT_H
#define TSN2_DICT_H
typedef struct TsnDict2 {
  TsnHC2 h;
  uint32_t kcap, ntomb;       // capacity of h.keys (and h.attr); tombstones among h.keys[0 .. h.nkeys)
  uint32_t icap, iused;       // the index: slots (a power of 2, 0: none yet), slots not empty (deleted ones too)
  uint32_t *idx;              // position + 1; 0: empty; TSN2_DICT_GONE: deleted
} TsnDict2;
#define TSN2_DICT_GONE 0xFFFFFFFFu
TSN2_FN TsnV tsn2_get_proto(TsnObj2 *q, TsnStr2 *k, TsnV recv);
TSN2_FN TsnV tsn2_acc_get(TsnV slot, TsnV recv);
TSN2_FN TsnV tsn2_new_private(TsnV desc);   // tsn2_class.h
TSN2_VAR TsnStr2 *tsn2_dict_tomb;
TSN2_VAR uint64_t tsn2_dict_made;   // objects that went to dictionary mode
TSN2_VAR uint64_t tsn2_del_relaid;  // classes a delete may have made by re-laying keys (the budget of small objects, tsn2_delete)
static inline TsnDict2 *tsn2_dict_of(const TsnHC2 *h) { return (TsnDict2 *)(void *)(uintptr_t)h; }
static inline uint32_t tsn2_dict_hash(const TsnStr2 *k) { return (uint32_t)(((uint64_t)(uintptr_t)k * 0x9E3779B97F4A7C15ull) >> 32); }
// the slot of key position i (the overflow layout, whatever nkeys is at the moment)
static inline TsnV *tsn2_dict_slot(TsnObj2 *o, uint32_t cap, uint32_t i) {
  return i < cap - 1 ? &o->s[i] : &((TsnV *)(uintptr_t)o->s[cap - 1])[i - (cap - 1)];
}
// fill the (cleared) index from the keys
TSN2_FN void tsn2_dict_index_fill(TsnDict2 *d) {
  uint32_t m = d->icap - 1, used = 0;
  for (uint32_t i = 0; i < d->h.nkeys; i++) {
    TsnStr2 *k = d->h.keys[i];
    if (k == tsn2_dict_tomb) continue;
    uint32_t j = tsn2_dict_hash(k) & m;
    while (d->idx[j]) j = (j + 1) & m;
    d->idx[j] = i + 1; used++;
  }
  d->iused = used;
}
// an index with room for `want` keys. May collect.
TSN2_FN void tsn2_dict_index_new(TsnDict2 *d, uint32_t want) {
  uint32_t n = 32;
  while (n < want * 2) n *= 2;
  uint32_t *x = (uint32_t *)tsn2_alloc(TSN2_GK_RAW, sizeof(uint32_t) * n);
  d->idx = x; d->icap = n; tsn2_wb(&d->idx);
  tsn2_dict_index_fill(d);
}
// the position of key k in the dictionary class h (-1: not a key). Allocates nothing.
TSN2_FN int tsn2_dict_find(const TsnHC2 *h, const TsnStr2 *k) {
  const TsnDict2 *d = tsn2_dict_of(h);
  if (!d->idx) {
    for (uint32_t i = 0; i < h->nkeys; i++) if (h->keys[i] == k) return (int)i;
    return -1;
  }
  uint32_t m = d->icap - 1;
  for (uint32_t j = tsn2_dict_hash(k) & m; d->idx[j]; j = (j + 1) & m) {
    uint32_t p = d->idx[j];
    if (p != TSN2_DICT_GONE && h->keys[p - 1] == k) return (int)p - 1;
  }
  return -1;
}
// squeeze the tombstones out (the keys keep their order; the object keeps the overflow layout). Allocates nothing.
TSN2_FN void tsn2_dict_compact(TsnObj2 *o) {
  TsnDict2 *d = tsn2_dict_of(o->hc);
  uint32_t n = d->h.nkeys, cap = d->h.cap, w = 0;
  TsnStr2 **ks = d->h.keys; uint8_t *at = d->h.attr;
  if (d->h.oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;   // (slots move: prototype-chain caches hold slot addresses)
  for (uint32_t r = 0; r < n; r++) {
    if (ks[r] == tsn2_dict_tomb) continue;
    if (w != r) { ks[w] = ks[r]; if (at) at[w] = at[r]; *tsn2_dict_slot(o, cap, w) = *tsn2_dict_slot(o, cap, r); }
    w++;
  }
  uint32_t live = w;
  while (w < cap + 1) { ks[w] = tsn2_dict_tomb; if (at) at[w] = 0; *tsn2_dict_slot(o, cap, w) = TSN2_UNDEF; w++; }
  for (uint32_t i = w; i < n; i++) { ks[i] = NULL; if (at) at[i] = 0; *tsn2_dict_slot(o, cap, i) = TSN2_UNDEF; }
  d->h.nkeys = w; d->ntomb = w - live;
  tsn2_wb_range(o->s, cap);
  TsnV *ovf = (TsnV *)(uintptr_t)o->s[cap - 1];
  tsn2_wb_range(ovf, w - (cap - 1));
  tsn2_wb_range(ks, w);
  if (d->idx) { memset(d->idx, 0, sizeof(uint32_t) * d->icap); tsn2_dict_index_fill(d); }
}
// may o go to dictionary mode?
TSN2_FN bool tsn2_dict_can(TsnObj2 *o) {
  TsnHC2 *h = o->hc;
  if (h->kind != TSN2_K_PLAIN || h->oflags || !h->cap || tsn2_is_global(o)) return false;
  for (uint32_t i = 0; h->attr && i < h->nkeys; i++) if (h->attr[i] & TSN2_A_WATCH) return false;
  return true;
}
// o (tsn2_dict_can) goes to dictionary mode: the same keys at the same positions. May collect.
TSN2_FN void tsn2_dict_make(TsnV ov) {
  TsnObj2 *o = tsn2_o(ov);
  TsnHC2 *old = o->hc;
  uint32_t n = old->nkeys, cap = old->cap, n1 = n > cap ? n : cap + 1, kcap = 16;
  while (kcap < n1 + n1 / 2) kcap *= 2;
  if (!tsn2_dict_tomb) { TsnStr2 *t = tsn2_s(tsn2_new_private(tsn2_cs("#deleted"))); tsn2_dict_tomb = t; }
  TsnDict2 *d = (TsnDict2 *)tsn2_alloc(TSN2_GK_CONS, sizeof(TsnDict2));
  TsnStr2 **ks = (TsnStr2 **)tsn2_alloc(TSN2_GK_REFS, sizeof(TsnStr2 *) * kcap);
  uint8_t *at = NULL;
  uint32_t any = 0;
  for (uint32_t i = 0; old->attr && i < n; i++) any |= old->attr[i];
  if (any) at = (uint8_t *)tsn2_alloc(TSN2_GK_RAW, kcap);
  TsnV *ovf = NULL;
  if (n <= cap) { uint32_t w = 8; while (w < n1 - (cap - 1)) w *= 2; ovf = (TsnV *)tsn2_alloc(TSN2_GK_VALS, sizeof(TsnV) * w); }
  o = tsn2_o(ov);
  memcpy(ks, old->keys, sizeof(TsnStr2 *) * n);
  if (at) memcpy(at, old->attr, n);
  for (uint32_t i = n; i < n1; i++) ks[i] = tsn2_dict_tomb;
  d->h.nkeys = n1; d->h.cap = cap; d->h.kind = TSN2_K_PLAIN; d->h.ekind = old->ekind;
  d->h.order = 2 | 8;   // tsn2_plain_order / tsn2_no_enum: never the class-order shortcuts (the keys change)
  d->h.oflags = TSN2_HC_DICT; d->h.proto = old->proto; d->h.keys = ks; d->h.attr = at;
  d->kcap = kcap; d->ntomb = n1 - n;
  tsn2_wb_range(d, sizeof(TsnDict2) / 8); tsn2_wb_range(ks, n1);   // (the later allocations above may have made them old)
  if (ovf) {   // enter the overflow layout: the last inline value moves out
    ovf[0] = n == cap ? o->s[cap - 1] : TSN2_UNDEF;
    for (uint32_t i = 1; i < n1 - (cap - 1); i++) ovf[i] = TSN2_UNDEF;
    for (uint32_t i = n; i + 1 < cap; i++) o->s[i] = TSN2_UNDEF;
    o->s[cap - 1] = (TsnV)(uintptr_t)ovf;
    tsn2_wb_range(o->s, cap);
  }
  o->hc = &d->h; tsn2_wb(&o->hc);
  if (n1 > 8) tsn2_dict_index_new(d, n1 + n1 / 2);
  tsn2_dict_made++;
}
// add key k (not a key of o) with value v and attributes a to the dictionary o. May collect.
TSN2_FN void tsn2_dict_add(TsnV ov, TsnStr2 *k, TsnV v, uint8_t a) {
  TsnObj2 *o = tsn2_o(ov);
  TsnDict2 *d = tsn2_dict_of(o->hc);
  uint32_t cap = d->h.cap;
  if (d->h.oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;
  if (d->h.nkeys == d->kcap) {
    if (d->ntomb * 4 >= d->h.nkeys) tsn2_dict_compact(o);
    else {
      uint32_t kc = d->kcap * 2;
      TsnStr2 **ks = (TsnStr2 **)tsn2_alloc(TSN2_GK_REFS, sizeof(TsnStr2 *) * kc);
      o = tsn2_o(ov); d = tsn2_dict_of(o->hc);
      memcpy(ks, d->h.keys, sizeof(TsnStr2 *) * d->h.nkeys);
      if (d->h.attr) {
        uint8_t *at = (uint8_t *)tsn2_alloc(TSN2_GK_RAW, kc);
        o = tsn2_o(ov); d = tsn2_dict_of(o->hc);
        memcpy(at, d->h.attr, d->h.nkeys);
        d->h.attr = at; tsn2_wb(&d->h.attr);
      }
      d->h.keys = ks; d->kcap = kc; tsn2_wb(&d->h.keys);
    }
  }
  if (a && !d->h.attr) {
    uint8_t *at = (uint8_t *)tsn2_alloc(TSN2_GK_RAW, d->kcap);
    o = tsn2_o(ov); d = tsn2_dict_of(o->hc);
    d->h.attr = at; tsn2_wb(&d->h.attr);
  }
  uint32_t i = d->h.nkeys, at_ovf = i - (cap - 1);
  TsnV *ovf = (TsnV *)(uintptr_t)o->s[cap - 1];
  if (at_ovf >= TSN2_HDR(ovf)->words) {
    uint32_t have = TSN2_HDR(ovf)->words;
    TsnV *nv = (TsnV *)tsn2_alloc(TSN2_GK_VALS, sizeof(TsnV) * have * 2);
    o = tsn2_o(ov); d = tsn2_dict_of(o->hc);
    if (d->h.oflags & TSN2_HC_PROTO) tsn2_gc_pin(nv);
    ovf = (TsnV *)(uintptr_t)o->s[cap - 1];
    memcpy(nv, ovf, sizeof(TsnV) * at_ovf);
    ovf = nv; o->s[cap - 1] = (TsnV)(uintptr_t)ovf; tsn2_wb(&o->s[cap - 1]);
  }
  if (d->idx ? (d->iused + 1) * 2 > d->icap : i + 1 > 8) { tsn2_dict_index_new(d, (i + 1) + (i + 1) / 2); o = tsn2_o(ov); ovf = (TsnV *)(uintptr_t)o->s[cap - 1]; }
  // (nothing allocates from here on)
  d->h.keys[i] = k; tsn2_wb(&d->h.keys[i]);
  if (d->h.attr) d->h.attr[i] = a;
  ovf[at_ovf] = v; tsn2_wb(&ovf[at_ovf]);
  d->h.nkeys = i + 1;
  if (d->idx) {
    uint32_t m = d->icap - 1, j = tsn2_dict_hash(k) & m;
    while (d->idx[j] && d->idx[j] != TSN2_DICT_GONE) j = (j + 1) & m;
    if (!d->idx[j]) d->iused++;
    d->idx[j] = i + 1;
  }
}
// delete the key at position j of the dictionary o. Allocates nothing.
TSN2_FN void tsn2_dict_del(TsnObj2 *o, uint32_t j) {
  TsnDict2 *d = tsn2_dict_of(o->hc);
  uint32_t cap = d->h.cap;
  TsnStr2 *k = d->h.keys[j];
  if (d->h.oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;
  if (d->idx) {
    uint32_t m = d->icap - 1;
    for (uint32_t x = tsn2_dict_hash(k) & m; d->idx[x]; x = (x + 1) & m) if (d->idx[x] == j + 1) { d->idx[x] = TSN2_DICT_GONE; break; }
  }
  d->h.keys[j] = tsn2_dict_tomb;
  if (d->h.attr) d->h.attr[j] = 0;
  *tsn2_dict_slot(o, cap, j) = TSN2_UNDEF;
  d->ntomb++;
  while (d->h.nkeys > cap + 1 && d->h.keys[d->h.nkeys - 1] == tsn2_dict_tomb) { d->h.nkeys--; d->ntomb--; d->h.keys[d->h.nkeys] = NULL; }
  if (d->ntomb > 32 && d->ntomb * 2 > d->h.nkeys) tsn2_dict_compact(o);
}
// the attribute array of the dictionary ov (made when there is none). May collect.
TSN2_FN uint8_t *tsn2_dict_attrs(TsnV ov) {
  TsnDict2 *d = tsn2_dict_of(tsn2_o(ov)->hc);
  if (!d->h.attr) {
    uint8_t *at = (uint8_t *)tsn2_alloc(TSN2_GK_RAW, d->kcap);
    d = tsn2_dict_of(tsn2_o(ov)->hc);
    d->h.attr = at; tsn2_wb(&d->h.attr);
  }
  return d->h.attr;
}
// [[Get]] of a named key on a dictionary object
TSN2_FN TsnV tsn2_dict_get(TsnV o, TsnStr2 *k) {
  TsnObj2 *p = tsn2_o(o);
  int j = tsn2_dict_find(p->hc, k);
  if (j < 0) return tsn2_get_proto(p->hc->proto, k, o);
  TsnV v = *tsn2_dict_slot(p, p->hc->cap, (uint32_t)j);
  return __builtin_expect(p->hc->attr != NULL, 0) && (p->hc->attr[j] & TSN2_A_ACC) ? tsn2_acc_get(v, o) : v;
}
// a use of a dictionary class where only shared classes may come (a caller that was not taught about dictionaries)
TSN2_FN __attribute__((noreturn, cold, noinline)) void tsn2_dict_bug(const char *where) {
  fflush(stdout); fprintf(stderr, "tsn: internal error: a dictionary-mode object's class reached %s\n", where); abort();
}
#endif
