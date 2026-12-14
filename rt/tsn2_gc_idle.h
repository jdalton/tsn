// tsn2_gc_idle.h — memory given back while the program waits (REPORT-v2pi §31; included by tsn2_gc_impl.h). When the event
// loop has waited TSN2_IDLE_MS without an event (tsn2_loop.h) and the program allocated since the last time: a collection, the pages
// of free blocks and of malloc's free memory back to the system, and the nursery starts small again. TSN2_GC_IDLE=0 turns it off.
#ifndef TSN2_GC_IDLE_H
#define TSN2_GC_IDLE_H
#if defined(__GLIBC__)
#include <malloc.h>
#endif
#define TSN2_IDLE_MS 250
#define TSN2_IDLE_MIN (1u << 20)     // not worth it for less allocation than this since the last time
TSN2_VAR uint64_t tsn2_idle_at;      // the bytes allocated until the last time
static inline uint64_t tsn2_gc_total(void) {
  size_t open = tsn2_gc.hole_start && tsn2_gc.top > tsn2_gc.hole_start ? (size_t)(tsn2_gc.top - tsn2_gc.hole_start) : 0;
  return tsn2_gc.alloc_bytes + tsn2_gc.young_bytes + tsn2_gc.nursery_bytes + open;
}
TSN2_FN bool tsn2_gc_idle_due(void) {
  if (!tsn2_gc.inited || tsn2_gc.inhibit || tsn2_gc_total() - tsn2_idle_at < TSN2_IDLE_MIN) return false;
  const char *e = getenv("TSN2_GC_IDLE");
  return !(e && e[0] == '0');
}
// A major collection only when the old space has grown by a quarter of the live data (and 1 MiB) since the last one,
// or when the heap span (hi - lo) has fragmented past idle_span, or pinned nursery pages grew past idle_pin_pages: else a minor one.
TSN2_FN bool tsn2_gc_idle_major(void) {
  size_t old = tsn2_gc.used > tsn2_gc.young_bytes ? tsn2_gc.used - tsn2_gc.young_bytes : 0;
  size_t span = (size_t)(tsn2_gc.hi - tsn2_gc.lo);
  return old > tsn2_gc.live_major + tsn2_gc.live_major / 4 + TSN2_IDLE_MIN
      || (tsn2_gc_idle_span && span > tsn2_gc_idle_span)
      || (tsn2_gc.nreserve && tsn2_gc.npinned_pages > tsn2_gc_idle_pin_pages);
}
TSN2_FN void tsn2_gc_idle(void) {
  tsn2_gc_collect(tsn2_gc_idle_major());
  tsn2_hole_retire();   // tsn2_sl_detach() at end of collect may have opened a nursery run whose pages still have npage == 0
  tsn2_idle_at = tsn2_gc_total();
  if (tsn2_gc.verify) return;   // (freed memory keeps its poison)
  tsn2_gc_thp(false);   // (before the releases: tsn2_gc_impl.h, transparent huge pages)
  for (unsigned l = 8; l < TSN2_NBIN; l++) for (char *b = (char *)tsn2_gc.big[l]; b; b = *(char **)(void *)(b + 8))
    tsn2_gc_release_min(b + 16, b + ((size_t)((TsnGcHdr2 *)(void *)b)->words + 1) * 8, 4096);
  if (tsn2_gc.promo_top && tsn2_gc.promo_end > tsn2_gc.promo_top)
    tsn2_gc_release_min(tsn2_gc.promo_top + 16, tsn2_gc.promo_end, 4096);
  if (tsn2_gc.fresh > tsn2_gc.hi) tsn2_gc_release_min(tsn2_gc.hi, tsn2_gc.fresh, 4096);
  if (tsn2_gc.nlo && tsn2_gc.nfresh > tsn2_gc.nlo) {
    size_t np = ((size_t)(tsn2_gc.nfresh - tsn2_gc.nlo) + TSN2_NPAGE_BYTES - 1) >> TSN2_NPAGE_SHIFT;
    if (np > tsn2_gc.nnpages) np = tsn2_gc.nnpages;
    for (size_t i = 0; i < np;) {
      if (tsn2_gc.npage[i] != 0) { i++; continue; }
      size_t j = i + 1;
      while (j < np && tsn2_gc.npage[j] == 0) j++;
      tsn2_gc_release_min(tsn2_gc.nlo + (i << TSN2_NPAGE_SHIFT), tsn2_gc.nlo + (j << TSN2_NPAGE_SHIFT), 4096);
      i = j;
    }
    tsn2_gc_nur_thp(true);   // re-enable THP on nursery so the next active burst faults 2 MiB pages instead of 4 KiB
  }
  if (!getenv("TSN2_GC_NURSERY")) {
    size_t yb = tsn2_gc.live_major / 8;
    size_t cap = tsn2_nursery_cap() / 4;
    if (yb > cap) yb = cap;
    if (yb < (1u << 20)) yb = 1u << 20;
    tsn2_gc.young_budget = yb;
  }
#if defined(__GLIBC__)
  malloc_trim(0);
#endif
}
#endif
