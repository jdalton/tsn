// tsn2_hctree.h — making hidden classes, and the transitions between them (REPORT-v2pi §31; included by tsn2_obj.h).
// A transition adds one key or several: the class of an object literal is made at once, not with a class for every key on the
// way to it. A class on the way is made when something reaches it (an object that gets these keys one by one, a literal with
// the same first keys): it goes between the two (tsn2_hc_split). So the class of a list of keys (with attributes) from a root
// is still one, however the objects got them.
#ifndef TSN2_HCTREE_H
#define TSN2_HCTREE_H
// Every hidden class is made by tsn2_hc_new: the collector visits each class's proto pointer as a root (prototypes may be
// any object, young or old; the class is not in the heap and never collected).
#define TSN2_HC_CHUNK 256
TSN2_VAR TsnHC2 **tsn2_hcs; TSN2_VAR size_t tsn2_nhcs; TSN2_VAR size_t tsn2_chcs;   // chunks of TSN2_HC_CHUNK classes
static inline TsnHC2 *tsn2_hc_at(size_t i) { return &tsn2_hcs[i / TSN2_HC_CHUNK][i % TSN2_HC_CHUNK]; }
TSN2_FN TsnHC2 *tsn2_hc_new(void) {
  TSN2_ACCN(7);
  size_t c = tsn2_nhcs / TSN2_HC_CHUNK;
  if (tsn2_nhcs % TSN2_HC_CHUNK == 0) {
    if (c == tsn2_chcs) { tsn2_chcs = tsn2_chcs ? tsn2_chcs * 2 : 16; tsn2_hcs = (TsnHC2 **)realloc(tsn2_hcs, sizeof(TsnHC2 *) * tsn2_chcs); if (!tsn2_hcs) tsn2_oom(); }
    tsn2_hcs[c] = (TsnHC2 *)calloc(TSN2_HC_CHUNK, sizeof(TsnHC2));
    if (!tsn2_hcs[c]) tsn2_oom();
  }
  return tsn2_hc_at(tsn2_nhcs++);
}
TSN2_FN TsnHCRare2 *tsn2_hc_rare(TsnHC2 *h) {
  if (!h->rare) { h->rare = (TsnHCRare2 *)calloc(1, sizeof *h->rare); if (!h->rare) tsn2_oom(); }
  return h->rare;
}

// ---- transitions ----
// where h keeps the class its transition by key k with attributes a leads to (NULL: no such transition)
static inline TsnHC2 **tsn2_hc_edge(TsnHC2 *h, const TsnStr2 *k, uint8_t a) {
  if (h->ntr && !h->trcap) return h->tr1->keys[h->nkeys] == k && tsn2_hc_attr(h->tr1, h->nkeys) == a ? &h->tr1 : NULL;
  for (uint32_t i = 0; i < h->ntr; i++) if (h->tr[i].k == k && h->tr[i].a == a) return &h->tr[i].c;
  return NULL;
}
TSN2_FN void tsn2_hc_edge_add(TsnHC2 *h, TsnHC2 *c) {
  if (!h->ntr) { h->tr1 = c; h->ntr = 1; return; }
  if (!h->trcap || h->ntr == h->trcap) {
    TsnHC2 *one = h->trcap ? NULL : h->tr1;
    h->trcap = h->trcap ? h->trcap * 2 : 2;
    h->tr = (TsnHCEdge2 *)realloc(one ? NULL : h->tr, sizeof *h->tr * h->trcap);
    if (!h->tr) tsn2_oom();
    if (one) h->tr[0] = (TsnHCEdge2){ one->keys[h->nkeys], one, tsn2_hc_attr(one, h->nkeys) };
  }
  h->tr[h->ntr++] = (TsnHCEdge2){ c->keys[h->nkeys], c, tsn2_hc_attr(c, h->nkeys) };
}
// the attributes of the first n keys of `a` (NULL: all 0)
static inline uint8_t *tsn2_attr_copy(const uint8_t *a, uint32_t have, uint32_t n) {
  uint32_t any = 0;
  for (uint32_t i = 0; a && i < have; i++) any |= a[i];
  if (!any) return NULL;
  uint8_t *r = (uint8_t *)calloc(n, 1);
  if (!r) tsn2_oom();
  memcpy(r, a, have);
  return r;
}
// the transition *e of h adds more than one key: make the class with the first n keys of the one it leads to, between them
TSN2_FN TsnHC2 *tsn2_hc_split(TsnHC2 *h, TsnHC2 **e, uint32_t n) {
  TsnHC2 *c = *e, *m = tsn2_hc_new();
  m->nkeys = n; m->cap = c->cap; m->kind = c->kind; m->proto = c->proto; m->parent = h; m->oflags = c->oflags; m->ekind = c->ekind;
  m->keys = c->keys;   // (entries are never rewritten; m is not at the array's end, so a key added to it copies them)
  m->attr = tsn2_attr_copy(c->attr, n, n);
  m->ntr = 1; m->tr1 = c;
  c->parent = m;
  *e = m;
  return m;
}
// a new class: h's keys and then n more with attributes `attrs` (NULL: 0)
TSN2_VAR size_t tsn2_hc_nfan;   // TSN2_GC_STATS: classes made from a class with 64 transitions or more (dictionary-like use)
TSN2_FN void tsn2_dict_bug(const char *where);
TSN2_FN TsnHC2 *tsn2_hc_extend(TsnHC2 *h, uint32_t n, TsnStr2 *const *keys, const uint8_t *attrs) {
  if (h->oflags & TSN2_HC_DICT) tsn2_dict_bug("tsn2_hc_extend");
  if (h->ntr >= 64) tsn2_hc_nfan++;
  TsnHC2 *c = tsn2_hc_new();
  c->nkeys = h->nkeys + n; c->cap = h->cap; c->kind = h->kind; c->proto = h->proto; c->parent = h; c->oflags = h->oflags; c->ekind = h->ekind;
  tsn2_hc_keys_append(c, h, n, keys);   // shared along the chain (tsn2_hckeys.h)
  uint32_t any = 0;
  for (uint32_t i = 0; attrs && i < n; i++) any |= attrs[i];
  if (h->attr || any) {
    c->attr = (uint8_t *)calloc(c->nkeys, 1);
    if (!c->attr) tsn2_oom();
    if (h->attr) memcpy(c->attr, h->attr, h->nkeys);
    if (attrs) memcpy(c->attr + h->nkeys, attrs, n);
  }
  tsn2_hc_edge_add(h, c);
  return c;
}
// The class h goes to by adding key k with attributes a, when there is one. An object used as a dictionary makes one class with
// a transition for every key it ever got first: a long list is searched through a cache.
typedef struct { const TsnHC2 *h; const TsnStr2 *k; TsnHC2 *c; uint8_t a; } TsnHCTr2;
TSN2_VAR TsnHCTr2 *tsn2_hct;
TSN2_FN TsnHC2 *tsn2_hc_next(TsnHC2 *h, TsnStr2 *k, uint8_t a) {
  TsnHCTr2 *e = NULL;
  if (h->ntr > 8) {
    if (__builtin_expect(!tsn2_hct, 0)) { tsn2_hct = (TsnHCTr2 *)calloc(4096, sizeof *tsn2_hct); if (!tsn2_hct) tsn2_oom(); }
    e = &tsn2_hct[(((uintptr_t)h >> 4) * 31 ^ ((uintptr_t)k >> 4)) & 4095];
    if (e->h == h && e->k == k && e->a == a && e->c) return e->c;   // (a transition of one key: it never changes)
  }
  TsnHC2 **t = tsn2_hc_edge(h, k, a);
  if (!t) return NULL;
  TsnHC2 *c = (*t)->nkeys == h->nkeys + 1 ? *t : tsn2_hc_split(h, t, h->nkeys + 1);
  if (e) { e->h = h; e->k = k; e->a = a; e->c = c; }
  return c;
}
TSN2_FN TsnHC2 *tsn2_hc_add_a(TsnHC2 *h, TsnStr2 *k, uint8_t a) {
  TsnHC2 *t = tsn2_hc_next(h, k, a);
  return t ? t : tsn2_hc_extend(h, 1, &k, &a);
}
TSN2_FN TsnHC2 *tsn2_hc_add(TsnHC2 *h, TsnStr2 *k) { return tsn2_hc_add_a(h, k, 0); }
// h with n more keys (all different, none of them h's) with attributes `attrs` (NULL: 0)
TSN2_FN TsnHC2 *tsn2_hc_add_n(TsnHC2 *h, uint32_t n, TsnStr2 *const *keys, const uint8_t *attrs) {
  for (uint32_t i = 0; i < n;) {
    TsnHC2 **e = tsn2_hc_edge(h, keys[i], attrs ? attrs[i] : 0);
    if (!e) return tsn2_hc_extend(h, n - i, keys + i, attrs ? attrs + i : NULL);
    TsnHC2 *c = *e;
    uint32_t m = c->nkeys - h->nkeys, j = 1;
    while (j < m && i + j < n && c->keys[h->nkeys + j] == keys[i + j] && tsn2_hc_attr(c, h->nkeys + j) == (attrs ? attrs[i + j] : 0)) j++;
    h = j == m ? c : tsn2_hc_split(h, e, h->nkeys + j);
    i += j;
  }
  return h;
}
static inline int tsn2_hc_find(const TsnHC2 *h, const TsnStr2 *k);
// the class of an object literal: h (no keys) with these keys, a key that comes again left out
TSN2_FN TsnHC2 *tsn2_hc_lit(TsnHC2 *h, int n, TsnStr2 *const *keys) {
  bool twice = false;
  for (int i = 1; i < n && n <= 64 && !twice; i++) for (int j = 0; j < i; j++) if (keys[i] == keys[j]) { twice = true; break; }
  if (n <= 64 && !twice) return tsn2_hc_add_n(h, (uint32_t)n, keys, NULL);
  for (int i = 0; i < n; i++) if (tsn2_hc_find(h, keys[i]) < 0) h = tsn2_hc_add(h, keys[i]);
  return h;
}
#endif
