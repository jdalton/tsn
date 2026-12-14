// tsn2_misc.h — small globals: performance (now / timeOrigin) and WeakRef. Included by tsn2_lib.h.
#ifndef TSN2_MISC_H
#define TSN2_MISC_H

// ---- performance: milliseconds since the program started on the monotonic clock (fractional, like Node) ----
TSN2_VAR struct timespec tsn2_mono0; TSN2_VAR struct timespec tsn2_real0;
TSN2_NATIVE(tsn2_perf_now) {
  TSN2_UNUSED; struct timespec ts; tsn2_clock_mono(&ts);
  return tsn2_num((double)(ts.tv_sec - tsn2_mono0.tv_sec) * 1000.0 + (double)(ts.tv_nsec - tsn2_mono0.tv_nsec) / 1e6);
}

// ---- WeakRef: deref() gives the target back; the collector clears `target` (to undefined) once it is only weakly reachable ----
#define TSN2_K_WEAKREF 13
typedef struct TsnWeakRef2 { TsnHC2 *hc; TsnV s0; TsnV target; } TsnWeakRef2;
TSN2_VAR TsnObj2 *tsn2_weakref_proto;
TSN2_NATIVE(tsn2_weakref_call) { TSN2_UNUSED; tsn2_throw_type_r("%s", "Constructor WeakRef requires 'new'"); return TSN2_UNDEF; }
TSN2_FN TsnV tsn2_weakref_ctor(struct TsnFn2 *self_, int argc, const TsnV *argv, TsnV nt) {
  (void)self_; TsnV t = TSN2_ARG(0);
  if (!tsn2_isobj(t)) { tsn2_throw_type_r("%s", "WeakRef: invalid target"); return TSN2_UNDEF; }
  TsnWeakRef2 *w = (TsnWeakRef2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof *w);
  w->hc = tsn2_hc_proot(1, TSN2_K_WEAKREF, tsn2_proto_from_ctor(nt, tsn2_weakref_proto));
  w->s0 = TSN2_UNDEF; w->target = t; tsn2_wb(&w->target);   // the prototype lookup above may have collected
  return tsn2_ov((TsnObj2 *)w);
}
TSN2_NATIVE(tsn2_weakrefp_deref) {
  TSN2_UNUSED;
  if (!tsn2_isobj(t) || tsn2_o(t)->hc->kind != TSN2_K_WEAKREF) { tsn2_throw_type_r("%s", "Method WeakRef.prototype.deref called on incompatible receiver #<Object>"); return TSN2_UNDEF; }
  return ((TsnWeakRef2 *)tsn2_o(t))->target;
}

// performance.markResourceTiming (undici's fetch): the entry goes on the timeline, which no program can read yet (observers,
// getEntries are not there), so nothing is kept
TSN2_NATIVE(tsn2_perf_mark_resource) { TSN2_UNUSED; return TSN2_UNDEF; }
TSN2_FN TSN2_RCOLD void tsn2_misc_init(void) {
  tsn2_clock_mono(&tsn2_mono0); clock_gettime(CLOCK_REALTIME, &tsn2_real0);
  // A distinct prototype for the methods installed by lib/node/internal/performance.ts.
  TsnObj2 *perf = tsn2_obj_alloc(tsn2_hc_proot(4, TSN2_K_PLAIN, tsn2_new_plain(1)));
  tsn2_defn(perf, "now", tsn2_perf_now);
  tsn2_defn(perf, "markResourceTiming", tsn2_perf_mark_resource);
  tsn2_defv(perf, "timeOrigin", tsn2_num((double)tsn2_real0.tv_sec * 1000.0 + (double)tsn2_real0.tv_nsec / 1e6), 0);
  tsn2_defv(tsn2_global, "performance", tsn2_ov(perf), TSN2_A_NOENUM);
  tsn2_weakref_proto = tsn2_new_plain(4);
  tsn2_defn(tsn2_weakref_proto, "deref", tsn2_weakrefp_deref);
  TsnV wc = tsn2_native_ctor("WeakRef", tsn2_weakref_call, tsn2_weakref_ctor);
  tsn2_defv(tsn2_o(wc), "prototype", tsn2_ov(tsn2_weakref_proto), TSN2_A_NOENUM | TSN2_A_RO | TSN2_A_NOCONF);
  tsn2_defv(tsn2_weakref_proto, "constructor", wc, TSN2_A_NOENUM);
  tsn2_defv(tsn2_global, "WeakRef", wc, TSN2_A_NOENUM);
}
// GC: the target is weak (cleared to undefined when nothing else keeps it; updated if forwarded)
TSN2_FN void tsn2_weakref_clear(void *p) {
  TsnWeakRef2 *w = (TsnWeakRef2 *)p;
  if (!tsn2_gc_is_live(w->target)) w->target = TSN2_UNDEF;
  else tsn2_gc_update_v(&w->target);
}
TSN2_FN void tsn2_weakref_trace(void *p) {
  TsnWeakRef2 *w = (TsnWeakRef2 *)p;
  tsn2_visit_inline((TsnObj2 *)w, 1);
  if (tsn2_gc.phase == 3) tsn2_visit_v(&w->target);
  else tsn2_gc_weak(w, NULL, tsn2_weakref_clear);
}
TSN2_GC_KIND(TSN2_K_WEAKREF, tsn2_weakref_trace)
#endif
