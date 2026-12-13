// tsn2_args.h — the arguments object (ECMA-262 10.4.4, CreateUnmappedArgumentsObject: modules are strict code).
// Included by tsn2_lib.h after tsn2_iter_lib.h. The function's argument list arrives as an array (a rest parameter
// over every argument, src/hir_args.rs); the object gets the index keys, then non-enumerable length,
// Symbol.iterator and the throwing callee accessor. Its kind TSN2_K_ARGS has the plain object layout.
#ifndef TSN2_ARGS_H
#define TSN2_ARGS_H

#define TSN2_K_ARGS 16
TSN2_VAR TsnHC2 *tsn2_args_root;
TSN2_VAR TsnV tsn2_args_iterfn; TSN2_VAR TsnV tsn2_args_callee;
TSN2_VAR TsnStr2 *tsn2_k_callee; TSN2_VAR TsnStr2 *tsn2_k_apply;
TSN2_FN TsnV tsn2_deleg_iter(TsnV v, int is_async);   // tsn2_async.h: an array iterator over an array

// %ThrowTypeError%
TSN2_FN TsnV tsn2_args_throw(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)f; (void)t; (void)argc; (void)argv;
  tsn2_raise(1 /* TSN2_E_TYPE */, "'caller', 'callee', and 'arguments' properties may not be accessed on strict mode functions or the arguments objects for calls to them");
  return TSN2_UNDEF;
}
// %Array.prototype.values% (also Array.prototype[Symbol.iterator] and arguments[Symbol.iterator]): an array's live
// iterator; for an array-like `this`, its values read when the iterator is made (later writes are not seen)
TSN2_FN TsnV tsn2_args_values(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)f; (void)argc; (void)argv;
  if (tsn2_nullish(t)) { tsn2_raise(1, "Array.prototype.values called on null or undefined"); return TSN2_UNDEF; }
  if (tsn2_isarr(t)) return tsn2_deleg_iter(t, 0);   // a live array iterator
  if (!tsn2_isobj(t)) { tsn2_rt_unsupported("Array.prototype.values on a primitive"); return TSN2_UNDEF; }
  double len = tsn2_toint_d(tsn2_tonum(tsn2_getk(t, tsn2_k_length))); if (tsn2_pend) return TSN2_UNDEF;
  if (len > 4294967295.0) len = 4294967295.0;
  TsnV a = tsn2_new_arr(0, NULL);
  for (uint32_t i = 0; i < (uint32_t)(len > 0 ? len : 0); i++) {
    TsnV v = tsn2_get_elem(t, tsn2_num(i)); if (tsn2_pend) return TSN2_UNDEF;
    tsn2_arr_push1(a, v);
  }
  return tsn2_deleg_iter(a, 0);
}

TSN2_FN TsnV tsn2_make_arguments(TsnV arr) {
  TsnObj2 *o = tsn2_obj_alloc(tsn2_args_root);
  TsnV ov = tsn2_ov(o);
  uint32_t n = ((TsnArr2 *)tsn2_o(arr))->len;
  for (uint32_t i = 0; i < n; i++) {
    TsnStr2 *ik = tsn2_index_str(i);   // (the table of index keys: no number formatting / interning per element; may collect, ov and arr are the caller's)
    tsn2_obj_addkey_a(ov, ik, tsn2_arr_get(((TsnArr2 *)tsn2_o(arr)), i), 0);
  }
  tsn2_obj_addkey_a(ov, tsn2_k_length, tsn2_num(n), TSN2_A_NOENUM);
  tsn2_obj_addkey_a(ov, tsn2_k_symiter, tsn2_args_iterfn, TSN2_A_NOENUM);
  tsn2_obj_addkey_a(ov, tsn2_k_callee, tsn2_args_callee, TSN2_A_ACC | TSN2_A_NOENUM | TSN2_A_NOCONF);
  return ov;
}
// sloppy mapped parameter slot on an arguments object (hir_args.rs Prim::MapArg)
TSN2_FN TSN2_RCOLD TsnV tsn2_map_arg(TsnV av, TsnV idx, TsnV get, TsnV set) {
  uint32_t i = (uint32_t)tsn2_d(idx);
  TsnObj2 *o = tsn2_o(av);
  if (i + 3 < o->hc->nkeys) {
    ((TsnFn2 *)tsn2_o(get))->name = "\x01";
    tsn2_def_own(av, tsn2_index_str(i), tsn2_acc_new(get, set), TSN2_A_ACC);
  }
  return TSN2_UNDEF;
}
// arguments.length without allocating the arguments object (hir_args.rs Prim::ArgsLen)
static inline TsnV tsn2_args_len(TsnV arr) {
  return tsn2_num(((TsnArr2 *)tsn2_o(arr))->len);
}
// arguments[k] without allocating the arguments object (hir_args.rs Prim::ArgElem)
TSN2_FN TSN2_RCOLD TsnV tsn2_arg_elem_slow(TsnV arr, TsnV k) {
  return tsn2_get_elem(tsn2_make_arguments(arr), k);
}
TSN2_FN TsnV tsn2_arg_elem(TsnV arr, TsnV k) {
  TsnArr2 *a = (TsnArr2 *)tsn2_o(arr);
  if (__builtin_expect(tsn2_isnum(k), 1)) {
    double d = tsn2_d(k);
    if (__builtin_expect(d >= 0.0 && d < 4294967295.0, 1)) {
      uint32_t i = (uint32_t)d;
      if (__builtin_expect((double)i == d, 1)) {
        if (i < a->len) return tsn2_arr_get(a, i);
        if (__builtin_expect(tsn2_chain_noindex_c(tsn2_object_proto), 1)) return TSN2_UNDEF;
      }
    }
  }
  return tsn2_arg_elem_slow(arr, k);
}
// fn.apply(this_, arguments) without allocating the arguments object (hir_args.rs Prim::ApplyArgs / ApplyArgsM)
TSN2_FN TSN2_RCOLD TsnV tsn2_apply_args_m(TsnV fn, TsnV m, TsnV this_, TsnV arr) {
  if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_isfn(m) && ((TsnFn2 *)tsn2_o(m))->code == tsn2_fnproto_apply) {
    if (!tsn2_fn_this_check(fn, "apply")) return TSN2_UNDEF;
    TsnArr2 *a = (TsnArr2 *)tsn2_o(arr);
    return tsn2_call(fn, this_, (int)a->len, tsn2_arr_els_v(a));
  }
  TsnV av[2] = { this_, tsn2_make_arguments(arr) };
  TSN2_TMP_ROOTS(av, 2);
  return tsn2_call(m, fn, 2, av);
}
TSN2_FN TSN2_RCOLD TsnV tsn2_apply_args_slow(TsnV fn, TsnV this_, TsnV arr) {
  TsnV m = tsn2_getk(fn, tsn2_k_apply);
  return tsn2_apply_args_m(fn, m, this_, arr);
}
TSN2_FN TsnV tsn2_apply_args(TsnV fn, TsnV this_, TsnV arr) {
  if (__builtin_expect(tsn2_isfn(fn), 1)) {
    TsnHC2 *h = tsn2_o(fn)->hc, *fh = tsn2_function_proto->hc;
    if (__builtin_expect((h->nkeys == 0 || (h->nkeys == 1 && h->keys[0] == tsn2_k_prototype)) && h->proto == tsn2_function_proto
        && fh->nkeys > 2 && fh->keys[2] == tsn2_k_apply && !(tsn2_hc_attr(fh, 2) & TSN2_A_ACC), 1)) {
      TsnV m = *tsn2_slot(tsn2_function_proto, 2);
      if (__builtin_expect(tsn2_isfn(m) && ((TsnFn2 *)tsn2_o(m))->code == tsn2_fnproto_apply, 1)) {
        TsnArr2 *a = (TsnArr2 *)tsn2_o(arr);
        return tsn2_call(fn, this_, (int)a->len, tsn2_arr_els_v(a));
      }
    }
  }
  return tsn2_apply_args_slow(fn, this_, arr);
}
// the parameter at position i of the argument array (undefined past its end)
TSN2_FN TsnV tsn2_arg_at(TsnV arr, TsnV i) {
  TsnArr2 *a = (TsnArr2 *)tsn2_o(arr); uint32_t k = (uint32_t)tsn2_d(i);
  return k < a->len ? tsn2_arr_get(a, k) : TSN2_UNDEF;
}
// a rest parameter at position i: the arguments from i on
TSN2_FN TsnV tsn2_args_from(TsnV arr, TsnV i) {
  uint32_t k = (uint32_t)tsn2_d(i), n = ((TsnArr2 *)tsn2_o(arr))->len;
  return k < n ? tsn2_new_arr(n - k, tsn2_arr_els_v(((TsnArr2 *)tsn2_o(arr))) + k) : tsn2_new_arr(0, NULL);
}

// `this` of a read-only Array.prototype method (slice, join, includes, indexOf, lastIndexOf): an array, or a snapshot
// of an array-like object (length, then each index; a missing index is a hole). Raises (NULL) for the rest.
TSN2_FN TsnArr2 *tsn2_this_arr_ro(TsnV t) {
  if (tsn2_isstr(t)) {   // ToObject of a string: its UTF-16 code units (Array.prototype.slice.call("abc"))
    TsnStr2 *s = tsn2_s(t); uint32_t n = s->len;
    TsnV a = tsn2_new_arr(0, NULL);
    tsn2_arr_setlen(a, n);
    for (uint32_t i = 0; i < n; i++) { TsnV c = tsn2_get_elem(t, tsn2_num(i)); tsn2_arr_put(((TsnArr2 *)tsn2_o(a)), i, c); }
    return (TsnArr2 *)tsn2_o(a);
  }
  if (tsn2_isnum(t) || t == TSN2_TRUE || t == TSN2_FALSE || (tsn2_isobj(t) && tsn2_o(t) == tsn2_array_proto)) return (TsnArr2 *)tsn2_o(tsn2_new_arr(0, NULL));   // no length: empty (Array.prototype is an empty array)
  if (tsn2_isarr(t) || !tsn2_isobj(t) || tsn2_o(t)->hc->kind == TSN2_K_FUNC) return tsn2_this_arr(t);
  double len = tsn2_toint_d(tsn2_tonum(tsn2_getk(t, tsn2_k_length))); if (tsn2_pend) return NULL;
  if (len > 4294967295.0) { tsn2_rt_unsupported("an array-like object longer than 2^32 - 1"); return NULL; }
  uint32_t n = len > 0 ? (uint32_t)len : 0;
  TsnV a = tsn2_new_arr(0, NULL);
  tsn2_arr_setlen(a, n);
  for (uint32_t i = 0; i < n; i++) {
    TsnStr2 *k = tsn2_index_str(i);
    TsnV v = tsn2_has(t, tsn2_sv(k)) ? tsn2_getk(t, k) : TSN2_HOLE; if (tsn2_pend) return NULL;
    tsn2_arr_put(((TsnArr2 *)tsn2_o(a)), i, v);
  }
  return (TsnArr2 *)tsn2_o(a);
}

// String.prototype[Symbol.iterator]: the code points of ToString(this)
TSN2_FN TsnV tsn2_strp_iterator(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)f; (void)argc; (void)argv;
  if (tsn2_nullish(t)) { tsn2_raise(1, "String.prototype[Symbol.iterator] called on null or undefined"); return TSN2_UNDEF; }
  TsnV s = tsn2_tostr(t); if (tsn2_pend) return TSN2_UNDEF;
  TsnV a = tsn2_iter_rest(tsn2_iter_new(s, TSN2_IT_STRING));
  return tsn2_deleg_iter(a, 0);
}

TSN2_FN TSN2_RCOLD void tsn2_args_init(void) {
  tsn2_args_root = tsn2_hc_newroot(8, TSN2_K_ARGS, tsn2_object_proto);
  tsn2_k_callee = tsn2_iname("callee");
  tsn2_k_apply = tsn2_iname("apply");
  tsn2_args_iterfn = tsn2_closure(tsn2_args_values, "values", 0, NULL); tsn2_gc_root(&tsn2_args_iterfn);
  // the built-in iterables' Symbol.iterator methods (iteration itself keeps the fast built-in kinds of tsn2_syn.h)
  tsn2_obj_addkey_ap(tsn2_array_proto, tsn2_iname("values"), tsn2_args_iterfn, TSN2_A_NOENUM);
  tsn2_obj_addkey_ap(tsn2_array_proto, tsn2_k_symiter, tsn2_args_iterfn, TSN2_A_NOENUM);
  tsn2_obj_addkey_ap(tsn2_string_proto, tsn2_k_symiter, tsn2_closure(tsn2_strp_iterator, "[Symbol.iterator]", 0, NULL), TSN2_A_NOENUM);
  if (tsn2_grp_coll) {
    tsn2_obj_addkey_ap(tsn2_map_proto, tsn2_k_symiter, tsn2_getk(tsn2_ov(tsn2_map_proto), tsn2_iname("entries")), TSN2_A_NOENUM);
    tsn2_obj_addkey_ap(tsn2_set_proto, tsn2_k_symiter, tsn2_getk(tsn2_ov(tsn2_set_proto), tsn2_iname("values")), TSN2_A_NOENUM);
  }
  TsnV thr = tsn2_closure(tsn2_args_throw, "", 0, NULL);
  tsn2_args_callee = tsn2_acc_new(thr, thr); tsn2_gc_root(&tsn2_args_callee);
}
#endif
