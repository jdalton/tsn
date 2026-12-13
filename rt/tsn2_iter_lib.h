// tsn2_iter_lib.h — the Symbol.iterator protocol for iterator records (ECMA-262 7.4): GetIterator over a user
// iterable, IteratorStep through its `next`, IteratorClose through its `return`. Included by tsn2_lib.h after
// tsn2_sym.h. Arrays, strings, Map and Set keep the fast built-in kinds of tsn2_syn.h.
#ifndef TSN2_ITER_LIB_H
#define TSN2_ITER_LIB_H

// the well-known symbols as GC roots (a symbol's key string may move); the keys are derived at each use
TSN2_VAR TsnV tsn2_symiter_v; TSN2_VAR TsnV tsn2_symasynciter_v;
#define tsn2_k_symiter tsn2_sym(tsn2_symiter_v)
#define tsn2_k_symasynciter tsn2_sym(tsn2_symasynciter_v)
TSN2_VAR TsnStr2 *tsn2_k_next; TSN2_VAR TsnStr2 *tsn2_k_done; TSN2_VAR TsnStr2 *tsn2_k_value; TSN2_VAR TsnStr2 *tsn2_k_return; TSN2_VAR TsnStr2 *tsn2_k_throw;

static TsnV tsn2_catch(void);  // tsn2_exc.h
TSN2_FN TsnV tsn2_iter_close_quiet(TsnV it);
TSN2_FN void tsn2_iter_result_fail(TsnV r) {
  TsnBuf2 b = {0}; tsn2_bputs(&b, "Iterator result "); tsn2_str_utf8out(&b, tsn2_issym(r) ? tsn2_sym_text(tsn2_sym(r)) : tsn2_s(tsn2_tostr(r))); tsn2_bputs(&b, " is not an object"); tsn2_bput(&b, "", 1);
  tsn2_raise(1 /* TSN2_E_TYPE */, b.p); free(b.p);
}

// GetIterator(v, sync) for an object without a built-in kind; raises and returns undefined on failure. The record is
// `at` (in the C frame of the function that uses it: OOp::IterHere) or, NULL, a new heap one
TSN2_FN TsnV tsn2_iter_generic_in(TsnIter2 *at, TsnV v) {
  TsnV m = tsn2_getk(v, tsn2_k_symiter); if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_nullish(m) || !tsn2_isfn(m)) {
    tsn2_raise(1 /* TSN2_E_TYPE */, tsn2_isfn(v) ? "function is not iterable (cannot read property Symbol(Symbol.iterator))"
                                         : "object is not iterable (cannot read property Symbol(Symbol.iterator))");
    return TSN2_UNDEF;
  }
  TsnV it = tsn2_call(m, v, 0, NULL); if (tsn2_pend) return TSN2_UNDEF;
  if (!tsn2_isobj(it)) { tsn2_raise(1 /* TSN2_E_TYPE */, "Result of the Symbol.iterator method is not an object"); return TSN2_UNDEF; }
  TsnV next = tsn2_getk(it, tsn2_k_next); if (tsn2_pend) return TSN2_UNDEF;
  TsnV rec = at ? tsn2_iter_init(at, it, TSN2_IT_GENERIC) : tsn2_iter_new(it, TSN2_IT_GENERIC);
  if (at) at->stk = 1;
  TsnV *sl = &TSN2_IT(rec)->keys; *sl = next; if (!at && tsn2_isheapv(next)) tsn2_wb(sl);
  return rec;
}
TSN2_FN TsnV tsn2_iter_generic(TsnV v) { return tsn2_iter_generic_in(NULL, v); }

// Get(v, @@iterator) is not undefined / null (Array.from: an iterable rather than an array-like)
TSN2_FN bool tsn2_iter_usable(TsnV v) { TsnV m = tsn2_getk(v, tsn2_k_symiter); return !tsn2_pend && !tsn2_nullish(m); }

// Array.from(iterable, mapFn, thisArg) over a user iterable: each value is mapped as it is produced; a throwing mapFn
// closes the iterator (its errors dropped) and propagates
TSN2_FN TsnV tsn2_array_from_iter(TsnV items, TsnV fn, TsnV ta) {
  TsnV it = tsn2_iter_generic(items); if (tsn2_pend) return TSN2_UNDEF;
  TsnV a = tsn2_new_arr(0, NULL);
  for (uint32_t i = 0; tsn2_iter_step_c(it); i++) {
    TsnV v = TSN2_IT(it)->cur;
    if (fn != TSN2_UNDEF) {
      TsnV args[2] = { v, tsn2_num(i) };
      v = tsn2_call(fn, ta, 2, args);
      if (tsn2_pend) { TsnV e = tsn2_catch(); tsn2_iter_close_quiet(it); tsn2_exc_val = e; tsn2_pend = true; return TSN2_UNDEF; }
    }
    tsn2_arr_push1(a, v);
  }
  if (tsn2_pend) return TSN2_UNDEF;
  return a;
}

// new Map(iterable) / new Set(iterable) over a user iterable: an entry that throws closes the iterator
TSN2_FN void tsn2_coll_fill_iter(TsnColl2 *c, bool map, TsnV items) {
  TsnV it = tsn2_iter_generic(items); if (tsn2_pend) return;
  while (tsn2_iter_step_c(it)) {
    TsnV x = TSN2_IT(it)->cur, k = x, v = TSN2_UNDEF;
    if (map && !tsn2_isobj(x)) tsn2_raise_type_v("Iterator value ", x, " is not an entry object", false);
    else if (map) { k = tsn2_get_elem(x, tsn2_num(0)); if (!tsn2_pend) v = tsn2_get_elem(x, tsn2_num(1)); }
    if (tsn2_pend) { TsnV e = tsn2_catch(); tsn2_iter_close_quiet(it); tsn2_exc_val = e; tsn2_pend = true; return; }
    tsn2_coll_add(c, k, v);
  }
}

TSN2_FN bool tsn2_gen_plain(TsnV next, TsnV it);   // a generator object with the built-in `next` (tsn2_async.h)
TSN2_FN bool tsn2_gen_step(TsnV g, TsnV *out);
// IteratorStep: false when done or on a raised exception (the record is then done: no close follows)
TSN2_FN bool tsn2_iter_generic_step(TsnV itv) {
  TsnV next = TSN2_IT(itv)->keys;
  if (!tsn2_isfn(next)) { tsn2_bad_cb(next); return false; }
  if (tsn2_gen_plain(next, TSN2_IT(itv)->src)) {
    TsnV v; if (!tsn2_gen_step(TSN2_IT(itv)->src, &v)) return false;
    tsn2_iter_setcur(itv, v);
    return true;
  }
  TsnV r = tsn2_call(next, TSN2_IT(itv)->src, 0, NULL); if (tsn2_pend) return false;
  if (!tsn2_isobj(r)) { tsn2_iter_result_fail(r); return false; }
  TsnV d = tsn2_getk(r, tsn2_k_done); if (tsn2_pend) return false;
  if (tsn2_truthy(d)) return false;
  TsnV v = tsn2_getk(r, tsn2_k_value); if (tsn2_pend) return false;
  tsn2_iter_setcur(itv, v);
  return true;
}

// IteratorClose on a normal (break / return) completion: `return` is called, its result must be an object
TSN2_FN void tsn2_iter_generic_close(TsnV itv) {
  TsnV it = TSN2_IT(itv)->src;
  TsnV f = tsn2_getk(it, tsn2_k_return); if (tsn2_pend) return;
  if (tsn2_nullish(f)) return;
  if (!tsn2_isfn(f)) { tsn2_bad_cb(f); return; }
  TsnV r = tsn2_call(f, it, 0, NULL); if (tsn2_pend) return;
  if (!tsn2_isobj(r)) tsn2_iter_result_fail(r);
}

// IteratorClose on a throw completion: errors of `return` are dropped (the caller rethrows its own)
TSN2_FN TsnV tsn2_iter_close_quiet(TsnV it) { tsn2_iter_close(it); if (tsn2_pend) tsn2_catch(); return TSN2_UNDEF; }
// ---- `for (const [k, v] of m)` over a Map / Set's entries without the pair (src/lir_iter.rs kv_pairs) ----
// The compiler uses these where the value of a step is only destructured. A step over a built-in Map / Set Iterator of
// entries leaves the key in cur and the value in keys (pad_ != 0) instead of making the [key, value] array; the pair's
// "iterator" is then the record itself and pad_ counts the elements read (1: the next is the key). Any other record steps,
// and its value is destructured, as before (a pair array is iterated by its elements, tsn2_get_iterator's own rule).
static inline bool tsn2_iter_is_pr(TsnV v) { return tsn2_isobj(v) && tsn2_o(v)->hc == &tsn2_iter_hc && TSN2_IT(v)->pad_; }
TSN2_FN bool tsn2_iter_step_pr_c(TsnV itv) {
  TsnIter2 *it = TSN2_IT(itv);
  it->pad_ = 0;
  if (it->kind == TSN2_IT_COLL && !it->done) {
    TsnCollIter2 *ci = (TsnCollIter2 *)tsn2_o(it->src);
    if (ci->kind == 2) {
      int64_t e = tsn2_colliter_at(ci);
      if (e < 0) { it->done = 1; it->cur = TSN2_UNDEF; return false; }
      TsnColl2 *c = ci->c;
      TsnV k = TSN2_CK(c, (uint32_t)e), v = c->st == 1 ? k : TSN2_CV(c, (uint32_t)e);
      it->cur = k; if (!it->stk && tsn2_isheapv(k)) tsn2_wb(&it->cur);
      it->keys = v; if (!it->stk && tsn2_isheapv(v)) tsn2_wb(&it->keys);
      it->pad_ = 1;
      return true;
    }
  }
  return tsn2_iter_step_c(itv);
}
TSN2_FN TsnV tsn2_iter_step_pr(TsnV it) { return tsn2_bool(tsn2_iter_step_pr_c(it)); }
TSN2_FN TsnV tsn2_iter_value_pr(TsnV it) { return TSN2_IT(it)->pad_ ? it : TSN2_IT(it)->cur; }
TSN2_FN TsnV tsn2_get_iterator_pr(TsnV v) { if (tsn2_iter_is_pr(v)) { TSN2_IT(v)->pad_ = 1; return v; } return tsn2_get_iterator(v); }
TSN2_FN TsnV tsn2_get_iterator_pr_at(TsnIter2 *at, TsnV v) { if (tsn2_iter_is_pr(v)) { TSN2_IT(v)->pad_ = 1; return v; } return tsn2_get_iterator_at(at, v); }
TSN2_FN TsnV tsn2_iter_next_pr(TsnV it) {
  if (tsn2_iter_is_pr(it)) { uint8_t n = TSN2_IT(it)->pad_; if (n < 3) TSN2_IT(it)->pad_ = n + 1; return n == 1 ? TSN2_IT(it)->cur : n == 2 ? TSN2_IT(it)->keys : TSN2_UNDEF; }
  return tsn2_iter_next_or_undef(it);
}
TSN2_FN TsnV tsn2_iter_close_pr(TsnV it) { return tsn2_iter_is_pr(it) ? TSN2_UNDEF : tsn2_iter_close(it); }
TSN2_FN TsnV tsn2_iter_close_quiet_pr(TsnV it) { return tsn2_iter_is_pr(it) ? TSN2_UNDEF : tsn2_iter_close_quiet(it); }


// ---- for await (ECMA-262 14.7.5.6 ForIn/OfBodyEvaluation with iteratorKind async): the HIR awaits between the steps
#define TSN2_IT_ASYNC 5        // src = the async iterator object, keys = its next method
#define TSN2_IT_ASYNC_SYNC 6   // CreateAsyncFromSyncIterator: src = the sync iterator record (any kind); values are awaited
TSN2_FN TsnV tsn2_afs_async_record(TsnV syncrec);   // tsn2_iter.h
TSN2_FN TsnV tsn2_get_async_iterator(TsnV v) {
  if (tsn2_isobj(v)) {
    TsnV m = tsn2_getk(v, tsn2_k_symasynciter); if (tsn2_pend) return TSN2_UNDEF;
    if (!tsn2_nullish(m)) {
      if (!tsn2_isfn(m)) { tsn2_bad_cb(m); return TSN2_UNDEF; }
      TsnV it = tsn2_call(m, v, 0, NULL); if (tsn2_pend) return TSN2_UNDEF;
      if (!tsn2_isobj(it)) { tsn2_raise(1 /* TSN2_E_TYPE */, "Result of the Symbol.asyncIterator method is not an object"); return TSN2_UNDEF; }
      TsnV next = tsn2_getk(it, tsn2_k_next); if (tsn2_pend) return TSN2_UNDEF;
      TsnV rec = tsn2_iter_new(it, TSN2_IT_ASYNC);
      TsnV *sl = &TSN2_IT(rec)->keys; *sl = next; tsn2_wb(sl);
      return rec;
    }
  }
  TsnV s = tsn2_get_iterator(v); if (tsn2_pend) return TSN2_UNDEF;
  return tsn2_afs_async_record(s);   // CreateAsyncFromSyncIterator (tsn2_iter.h, w-v2exc): its promise ticks
}
// the value a step awaits
TSN2_FN TsnV tsn2_async_iter_next(TsnV rec) {
  if (TSN2_IT(rec)->done) return TSN2_UNDEF;
  if (TSN2_IT(rec)->kind == TSN2_IT_ASYNC_SYNC) {
    TsnV inner = TSN2_IT(rec)->src;
    if (!tsn2_iter_step_c(inner)) { TSN2_IT(rec)->done = 1; return TSN2_UNDEF; }
    return TSN2_IT(inner)->cur;
  }
  TsnV next = TSN2_IT(rec)->keys;
  if (!tsn2_isfn(next)) { tsn2_bad_cb(next); return TSN2_UNDEF; }
  return tsn2_call(next, TSN2_IT(rec)->src, 0, NULL);
}
// after the await: done (true), or the value kept for IterValue (false)
TSN2_FN TsnV tsn2_async_iter_done(TsnV rec, TsnV r) {
  if (TSN2_IT(rec)->done) return TSN2_TRUE;
  if (TSN2_IT(rec)->kind == TSN2_IT_ASYNC_SYNC) { tsn2_iter_setcur(rec, r); return TSN2_FALSE; }
  if (!tsn2_isobj(r)) { TSN2_IT(rec)->done = 1; tsn2_iter_result_fail(r); return TSN2_TRUE; }
  TsnV d = tsn2_getk(r, tsn2_k_done); if (tsn2_pend) { TSN2_IT(rec)->done = 1; return TSN2_TRUE; }
  if (tsn2_truthy(d)) { TSN2_IT(rec)->done = 1; return TSN2_TRUE; }
  TsnV v = tsn2_getk(r, tsn2_k_value); if (tsn2_pend) { TSN2_IT(rec)->done = 1; return TSN2_TRUE; }
  tsn2_iter_setcur(rec, v);
  return TSN2_FALSE;
}
// AsyncIteratorClose, first half: true when `return` was called; its result (kept as IterValue) is then awaited
TSN2_FN TsnV tsn2_async_close_start(TsnV rec) {
  if (TSN2_IT(rec)->done) return TSN2_FALSE;
  TSN2_IT(rec)->done = 1;
  if (TSN2_IT(rec)->kind == TSN2_IT_ASYNC_SYNC) { tsn2_iter_close(TSN2_IT(rec)->src); return TSN2_FALSE; }
  TsnV it = TSN2_IT(rec)->src;
  TsnV f = tsn2_getk(it, tsn2_k_return); if (tsn2_pend) return TSN2_FALSE;
  if (tsn2_nullish(f)) return TSN2_FALSE;
  if (!tsn2_isfn(f)) { tsn2_bad_cb(f); return TSN2_FALSE; }
  TsnV r = tsn2_call(f, it, 0, NULL); if (tsn2_pend) return TSN2_FALSE;
  tsn2_iter_setcur(rec, r);
  return TSN2_TRUE;
}
TSN2_FN TsnV tsn2_async_close_start_quiet(TsnV rec) {
  TsnV r = tsn2_async_close_start(rec);
  if (tsn2_pend) { tsn2_catch(); return TSN2_FALSE; }
  return r;
}
TSN2_FN TsnV tsn2_async_close_check(TsnV r) {
  if (!tsn2_isobj(r)) tsn2_iter_result_fail(r);
  return TSN2_UNDEF;
}

// %IteratorPrototype%[Symbol.iterator]: returns this
TSN2_FN TsnV tsn2_iter_self(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) { (void)f; (void)argc; (void)argv; return t; }

// %IteratorPrototype%: the prototype of the built-in iterators' prototypes (undici takes it from an array's iterator)
TSN2_VAR TsnObj2 *tsn2_iterator_proto;
TSN2_FN bool tsn2_setproto(TsnV ov, TsnV pv);   // tsn2_integ.h
TSN2_FN void tsn2_iterator_proto_init(TsnObj2 *arriter) {   // called by tsn2_lib2_init
  tsn2_iterator_proto = tsn2_new_plain(2); tsn2_gc_root_obj(&tsn2_iterator_proto); tsn2_mark_builtin(tsn2_iterator_proto);
  tsn2_obj_addkey_ap(tsn2_iterator_proto, tsn2_k_symiter, tsn2_closure(tsn2_iter_self, "[Symbol.iterator]", 0, NULL), TSN2_A_NOENUM);
  tsn2_setproto(tsn2_ov(arriter), tsn2_ov(tsn2_iterator_proto));
  tsn2_setproto(tsn2_ov(tsn2_colliter_proto), tsn2_ov(tsn2_iterator_proto));
  tsn2_setproto(tsn2_ov(tsn2_setiter_proto), tsn2_ov(tsn2_iterator_proto));
  tsn2_setproto(tsn2_ov(tsn2_reiter_proto), tsn2_ov(tsn2_iterator_proto));
}

TSN2_FN TSN2_RCOLD void tsn2_iter_lib_init(void) {
  TsnV sc = tsn2_getc(tsn2_ov(tsn2_global), "Symbol");
  tsn2_symiter_v = tsn2_getc(sc, "iterator"); tsn2_gc_root(&tsn2_symiter_v);
  tsn2_hasinst_sym = tsn2_getc(sc, "hasInstance"); tsn2_gc_root(&tsn2_hasinst_sym); tsn2_hasinst_init(); tsn2_fn_setlen((TsnFn2 *)tsn2_o(tsn2_hasinst_fn), 1);   // instanceof (tsn2_class.h)
  tsn2_symasynciter_v = tsn2_getc(sc, "asyncIterator"); tsn2_gc_root(&tsn2_symasynciter_v);
  tsn2_k_next = tsn2_iname("next"); tsn2_k_done = tsn2_iname("done");
  tsn2_k_value = tsn2_iname("value"); tsn2_k_return = tsn2_iname("return"); tsn2_k_throw = tsn2_iname("throw");
  tsn2_obj_addkey_ap(tsn2_colliter_proto, tsn2_k_symiter, tsn2_closure(tsn2_iter_self, "[Symbol.iterator]", 0, NULL), TSN2_A_NOENUM);
  tsn2_obj_addkey_ap(tsn2_setiter_proto, tsn2_k_symiter, tsn2_closure(tsn2_iter_self, "[Symbol.iterator]", 0, NULL), TSN2_A_NOENUM);
}
// called at the end of tsn2_init_async with the generator, async generator and array-iterator prototypes
TSN2_FN void tsn2_def_tag(TsnObj2 *o, const char *tag);   // tsn2_lib2.h
TSN2_VAR TsnObj2 *tsn2_asynciter_proto; TSN2_VAR TsnObj2 *tsn2_gen_protos[2]; TSN2_VAR TsnObj2 *tsn2_genfn_protos[2];
TSN2_FN void tsn2_iter_protos_init(TsnObj2 *gp, TsnObj2 *ap, TsnObj2 *ip) {
  TsnV self = tsn2_closure(tsn2_iter_self, "[Symbol.iterator]", 0, NULL);
  tsn2_obj_addkey_ap(gp, tsn2_k_symiter, self, TSN2_A_NOENUM);
  tsn2_obj_addkey_ap(ip, tsn2_k_symiter, self, TSN2_A_NOENUM);
  tsn2_setproto(tsn2_ov(gp), tsn2_ov(tsn2_iterator_proto)); tsn2_setproto(tsn2_ov(ip), tsn2_ov(tsn2_iterator_proto));
  // %AsyncIteratorPrototype%: the prototype of the async generators' prototype, it holds [Symbol.asyncIterator]
  TsnObj2 *aip = tsn2_new_plain(2); tsn2_asynciter_proto = aip; tsn2_gc_root_obj(&tsn2_asynciter_proto);
  tsn2_obj_addkey_ap(aip, tsn2_k_symasynciter, tsn2_closure(tsn2_iter_self, "[Symbol.asyncIterator]", 0, NULL), TSN2_A_NOENUM);
  tsn2_setproto(tsn2_ov(ap), tsn2_ov(tsn2_asynciter_proto));
  tsn2_gen_protos[0] = gp; tsn2_gen_protos[1] = ap; tsn2_gc_root_obj(&tsn2_gen_protos[0]); tsn2_gc_root_obj(&tsn2_gen_protos[1]);
  // @@toStringTag (tsn2_init_async runs after tsn2_lib2_init, which tags the others)
  tsn2_def_tag(gp, "Generator"); tsn2_def_tag(ap, "AsyncGenerator");
  for (int k = 0; k < 3; k++) tsn2_fnkind_hc(k == 0 ? TSN2_FN_GEN : k == 1 ? TSN2_FN_GEN | TSN2_FN_AGEN : TSN2_FN_ASYNC);   // made before the built-ins are sealed
}
// %GeneratorFunction.prototype% / %AsyncGeneratorFunction.prototype% / %AsyncFunction.prototype% (k 0 / 1 / 2; made at start-up,
// tsn2_iter_protos_init), each with its constructor (%GeneratorFunction% ...: code from strings, refused like Function)
// and @@toStringTag; the generator ones hold `prototype` (the generators' prototype, whose `constructor` they are)
TSN2_VAR TsnObj2 *tsn2_asyncfn_proto; TSN2_VAR TsnHC2 *tsn2_fnkind_hcs[3];
TSN2_NATIVE(tsn2_function_call);   // tsn2_lib.h
TSN2_FN TsnV tsn2_function_ctor(struct TsnFn2 *self, int argc, const TsnV *argv, TsnV nt);
TSN2_FN TsnV tsn2_fnkind_proto(int k);
TSN2_FN TsnV tsn2_genfn_proto(bool async) { return tsn2_fnkind_proto(async ? 1 : 0); }
TSN2_FN TsnV tsn2_fnkind_proto(int k) {
  TsnObj2 **slot = k == 2 ? &tsn2_asyncfn_proto : &tsn2_genfn_protos[k];
  if (!*slot) {
    static const char *names[3] = { "GeneratorFunction", "AsyncGeneratorFunction", "AsyncFunction" };
    *slot = tsn2_obj_alloc(tsn2_hc_newroot(4, TSN2_K_PLAIN, tsn2_function_proto)); tsn2_gc_root_obj(slot);
    TsnV c = tsn2_native_ctor(names[k], tsn2_function_call, tsn2_function_ctor);
    tsn2_fn_setlen((TsnFn2 *)tsn2_o(c), 1);
    tsn2_setproto(c, tsn2_getc(tsn2_ov(tsn2_global), "Function"));
    tsn2_defv(tsn2_o(c), "prototype", tsn2_ov(*slot), TSN2_A_NOENUM | TSN2_A_RO | TSN2_A_NOCONF);
    tsn2_defv(*slot, "constructor", c, TSN2_A_NOENUM | TSN2_A_RO);
    if (k < 2) {
      // (not tsn2_defv: that would mark the generators' prototype a sealed built-in, and programs patch its next)
      tsn2_obj_addkey_ap(*slot, tsn2_iname("prototype"), tsn2_ov(tsn2_gen_protos[k]), TSN2_A_NOENUM | TSN2_A_RO);
      tsn2_defv(tsn2_gen_protos[k], "constructor", tsn2_ov(*slot), TSN2_A_NOENUM | TSN2_A_RO);
    }
    tsn2_def_tag(*slot, names[k]);
  }
  return tsn2_ov(*slot);
}
// the class of a new async / generator / async generator function object (tsn2_closure_u)
TSN2_FN TsnHC2 *tsn2_fnkind_hc(uint32_t flags) {
  int k = flags & TSN2_FN_AGEN ? 1 : flags & TSN2_FN_GEN ? 0 : 2;
  if (!tsn2_fnkind_hcs[k]) { tsn2_fnkind_hcs[k] = tsn2_hc_proot(1, TSN2_K_FUNC, tsn2_o(tsn2_fnkind_proto(k))); }
  return tsn2_fnkind_hcs[k];
}
#endif
