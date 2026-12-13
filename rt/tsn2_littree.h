// tsn2_littree.h — constant literal trees (src/lir_lit.rs): object / array literals of constants built from a read-only
// table instead of one store per value. nd[0..nn): the literals, inner ones first (the last is the result); v: their values,
// one after the other; a value TSN2_LIT_NODE(j) is the object of node j. hcs: the hidden classes the nodes name; gk: the key
// lists of the TSN2_LIT_GEN nodes, in order.
#ifndef TSN2_LITTREE_H
#define TSN2_LITTREE_H
// k: an index into hcs (an object of that class: n values, the first n slots), or one of TSN2_LIT_*; n: its values
typedef struct TsnLitNode2 { uint16_t k, n; } TsnLitNode2;
#define TSN2_LIT_ARR 0xFFFF
#define TSN2_LIT_F64 0xFFFE   // an array in double storage (tsn2p_new_arr_f64)
#define TSN2_LIT_GEN 0xFFFD   // an object literal made by tsn2_new_obj
// (signalling NaNs: no JS value has these bits, numbers are canonical)
// TSN2_LIT_STR stores an index into `strs` (plain pointer table, zero relocation addend — Mach-O arm64 safe)
#define TSN2_LIT_NODE(j) ((0x7FF5ull << 48) | (j))
#define TSN2_LIT_STR(i) ((0x7FF6ull << 48) | (i))

static inline TsnV tsn2_lit_val(TsnV v, const TsnV *made, TsnStr2 *const *strs) {
  uint64_t top = v >> 48;
  if (top == 0x7FF5) return made[(uint32_t)v];
  if (top == 0x7FF6) return tsn2_sv(strs[(uint32_t)v]);
  return v;
}
TSN2_FN TsnV tsn2_lit_tree(uint32_t nn, const TsnLitNode2 *nd, const TsnV *v, TsnStr2 *const *strs, TsnHC2 *const *hcs, TsnStr2 *const *const *gk) {
  // made: the objects so far; buf: an array's values (what it holds is in made too, or static)
  TsnV sm[32], sb[32];
  uint32_t most = 0;
  for (uint32_t i = 0; i < nn; i++) if (nd[i].k >= TSN2_LIT_GEN && nd[i].n > most) most = nd[i].n;
  TsnV *made = nn <= 32 ? sm : (TsnV *)calloc(nn, sizeof(TsnV));
  TsnV *buf = most <= 32 ? sb : (TsnV *)malloc(sizeof(TsnV) * most);
  if (!made || !buf) tsn2_gc_die("out of memory");
  for (uint32_t i = 0; i < nn && i < 32; i++) made[i] = TSN2_UNDEF;
  TSN2_TMP_ROOTS(made, nn);
  for (uint32_t i = 0; i < nn; i++) {
    uint32_t k = nd[i].k, n = nd[i].n;
    if (k < TSN2_LIT_GEN) {
      TsnObj2 *o = tsn2_alloc_obj(hcs[k], hcs[k]->cap);
      for (uint32_t j = 0; j < n; j++) o->s[j] = tsn2_lit_val(v[j], made, strs);
      made[i] = tsn2_ov(o); TSN2_ORG_MARK(o, TSN2_ORG_LITTREE);
#ifdef TSN2_EK
    } else if (k == TSN2_LIT_F64) {
      made[i] = tsn2p_new_arr_f64(n, (const double *)(const void *)v);
#endif
    } else {
      for (uint32_t j = 0; j < n; j++) buf[j] = tsn2_lit_val(v[j], made, strs);
      if (k == TSN2_LIT_GEN) { TsnHC2 *site = tsn2_lit_hc((int)n, *gk); made[i] = tsn2_new_obj(&site, (int)n, *gk++, buf); TSN2_ORG_MARK(tsn2_o(made[i]), TSN2_ORG_LITTREE); }
      else made[i] = tsn2_new_arr(n, buf);
    }
    v += n;
  }
  TsnV r = made[nn - 1];
  if (made != sm) free(made);
  if (buf != sb) free(buf);
  return r;
}
#endif
