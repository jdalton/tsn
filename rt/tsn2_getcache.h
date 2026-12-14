// [[Get]] of a named key through one cache for the whole program: (hidden class of the receiver, key) -> where the value is.
// Behind the inline caches of the sites: receivers of many classes at one site, getters, absent keys, strings and numbers,
// and the runtime's own lookups. Included by tsn2_obj.h before tsn2_get_slow.
//
// An entry says what tsn2_get_slow would find, and stays right because
//  - a class's own keys, attributes, kind and prototype are fixed, and classes are never freed;
//  - what is found (or not found) on the prototypes is fixed while tsn2_proto_epoch stays: every object walked has a PROTO
//    class, and adding, deleting or redefining a key of such an object or changing its prototype raises the epoch
//    (tsn2_integ.h; the same argument as tsn2p_getm's, tsn2_opt.h). A value is read from its slot every time.
//  - a key string that was collected cannot come back as another key that matches: a key some class had when the entry was
//    made is alive for good, and one that was made later is in no class until the epoch is raised.
// Only receivers whose class decides alone (tsn2p_chain_only, tsn2_pic.h), no index keys, no private names, no proxies.
// The table is malloc'd (the collector scans static data); an entry's slot pointer is only followed while the epoch is the
// entry's, and then the class's prototypes, which hold the slot, are alive.
#ifndef TSN2_GETCACHE_H
#define TSN2_GETCACHE_H
enum { TSN2_GC_OWN = 1, TSN2_GC_OWNACC, TSN2_GC_PROTO, TSN2_GC_PROTOACC, TSN2_GC_ABSENT };
typedef struct { const TsnHC2 *h; const TsnStr2 *k; TsnV *p; uint64_t ep; uint32_t j, what; } TsnGetE2;
TSN2_VAR TsnGetE2 *tsn2_gcache;
#define TSN2_GETC_N 4096
#define TSN2_GETC_STR ((TsnHC2 *)(uintptr_t)8)   // "class" of every string / number
#define TSN2_GETC_NUM ((TsnHC2 *)(uintptr_t)16)
TSN2_FN bool tsn2p_chain_only(const TsnHC2 *h, const TsnStr2 *k);   // tsn2_pic.h
TSN2_FN __attribute__((noinline)) TsnGetE2 *tsn2_getc_fill(TsnV o, TsnHC2 *h, TsnStr2 *k) {
  TSN2_ACCN(3);
  if (!tsn2_gcache) { tsn2_gcache = (TsnGetE2 *)calloc(TSN2_GETC_N, sizeof *tsn2_gcache); if (!tsn2_gcache) tsn2_oom(); }
  TsnObj2 *q;
  TsnGetE2 n = { h, k, NULL, 0, 0, TSN2_GC_ABSENT };
  if (tsn2_isobj(o)) {
    // A numeric key can stop lookup at a view even without an own slot.
    if (h->kind == TSN2_K_BYTES && tsn2_maybe_numkey(k)) return NULL;
    // (a function's own key is what it is, also one that is made on first use: `prototype`)
    if ((!tsn2p_chain_only(h, k) && !(h->kind == TSN2_K_FUNC && tsn2_hc_find(h, k) >= 0)) || tsn2_key_private(k) || tsn2_index_key(k) >= 0) return NULL;
    int j = tsn2_hc_find(h, k);
    if (j >= 0) { n.j = (uint32_t)j; n.what = tsn2_hc_attr(h, (uint32_t)j) & TSN2_A_ACC ? TSN2_GC_OWNACC : TSN2_GC_OWN; goto put; }
    if (k == tsn2_k_length) return NULL;   // (inherited: an array, a function, a string wrapper above has a length no class names)
    q = h->proto;
  } else {
    if (h == TSN2_GETC_STR && (k == tsn2_k_length || tsn2_index_key(k) >= 0)) return NULL;
    q = h == TSN2_GETC_STR ? tsn2_string_proto : tsn2_number_proto;
    tsn2_mark_proto(q);
  }
  for (; q; q = q->hc->proto) {
    TsnHC2 *qh = q->hc;
    if (qh->kind == TSN2_K_BYTES && tsn2_maybe_numkey(k)) return NULL;
    if (!(qh->oflags & TSN2_HC_PROTO) || qh->kind == TSN2_K_PROXY || (qh->kind == TSN2_K_FUNC && k == tsn2_k_prototype)) return NULL;
    int j = tsn2_hc_find(qh, k);
    if (j < 0) continue;
    tsn2_gc_pin(q);
    if (qh->nkeys > qh->cap && qh->cap) tsn2_gc_pin((void *)(uintptr_t)q->s[qh->cap - 1]);
    n.p = tsn2_slot(q, (uint32_t)j); n.what = tsn2_hc_attr(qh, (uint32_t)j) & TSN2_A_ACC ? TSN2_GC_PROTOACC : TSN2_GC_PROTO;
    break;
  }
  n.ep = tsn2_proto_epoch;
put:;
  TsnGetE2 *e = &tsn2_gcache[(((uintptr_t)h >> 4) * 31 ^ ((uintptr_t)k >> 4)) & (TSN2_GETC_N - 1)];
  *e = n;
  return e;
}
// the entry for o.k, made when there is none; NULL: not a case for this cache
static inline TsnGetE2 *tsn2_getc_find(TsnV o, TsnStr2 *k) {
  TsnHC2 *h = tsn2_isobj(o) ? tsn2_o(o)->hc : tsn2_isstr(o) ? TSN2_GETC_STR : tsn2_isnum(o) ? TSN2_GETC_NUM : NULL;
  if (!h || (k->kind == TSN2_S1 && (unsigned)(k->b[0] - '0') <= 9)) return NULL;   // (an index key starts with a digit)
  // `length`: not a key of the class of an array, a string, a function, a typed array; of a plain object it is a key like any
  // other (bn.js: `this.length` of every big number went through tsn2_get_uncached at every read, REPORT-v2slow §3)
  if (k == tsn2_k_length && (!tsn2_isobj(o) || h->kind != TSN2_K_PLAIN)) return NULL;
  if (__builtin_expect(tsn2_gcache != NULL, 1)) {
    TsnGetE2 *e = &tsn2_gcache[(((uintptr_t)h >> 4) * 31 ^ ((uintptr_t)k >> 4)) & (TSN2_GETC_N - 1)];
    if (e->h == h && e->k == k && (e->what <= TSN2_GC_OWNACC || e->ep == tsn2_proto_epoch)) return e;
  }
  return tsn2_getc_fill(o, h, k);
}
// the value of o.k by its entry (may run a getter)
static inline TsnV tsn2_getc_val(TsnGetE2 *e, TsnV o) {
  switch (e->what) {
  case TSN2_GC_OWN: return *tsn2_slot(tsn2_o(o), e->j);
  case TSN2_GC_PROTO: return *e->p;
  case TSN2_GC_ABSENT: return TSN2_UNDEF;
  case TSN2_GC_OWNACC: return tsn2_acc_get(*tsn2_slot(tsn2_o(o), e->j), o);
  default: return tsn2_acc_get(*e->p, o);
  }
}
#endif
