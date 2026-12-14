// tsn2_iter.h — async iteration pieces (ECMA-262 27.1): GetIterator(v, async) on objects through Symbol.asyncIterator,
// CreateAsyncFromSyncIterator (27.1.4) for `yield*` in async generators, and ToPrimitive's @@toPrimitive. The sync
// protocol and `for await` (w155) are tsn2_iter_lib.h. Included at the end of tsn2_async.h.
#ifndef TSN2_ITER_H
#define TSN2_ITER_H

// GetIterator(v, async) on an object: the iterator object, or TSN2_HOLE when v has no Symbol.asyncIterator method;
// undefined with a pending exception
TSN2_FN TsnV tsn2_iter_obj(TsnV v, TsnStr2 *key) {
  TsnV m = tsn2_getk(v, key); if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_nullish(m)) return TSN2_HOLE;
  if (!tsn2_isfn(m)) { tsn2_bad_cb(m); return TSN2_UNDEF; }
  TsnV it = tsn2_call(m, v, 0, NULL); if (tsn2_pend) return TSN2_UNDEF;
  if (!tsn2_isobj(it)) {
    tsn2_raise(TSN2_E_TYPE, key == tsn2_k_symiter ? "Result of the Symbol.iterator method is not an object" : "Result of the Symbol.asyncIterator method is not an object");
    return TSN2_UNDEF;
  }
  return it;
}
// ---- CreateAsyncFromSyncIterator (27.1.4): an object over a sync iterator record whose methods return promises ----
#define TSN2_K_ASYNCFROMSYNC 0x4c
TSN2_VAR TsnHC2 *tsn2_afs_hc;
TSN2_FN TsnV tsn2_afs_new(TsnV rec) {
  TsnV *p = tsn2_cell(rec);   // a TSN2_GK_VALS block: traced through the hidden slot (tsn2_hidden_trace)
  return tsn2_ov(tsn2_hidden_alloc(tsn2_afs_hc, p));
}
TSN2_GC_KIND(TSN2_K_ASYNCFROMSYNC, tsn2_hidden_trace)
TSN2_FN TsnV tsn2_afs_rec(TsnV t) { return *(TsnV *)tsn2_hidden(tsn2_o(t)); }
// onFulfilled of the value wrapper: env[0] = done
TSN2_FN TsnV tsn2_afs_unwrap(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)t; return tsn2_iter_result(argc ? argv[0] : TSN2_UNDEF, f->env[0] == TSN2_TRUE);
}
// onRejected (closeOnRejection, not done): close the sync iterator, then reject with the same reason; env[0] = record
TSN2_FN TsnV tsn2_afs_close_rej(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)t; TsnV e = argc ? argv[0] : TSN2_UNDEF;
  tsn2_iter_close_quiet(f->env[0]);
  tsn2_rethrow(e); return TSN2_UNDEF;
}
TSN2_FN TsnV tsn2_rejected(void) { TsnV p = tsn2_prom_new(); tsn2_reject(p, tsn2_catch()); return p; }
// AsyncFromSyncIteratorContinuation(result, rec, closeOnRejection)
TSN2_FN TsnV tsn2_afs_continue(TsnV r, TsnV rec, bool close_on_rej) {
  TsnV d = tsn2_getc(r, "done"); if (tsn2_pend) return tsn2_rejected();
  bool done = tsn2_truthy(d);
  TsnV v = tsn2_getc(r, "value"); if (tsn2_pend) return tsn2_rejected();
  TsnV w = tsn2_promise_resolve(v);
  if (tsn2_pend) {
    if (!done && close_on_rej) { TsnV e = tsn2_catch(); tsn2_iter_close_quiet(rec); tsn2_rethrow(e); }
    return tsn2_rejected();
  }
  TsnV env[1] = { tsn2_bool(done) };
  TsnV onf = tsn2_closure_v(tsn2_afs_unwrap, "", 1, env);
  TsnV onr = TSN2_UNDEF;
  if (!done && close_on_rej) { TsnV env2[1] = { rec }; onr = tsn2_closure_v(tsn2_afs_close_rej, "", 1, env2); }
  return tsn2_then(w, onf, onr);
}
TSN2_FN TsnV tsn2_afs_next(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)f; TsnV rec = tsn2_afs_rec(t), it = TSN2_IT(rec)->src;
  if (TSN2_IT(rec)->kind == TSN2_IT_GEN) {
    TsnV r = tsn2_gen_resume(it, 0, argc ? argv[0] : TSN2_UNDEF, "Generator.prototype.next"); if (tsn2_pend) return tsn2_rejected();
    return tsn2_afs_continue(r, rec, true);
  }
  if (TSN2_IT(rec)->kind != TSN2_IT_GENERIC) {   // a built-in iterable's record
    bool more = tsn2_iter_step_c(rec); if (tsn2_pend) return tsn2_rejected();
    return tsn2_afs_continue(tsn2_iter_result(more ? TSN2_IT(rec)->cur : TSN2_UNDEF, !more), rec, true);
  }
  TsnV r = tsn2_call(TSN2_IT(rec)->keys, it, argc ? 1 : 0, argv); if (tsn2_pend) return tsn2_rejected();
  if (!tsn2_isobj(r)) { tsn2_iter_result_fail(r); return tsn2_rejected(); }
  return tsn2_afs_continue(r, rec, true);
}
TSN2_FN TsnV tsn2_afs_return(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)f; TsnV rec = tsn2_afs_rec(t), it = TSN2_IT(rec)->src;
  TsnV m = tsn2_getc(it, "return"); if (tsn2_pend) return tsn2_rejected();
  if (tsn2_nullish(m)) { TsnV p = tsn2_prom_new(); tsn2_resolve(p, tsn2_iter_result(argc ? argv[0] : TSN2_UNDEF, true)); return p; }
  if (!tsn2_isfn(m)) { tsn2_bad_cb(m); return tsn2_rejected(); }
  TsnV r = tsn2_call(m, it, argc ? 1 : 0, argv); if (tsn2_pend) return tsn2_rejected();
  if (!tsn2_isobj(r)) { tsn2_iter_result_fail(r); return tsn2_rejected(); }
  return tsn2_afs_continue(r, rec, false);
}
TSN2_FN TsnV tsn2_afs_throw(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)f; TsnV rec = tsn2_afs_rec(t), it = TSN2_IT(rec)->src;
  TsnV m = tsn2_getc(it, "throw"); if (tsn2_pend) return tsn2_rejected();
  if (tsn2_nullish(m)) {
    tsn2_iter_close(rec);
    if (!tsn2_pend) tsn2_raise(TSN2_E_TYPE, "The iterator does not provide a 'throw' method");
    return tsn2_rejected();
  }
  if (!tsn2_isfn(m)) { tsn2_bad_cb(m); return tsn2_rejected(); }
  TsnV r = tsn2_call(m, it, argc ? 1 : 0, argv); if (tsn2_pend) return tsn2_rejected();
  if (!tsn2_isobj(r)) { tsn2_iter_result_fail(r); return tsn2_rejected(); }
  return tsn2_afs_continue(r, rec, true);
}

// yield* in an async generator over an object other than an async generator: its async iterator, or TSN2_HOLE when it
// is not iterable
TSN2_FN TsnV tsn2_deleg_iter_obj(TsnV v) {
  TsnV it = tsn2_iter_obj(v, tsn2_k_symasynciter); if (tsn2_pend || it != TSN2_HOLE) return it;
  if (!tsn2_isarr(v) && tsn2_coll_iterable(v) == TSN2_UNDEF && !tsn2_iter_usable(v)) return tsn2_pend ? TSN2_UNDEF : TSN2_HOLE;
  TsnV rec = tsn2_get_iterator(v); if (tsn2_pend) return TSN2_UNDEF;
  return tsn2_afs_new(rec);
}

// for await itself: w155's tsn2_get_async_iterator / tsn2_async_iter_* (tsn2_iter_lib.h). Over a sync iterable its
// record is a TSN2_IT_ASYNC one over the CreateAsyncFromSyncIterator object, so every step and the close take the
// spec's promise ticks (a value is awaited through PromiseResolve + then, a rejected value closes the sync iterator).
TSN2_FN TsnV tsn2_afs_async_record(TsnV syncrec) {
  TsnV it = tsn2_afs_new(syncrec);
  TsnV next = tsn2_getk(it, tsn2_k_next); if (tsn2_pend) return TSN2_UNDEF;
  TsnV rec = tsn2_iter_new(it, TSN2_IT_ASYNC);
  TsnV *sl = &TSN2_IT(rec)->keys; *sl = next; tsn2_wb(sl);
  return rec;
}

// ToPrimitive step 2 (7.1.1): input[@@toPrimitive](hint) when the object has one (tsn2_lib.h's hook)
TSN2_VAR TsnV tsn2_symtoprim_v; TSN2_VAR bool tsn2_symtoprim_ok;
TSN2_FN TsnV tsn2_toprim_exotic(TsnV v, int hint, bool *done) {
  if (!tsn2_symtoprim_ok) return TSN2_UNDEF;
  TsnV m = tsn2_getk(v, tsn2_sym(tsn2_symtoprim_v)); if (tsn2_pend) { *done = true; return TSN2_UNDEF; }
  if (tsn2_nullish(m)) return TSN2_UNDEF;
  *done = true;
  if (!tsn2_iscallable(m)) { tsn2_bad_cb(m); return TSN2_UNDEF; }
  TsnV h = tsn2_cs(hint == 0 ? "default" : hint == 1 ? "number" : "string");
  TsnV r = tsn2_call(m, v, 1, &h); if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_isobj(r)) { tsn2_raise(TSN2_E_TYPE, "Cannot convert object to primitive value"); return TSN2_UNDEF; }
  return r;
}

// %AsyncFromSyncIteratorPrototype% (called at the end of tsn2_init_async)
TSN2_FN void tsn2_init_iter(void) {
  TsnV sc = tsn2_getc(tsn2_ov(tsn2_global), "Symbol");
  if (tsn2_isobj(sc)) {
    tsn2_symtoprim_v = tsn2_getc(sc, "toPrimitive"); tsn2_gc_root(&tsn2_symtoprim_v);
    tsn2_symtoprim_ok = tsn2_issym(tsn2_symtoprim_v);
  }
  TsnObj2 *fp = tsn2_obj_alloc(tsn2_hc_root(4));
  tsn2_put(fp, "next", tsn2_native("next", tsn2_afs_next));
  tsn2_put(fp, "return", tsn2_native("return", tsn2_afs_return));
  tsn2_put(fp, "throw", tsn2_native("throw", tsn2_afs_throw));
  tsn2_afs_hc = tsn2_kind_root(TSN2_K_ASYNCFROMSYNC, fp);
}
#endif
