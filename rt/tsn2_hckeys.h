// Hidden-class key arrays shared along transition chains (V8's descriptor-array sharing). A class's keys are
// keys[0 .. nkeys); the array behind them has a header { used, cap }: the first transition from a class whose keys end
// at `used` appends its key in place and shares the array, so a chain h0 -> h1 -> ... -> hn holds one array of n keys
// instead of n copies (0+1+...+n). Another transition from the same class (a sibling) copies the prefix into an array
// of its own. Entries are never rewritten: keys[i] for i < used is fixed, so every class sharing the array keeps its
// view (flag variants tsn2_integ.h share the pointer and nkeys too). Arrays are malloc'd and never freed, like classes.
#ifndef TSN2_HCKEYS_H
#define TSN2_HCKEYS_H
#include <stddef.h>
// idx: a hash index of k[0 .. iused) (position + 1; 0: empty), made by the first lookup in a long array (tsn2_keyarr_find).
typedef struct TsnKeyArr2 { uint32_t used, cap; uint32_t *idx; uint32_t iused, icap; TsnStr2 *k[]; } TsnKeyArr2;
static inline TsnKeyArr2 *tsn2_keyarr(TsnStr2 **keys) { return (TsnKeyArr2 *)(void *)((char *)keys - offsetof(TsnKeyArr2, k)); }
// c's keys: h's keys + n more (c = the class h transitions to by adding them)
TSN2_FN void tsn2_hc_keys_append(TsnHC2 *c, const TsnHC2 *h, uint32_t more, TsnStr2 *const *keys) {
  if (h->nkeys) {
    TsnKeyArr2 *a = tsn2_keyarr(h->keys);
    if (a->used == h->nkeys && a->used + more <= a->cap) { memcpy(a->k + a->used, keys, sizeof *keys * more); a->used += more; c->keys = h->keys; return; }
  }
  // (room for more where keys come one by one)
  uint32_t n = h->nkeys + more, cap = more > 1 ? n : n < 4 ? 4 : n + n / 2;
  TsnKeyArr2 *a = (TsnKeyArr2 *)malloc(sizeof(TsnKeyArr2) + sizeof(TsnStr2 *) * cap);
  if (!a) tsn2_oom();
  if (h->nkeys) memcpy(a->k, h->keys, sizeof(TsnStr2 *) * h->nkeys);
  memcpy(a->k + h->nkeys, keys, sizeof *keys * more); a->used = n; a->cap = cap; a->idx = NULL; a->iused = a->icap = 0;
  c->keys = a->k;
}
static inline uint32_t tsn2_keyarr_hash(const TsnStr2 *k) { return (uint32_t)(((uint64_t)(uintptr_t)k * 0x9E3779B97F4A7C15ull) >> 32); }
// the position of k in the array of a class with keys (-1: not there; it may lie past the class's own keys)
TSN2_FN int tsn2_keyarr_find(TsnStr2 **keys, const TsnStr2 *k) {
  TsnKeyArr2 *a = tsn2_keyarr(keys);
  if (a->iused < a->used) {
    if (a->used * 2 > a->icap) {
      uint32_t n = a->icap ? a->icap : 64;
      while (a->used * 2 > n) n *= 2;
      free(a->idx); a->idx = (uint32_t *)calloc(n, sizeof *a->idx); a->icap = n; a->iused = 0;
      if (!a->idx) tsn2_oom();
    }
    for (; a->iused < a->used; a->iused++) {
      uint32_t j = tsn2_keyarr_hash(a->k[a->iused]) & (a->icap - 1);
      while (a->idx[j]) j = (j + 1) & (a->icap - 1);
      a->idx[j] = a->iused + 1;
    }
  }
  for (uint32_t j = tsn2_keyarr_hash(k) & (a->icap - 1); a->idx[j]; j = (j + 1) & (a->icap - 1)) if (a->k[a->idx[j] - 1] == k) return (int)a->idx[j] - 1;
  return -1;
}
#endif
