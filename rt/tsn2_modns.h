// tsn2_modns.h — module namespace objects (ES2015 §10.4.6; docs/REPORT-v2npm.md), kind TSN2_K_MODNS.
//
// `import * as ns` used as a value, `export * as ns`, `require()` of an ES module, dynamic `import()`: one object per
// module, built by compiled code on first value use (`__tsn2_modns_new`) and cached in a module variable of the module.
// Layout: an object with two inline slots and no own keys in its hidden class: s[0] = the export names (an array of
// interned strings, sorted by UTF-16 code units at compile time), s[1] = one getter closure per name, returning the
// binding's current value (bindings are live). The generic slow paths dispatch on the kind before anything else
// (one line each: get, set, has, delete, own keys / enumerable own properties / own property, extensibility, the
// Object.prototype.toString tag, inspect, GC tracer), so no inline cache ever holds this hidden class (its nkeys is 0:
// tsn2_get_slow's IC fill never happens for it). Its [[Prototype]] is null (the hidden class's proto).
// Semantics: [[GetPrototypeOf]] null, not extensible, every export a writable enumerable non-configurable binding that
// [[Set]] / [[Delete]] reject (TypeError: modules are strict), [[Get]] of a non-export → undefined.
// Included by tsn2_obj.h before the slow paths.
#ifndef TSN2_MODNS_H
#define TSN2_MODNS_H

#define TSN2_K_MODNS 15

TSN2_VAR TsnHC2 *tsn2_modns_hc;
static inline TsnArr2 *tsn2_modns_keys_arr(TsnObj2 *o) { return (TsnArr2 *)tsn2_o(o->s[0]); }
static inline TsnArr2 *tsn2_modns_get_arr(TsnObj2 *o) { return (TsnArr2 *)tsn2_o(o->s[1]); }
TSN2_FN TsnV tsn2_new_arr(uint32_t n, const TsnV *v);   // tsn2_obj.h
TSN2_FN void tsn2_arr_push1(TsnV a, TsnV x);           // tsn2_lib.h

// (keys array, getters array) → the namespace object. May collect.
TSN2_FN TsnV __tsn2_modns_new(TsnV keys, TsnV getters) {
  if (!tsn2_modns_hc) tsn2_modns_hc = tsn2_hc_newroot(2, TSN2_K_MODNS, NULL);
  TsnObj2 *o = tsn2_obj_alloc(tsn2_modns_hc);
  o->s[0] = keys; o->s[1] = getters;
  return tsn2_ov(o);
}

TSN2_FN int tsn2_modns_find(TsnObj2 *o, const TsnStr2 *k) {
  TsnArr2 *ks = tsn2_modns_keys_arr(o);
  for (uint32_t i = 0; i < ks->len; i++) {
    TsnStr2 *s = tsn2_s(tsn2_arr_get(ks, i));
    if (s == k || tsn2_str_eq(s, (TsnStr2 *)k)) return (int)i;
  }
  return -1;
}

// [[Get]]: the binding's current value (its getter runs compiled code: may collect)
TSN2_FN TsnV tsn2_modns_get(TsnV o, TsnStr2 *k) {
  int i = tsn2_modns_find(tsn2_o(o), k);
  if (i < 0) return TSN2_UNDEF;
  return tsn2_call(tsn2_arr_get(tsn2_modns_get_arr(tsn2_o(o)), i), TSN2_UNDEF, 0, NULL);
}

TSN2_FN void tsn2_modns_set(TsnV o, TsnStr2 *k) {
  if (tsn2_modns_find(tsn2_o(o), k) >= 0) tsn2_throw_type("Cannot assign to read only property '%s' of object '[object Module]'", tsn2_str_cstr(k));
  tsn2_throw_type("Cannot add property %s, object is not extensible", tsn2_str_cstr(k));
}

TSN2_FN bool tsn2_modns_has(TsnV o, TsnStr2 *k) { return tsn2_modns_find(tsn2_o(o), k) >= 0; }

TSN2_FN TsnV tsn2_modns_delete(TsnV o, TsnStr2 *k) {
  if (tsn2_modns_find(tsn2_o(o), k) >= 0) tsn2_throw_type("Cannot delete property '%s' of [object Module]", tsn2_str_cstr(k));
  return TSN2_TRUE;
}

// own enumerable string keys in order (malloc'd array of interned strings, as tsn2_own_enum_keys)
TSN2_FN TsnStr2 **tsn2_modns_keys(TsnObj2 *o, uint32_t *n) {
  TsnArr2 *ks = tsn2_modns_keys_arr(o);
  TsnStr2 **out = (TsnStr2 **)malloc(sizeof(TsnStr2 *) * (ks->len + 1));
  for (uint32_t i = 0; i < ks->len; i++) out[i] = tsn2_key(tsn2_arr_get(ks, i));
  *n = ks->len;
  return out;
}

// inspect: the number of exports (n_out) and a malloc'd placeholder order (the keys come from s[0], all enumerable)
TSN2_FN uint32_t *tsn2_modns_order(TsnObj2 *o, uint32_t *n_out) {
  *n_out = tsn2_modns_keys_arr(o)->len;
  return (uint32_t *)malloc(sizeof(uint32_t));
}

// [[OwnPropertyKeys]] (string keys) as a new array
TSN2_FN TsnV tsn2_modns_own_keys(TsnObj2 *o) {
  TsnV ov = tsn2_ov(o);
  TsnArr2 *ks = tsn2_modns_keys_arr(o);
  return tsn2_new_arr(ks->len, tsn2_arr_els_v(ks));
}

// EnumerableOwnProperties(ns, kind): kind 0 keys, 1 values, 2 entries (every export is enumerable; getters may collect)
TSN2_FN TsnV tsn2_modns_enum_own(TsnV v, int kind) {
  TsnV r = TSN2_UNDEF, x = TSN2_UNDEF;
  r = tsn2_new_arr(0, NULL);
  for (uint32_t i = 0; i < tsn2_modns_keys_arr(tsn2_o(v))->len; i++) {
    TsnV k = tsn2_arr_get(tsn2_modns_keys_arr(tsn2_o(v)), i);
    if (kind == 0) { tsn2_arr_push1(r, k); continue; }
    x = tsn2_call(tsn2_arr_get(tsn2_modns_get_arr(tsn2_o(v)), i), TSN2_UNDEF, 0, NULL);
    if (kind == 2) x = tsn2_new_arr(2, (TsnV[]){tsn2_arr_get(tsn2_modns_keys_arr(tsn2_o(v)), i), x});
    tsn2_arr_push1(r, x);
  }
  return r;
}
#endif
