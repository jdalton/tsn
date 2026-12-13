// The position of a key in a hidden class with many keys, through one cache for the whole program (included by tsn2_obj.h).
// An entry never goes stale: a class's keys are fixed when it is made, and neither the class nor its keys are ever freed.
// (A key that is in no class may be collected and its address used again by a string made later; that one is not in a class
// made before it either, so "absent" stays right.) The table is malloc'd: the collector scans static data on every collection.
#ifndef TSN2_HCFIND_H
#define TSN2_HCFIND_H
typedef struct { const TsnHC2 *h; const TsnStr2 *k; int32_t i; } TsnHCFind2;
TSN2_VAR TsnHCFind2 *tsn2_hcf;
static inline TsnHCFind2 *tsn2_hcf_at(TsnHCFind2 *t, const TsnHC2 *h, const TsnStr2 *k) { return &t[(((uintptr_t)h >> 4) * 31 ^ ((uintptr_t)k >> 4)) & 4095]; }
// the search, and the entry it fills (out of line)
TSN2_FN __attribute__((noinline)) int tsn2_hc_find_fill(const TsnHC2 *h, const TsnStr2 *k) {
  if (h->oflags & TSN2_HC_DICT) return tsn2_dict_find(h, k);   // its own index; never in the cache (its keys change)
  if (__builtin_expect(!tsn2_hcf, 0)) { tsn2_hcf = (TsnHCFind2 *)calloc(4096, sizeof *tsn2_hcf); if (!tsn2_hcf) tsn2_oom(); }
  TsnHCFind2 *e = tsn2_hcf_at(tsn2_hcf, h, k);
  int r = -1;
  if (h->nkeys > 16) { r = tsn2_keyarr_find(h->keys, k); if (r >= (int)h->nkeys) r = -1; }
  else for (uint32_t i = 0; i < h->nkeys; i++) if (h->keys[i] == k) { r = (int)i; break; }
  e->h = h; e->k = k; e->i = r;
  return r;
}
// the cache's hit inline (every slow path of a property access starts here)
static inline __attribute__((always_inline)) int tsn2_hc_find_big(const TsnHC2 *h, const TsnStr2 *k) {
  TSN2_ACCN(8);
  TsnHCFind2 *t = tsn2_hcf;
  if (__builtin_expect(t != NULL, 1)) { const TsnHCFind2 *e = tsn2_hcf_at(t, h, k); if (e->h == h && e->k == k) return e->i; }
  return tsn2_hc_find_fill(h, k);
}
#endif
