// Entry contracts (tsn2_contract.h, src/predict_contract.rs): the hidden classes an entry check passed, and how often the
// program later changed an object of one of them in a way a running contract body does not see (docs/design-v2-ir.md §11.4:
// counted, TSN_V2_CONTRACT=count prints them): 0 delete, 1 setPrototypeOf, 2 preventExtensions / seal / freeze, 3 defineProperty.
#ifdef TSN2_CTR   // (the generated C of a TSN_V2_CONTRACT program defines it: nothing otherwise)
TSN2_VAR TsnHC2 *tsn2_ctr_ok[512];
TSN2_VAR uint32_t tsn2_ctr_nok;
TSN2_VAR uint64_t tsn2_ctr_ev[4];
static inline uint32_t tsn2_ctr_h(const TsnHC2 *h) { return (uint32_t)((uintptr_t)h >> 4) * 2654435761u >> 23; }
TSN2_FN void tsn2_ctr_mark(TsnHC2 *h) {
  for (uint32_t i = tsn2_ctr_h(h), n = 0; n < 512; i = (i + 1) & 511, n++) {
    if (tsn2_ctr_ok[i] == h) return;
    if (!tsn2_ctr_ok[i]) { tsn2_ctr_ok[i] = h; tsn2_ctr_nok++; return; }
  }
}
TSN2_FN void tsn2_ctr_note(TsnV o, int what) {
  if (!tsn2_ctr_nok || !tsn2_isobj(o)) return;
  TsnHC2 *h = tsn2_o(o)->hc;
  for (uint32_t i = tsn2_ctr_h(h), n = 0; n < 512 && tsn2_ctr_ok[i]; i = (i + 1) & 511, n++)
    if (tsn2_ctr_ok[i] == h) { tsn2_ctr_ev[what]++; return; }
}
#else
#define tsn2_ctr_note(o, what) ((void)0)
#endif
