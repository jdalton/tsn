// tsn2_gchist.h — TSN2_GC_STATS=2: what the program allocates, by layout (for measurement only). Included by tsn2_gc_impl.h.
// The young ranges are formatted blocks, dead ones included, so each collection (after marking, before the sweep) walks them
// and counts every block and the surviving ones; the allocation fast path is not touched. Printed at exit, largest first.
#ifndef TSN2_GCHIST_H
#define TSN2_GCHIST_H
typedef struct TsnGcHist2 { uint64_t n, b, sn, sb; } TsnGcHist2;
TSN2_VAR TsnGcHist2 *tsn2_gchist;   // [kind][sub]: objects by hc->kind, strings by representation, the rest by words (127: more)
TSN2_FN void tsn2_gchist_range(char *h, char *b, bool marked) {
  while (h < b) {
    TsnGcHdr2 *hd = (TsnGcHdr2 *)(void *)h;
    size_t sz = ((size_t)hd->words + 1) * 8;
    if (hd->kind != TSN2_GK_FREE && hd->kind < 8) {
      bool fwd = marked && (hd->mark & TSN2_M_FWD);
      void *pl = fwd ? *(void **)(void *)(h + 8) : (void *)(h + 8);
      uint32_t sub = hd->kind == TSN2_GK_OBJ ? ((TsnObj2 *)pl)->hc->kind : hd->kind == TSN2_GK_STR ? ((TsnStr2 *)pl)->kind : hd->words;
      TsnGcHist2 *x = &tsn2_gchist[hd->kind * 128 + (sub < 127 ? sub : 127)];
      x->n++; x->b += sz;
      if (marked && (fwd || (hd->mark & TSN2_M_EPOCH) == tsn2_gc.cur)) { x->sn++; x->sb += sz; }
    }
    h += sz;
  }
}
TSN2_FN __attribute__((noinline, cold)) void tsn2_gchist_walk(bool marked) {
  if (!tsn2_gchist) tsn2_gchist = (TsnGcHist2 *)calloc(8 * 128, sizeof(TsnGcHist2));
  if (!tsn2_gchist) return;
  for (size_t r = 0; r < tsn2_gc.nyoung; r++) tsn2_gchist_range(tsn2_gc.young[r].a, tsn2_gc.young[r].b, marked);
  for (size_t r = 0; r < tsn2_gc.nnruns; r++) tsn2_gchist_range(tsn2_gc.nruns[r].a, tsn2_gc.nruns[r].b, marked);
}
TSN2_FN const char *tsn2_census_kname(uint32_t k);   // tsn2_census.h
#ifdef TSN2_GC_PHASES
// the old blocks under dirty cards (the minor collections' card scan), by the same layout keys: cards met, blocks traced
TSN2_VAR TsnGcHist2 *tsn2_cardhist;
TSN2_FN __attribute__((noinline, cold)) void tsn2_cardhist_note(const char *h, bool first) {
  if (!tsn2_cardhist) tsn2_cardhist = (TsnGcHist2 *)calloc(8 * 128, sizeof(TsnGcHist2));
  if (!tsn2_cardhist) return;
  TsnGcHdr2 *hd = (TsnGcHdr2 *)(void *)h;
  uint32_t sub = hd->kind == TSN2_GK_OBJ ? ((TsnObj2 *)(void *)(h + 8))->hc->kind : hd->kind == TSN2_GK_STR ? ((TsnStr2 *)(void *)(h + 8))->kind : hd->words;
  TsnGcHist2 *x = &tsn2_cardhist[(hd->kind & 7) * 128 + (sub < 127 ? sub : 127)];
  x->n++;
  if (first) { x->sn++; x->sb += ((size_t)hd->words + 1) * 8; }
}
#endif
TSN2_FN __attribute__((noinline, cold)) void tsn2_gchist_report(void) {
  static const char *const kn[8] = { "free", "object", "string", "values", "raw", "cons", "refs", "?" };
  tsn2_hole_retire();
  tsn2_gchist_walk(false);   // (allocated since the last collection: not collected, counted as dead)
#ifdef TSN2_GC_PHASES
  if (tsn2_cardhist) {
    uint64_t tc = 0;
    for (int i = 0; i < 8 * 128; i++) tc += tsn2_cardhist[i].n;
    for (;;) {
      int m = -1;
      for (int i = 0; i < 8 * 128; i++) if (tsn2_cardhist[i].n && (m < 0 || tsn2_cardhist[i].n > tsn2_cardhist[m].n)) m = i;
      if (m < 0 || tsn2_cardhist[m].n * 100 < tc) break;
      TsnGcHist2 x = tsn2_cardhist[m]; tsn2_cardhist[m].n = 0;
      const char *nm = m >> 7 == TSN2_GK_OBJ ? tsn2_census_kname(m & 127) : NULL;
      fprintf(stderr, "gc: dirty %-7s %3d %-24s %9llu card visits (%4.1f%%), %9llu blocks traced, %8.1f MiB\n", kn[m >> 7], m & 127, nm ? nm : "",
              (unsigned long long)x.n, 100.0 * x.n / tc, (unsigned long long)x.sn, x.sb / 1048576.0);
    }
  }
#endif
  if (!tsn2_gchist) return;
  uint64_t tb = 0;
  for (int i = 0; i < 8 * 128; i++) tb += tsn2_gchist[i].b;
  for (;;) {
    int m = -1;
    for (int i = 0; i < 8 * 128; i++) if (tsn2_gchist[i].n && (m < 0 || tsn2_gchist[i].b > tsn2_gchist[m].b)) m = i;
    if (m < 0 || tsn2_gchist[m].b * 200 < tb) break;
    TsnGcHist2 x = tsn2_gchist[m]; tsn2_gchist[m].n = 0;
    const char *nm = m >> 7 == TSN2_GK_OBJ ? tsn2_census_kname(m & 127) : NULL;
    fprintf(stderr, "gc: hist %-7s %3d %-24s %9llu blocks %8.1f MiB (%4.1f%%) avg %6.1f B, survived %5.1f%%\n", kn[m >> 7], m & 127, nm ? nm : m >> 7 == TSN2_GK_OBJ ? "?" : m >> 7 == TSN2_GK_STR ? ((m & 127) == TSN2_SROPE ? "rope" : "flat") : "words",
            (unsigned long long)x.n, x.b / 1048576.0, 100.0 * x.b / tb, (double)x.b / x.n, 100.0 * x.sb / x.b);
  }
}
#endif
