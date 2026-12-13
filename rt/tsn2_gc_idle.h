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
#define TSN2_IDLE_MAJOR (512u << 20) // cap idle major collection size so huge batch heaps don't stall, while long-lived daemons still reclaim
TSN2_VAR uint64_t tsn2_idle_at;      // the bytes allocated until the last time
static inline uint64_t tsn2_gc_total(void) { return tsn2_gc.alloc_bytes + tsn2_gc.young_bytes + (uint64_t)(tsn2_gc.top - tsn2_gc.hole_start); }
TSN2_FN bool tsn2_gc_idle_due(void) {
  if (!tsn2_gc.inited || tsn2_gc.inhibit || tsn2_gc_total() - tsn2_idle_at < TSN2_IDLE_MIN) return false;
  const char *e = getenv("TSN2_GC_IDLE");
  return !(e && e[0] == '0');
}
// A major collection only when the old space has grown by a quarter of the live data (and 1 MiB) since the last one,
// or when the heap span (hi - lo) has fragmented past idle_span: else a minor one.
TSN2_FN bool tsn2_gc_idle_major(void) {
  size_t old = tsn2_gc.used - tsn2_gc.young_bytes;   // (the current hole is not in used yet)
  size_t span = (size_t)(tsn2_gc.hi - tsn2_gc.lo);
  return tsn2_gc.used < TSN2_IDLE_MAJOR && (old > tsn2_gc.live_major + tsn2_gc.live_major / 4 + TSN2_IDLE_MIN || (tsn2_gc_idle_span && span > tsn2_gc_idle_span));
}
TSN2_FN void tsn2_gc_idle(void) {
  tsn2_gc_collect(tsn2_gc_idle_major());
  tsn2_idle_at = tsn2_gc_total();
  if (tsn2_gc.verify) return;   // (freed memory keeps its poison)
  tsn2_gc_thp(false);   // (before the releases: tsn2_gc_impl.h, transparent huge pages)
  for (unsigned l = 8; l < TSN2_NBIN; l++) for (char *b = (char *)tsn2_gc.big[l]; b; b = *(char **)(void *)(b + 8))
    tsn2_gc_release_min(b + 16, b + ((size_t)((TsnGcHdr2 *)(void *)b)->words + 1) * 8, 4096);
  if (tsn2_gc.fresh > tsn2_gc.hi) tsn2_gc_release_min(tsn2_gc.hi, tsn2_gc.fresh, 4096);
  if (!getenv("TSN2_GC_NURSERY")) tsn2_gc.young_budget = 1u << 20;
#if defined(__GLIBC__)
  malloc_trim(0);
#endif
}
#endif
