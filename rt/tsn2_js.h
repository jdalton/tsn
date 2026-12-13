// tsn2_js.h — natives of the JS built-ins written in TypeScript (lib/js/*.ts, docs/REPORT-v2inl.md): the abstract
// operations those files cannot express. Every argument and the result is a TsnV (src/nodelib.rs natives).
// Not C functions: lib's  __tsn2_call3(f, thisArg, a, b, c) and  __tsn2_call4(f, thisArg, a, b, c, d) are [[Call]] with an
// explicit this, lowered by src/mir.rs to Op::Call.
#ifndef TSN2_JS_H
#define TSN2_JS_H

// ToObject(this) of Array.prototype.<name> (null / undefined: V8's TypeError). Primitives other than strings are returned
// as they are (their length is 0: nothing reads them); a string `this` needs a String wrapper object (not in v2 yet).
TSN2_FN TsnV __tsn2_js_this(TsnV t, TsnV name) {
  if (tsn2_nullish(t)) {
    char m[128]; snprintf(m, sizeof m, "Array.prototype.%s called on null or undefined", tsn2_str_cstr(tsn2_s(name)));
    tsn2_raise(TSN2_E_TYPE, m);
    return TSN2_UNDEF;
  }
  // a string: its code units as an array (a string never changes, so the snapshot is what the String object would show;
  // the callback's third argument is that array)
  if (tsn2_isstr(t)) { TsnArr2 *a = tsn2_this_arr_ro(t); return a ? tsn2_ov((TsnObj2 *)a) : TSN2_UNDEF; }
  return t;
}
// LengthOfArrayLike(o): ToLength(Get(o, "length"))
TSN2_FN TsnV __tsn2_js_len(TsnV o) {
  if (tsn2_isarr(o)) return tsn2_num(((TsnArr2 *)tsn2_o(o))->len);
  if (!tsn2_isobj(o)) return tsn2_num(0);
  TsnV l = tsn2_getk(o, tsn2_k_length);
  if (tsn2_pend) return TSN2_UNDEF;
  double d = tsn2_tonum(l);
  if (tsn2_pend) return TSN2_UNDEF;
  if (d != d || d <= 0) return tsn2_num(0);
  d = trunc(d);
  return tsn2_num(d > 9007199254740991.0 ? 9007199254740991.0 : d);
}
// HasProperty(o, ToString(k)) for an index k
TSN2_FN __attribute__((noinline)) TsnV tsn2_js_has_slow(TsnV o, TsnV k) {
  if (!tsn2_isobj(o)) return TSN2_FALSE;
  return tsn2_bool(tsn2_has(o, k));
}
static inline __attribute__((always_inline)) TsnV __tsn2_js_has(TsnV o, TsnV k) {
  if (tsn2_isarr(o) && tsn2_isnum(k)) {
    TsnArr2 *a = (TsnArr2 *)tsn2_o(o); double d = tsn2_d(k);
    if (d >= 0 && d < a->len && tsn2_arr_get(a, (uint32_t)d) != TSN2_HOLE) return TSN2_TRUE;
  }
  return tsn2_js_has_slow(o, k);
}
// the TypeError of a callback that is not callable, as V8's builtins word it: the type, then the value for primitives
// that print short ("object null", "number 1", "string \"s\"", "boolean true"; objects / symbols / bigints: the type alone)
TSN2_FN TsnV __tsn2_js_not_callable(TsnV f) {
  TsnBuf2 b = {0};
  if (f == TSN2_UNDEF) tsn2_bputs(&b, "undefined");
  else if (f == TSN2_NULL) tsn2_bputs(&b, "object null");
  else if (tsn2_isbool(f)) tsn2_bputs(&b, f == TSN2_TRUE ? "boolean true" : "boolean false");
  else if (tsn2_isnum(f) || tsn2_isstr(f)) {
    bool str = tsn2_isstr(f);
    char *c = tsn2_str_cstr(tsn2_s(str ? f : tsn2_tostr(f)));
    tsn2_bputs(&b, str ? "string \"" : "number "); tsn2_bputs(&b, c); if (str) tsn2_bputs(&b, "\"");
    free(c);
  } else if (tsn2_isbig(f)) tsn2_bputs(&b, "bigint");
  else if (tsn2_issym(f)) tsn2_bputs(&b, "symbol");
  else tsn2_bputs(&b, "object");
  tsn2_bputs(&b, " is not a function"); tsn2_bput(&b, "", 1);
  tsn2_raise(TSN2_E_TYPE, b.p); free(b.p);
  return TSN2_UNDEF;
}
// the TypeError of reduce / reduceRight on an empty array without an initial value
TSN2_FN TsnV __tsn2_js_reduce_empty(void) { tsn2_raise(TSN2_E_TYPE, "Reduce of empty array with no initial value"); return TSN2_UNDEF; }

// ArraySpeciesCreate(o, len) (ECMA-262 10.4.2.3; Array[Symbol.species] is the intrinsic getter, rt/tsn2_arrsub.h)
TSN2_FN TsnV tsn2_js_array_create(double len) {
  if (len > 4294967295.0) { tsn2_raise(TSN2_E_RANGE, "Invalid array length"); return TSN2_UNDEF; }
  return tsn2_new_arr_holes(len > 0 ? (uint32_t)len : 0);
}
TSN2_VAR TsnV tsn2_js_species_key;
TSN2_FN bool tsn2_js_isarray(TsnV v);
// is Array[Symbol.species] the intrinsic getter (the class and place of the property it was found at)?
TSN2_VAR TsnHC2 *tsn2_js_species_hc; TSN2_VAR uint32_t tsn2_js_species_at;
static inline bool tsn2_js_species_own(void) {
  TsnObj2 *c = tsn2_o(tsn2_array_ctor_v);
  if (c->hc != tsn2_js_species_hc) {
    int j = tsn2_issym(tsn2_js_species_key) ? tsn2_hc_find(c->hc, tsn2_sym(tsn2_js_species_key)) : -1;
    if (j < 0 || !(tsn2_hc_attr(c->hc, (uint32_t)j) & TSN2_A_ACC)) return false;
    tsn2_js_species_hc = c->hc; tsn2_js_species_at = (uint32_t)j;
  }
  TsnV g = tsn2_acc(*tsn2_slot(c, tsn2_js_species_at))->get;
  return tsn2_isfn(g) && ((TsnFn2 *)tsn2_o(g))->code == tsn2_species_get;
}
// Array classes whose arrays are plain for ArraySpeciesCreate (tsn2_arr_species_plain) while tsn2_proto_epoch stays: the
// class fixes the array's own keys and its prototype, and Array.prototype has a PROTO class, so adding, deleting or
// redefining its `constructor` raises the epoch (the slot's place stays while it does not). The slot's value and
// Array[@@species] are read every time. (map / filter on short arrays: the lookups of `constructor` were a quarter of
// minimatch's time in Array.prototype.map, REPORT-v2mega round 3.)
TSN2_VAR struct { TsnHC2 *hc; uint64_t ep; TsnV *ctor; } tsn2_js_plain_c[8];
TSN2_FN bool tsn2_arr_species_plain(TsnV t);
// tsn2_arr_species_plain through the classes above (the guard of an inlined unused `map`, inline.rs Guard::MapUnused)
TSN2_FN __attribute__((noinline)) bool tsn2_arr_species_plain_fill(TsnV o) {
  if (!tsn2_arr_species_plain(o)) return false;
  if (tsn2_array_proto->hc->oflags & TSN2_HC_PROTO) {
    TsnHC2 *h = tsn2_o(o)->hc; unsigned i = (unsigned)((uintptr_t)h >> 4) & 7;
    tsn2_js_plain_c[i].hc = h; tsn2_js_plain_c[i].ep = tsn2_proto_epoch;
    tsn2_js_plain_c[i].ctor = tsn2_slot(tsn2_array_proto, (uint32_t)tsn2_hc_find(tsn2_array_proto->hc, tsn2_k_constructor));
  }
  return true;
}
static inline bool tsn2_arr_species_plain_c(TsnV o) {
  if (!tsn2_isarr(o)) return false;
  TsnHC2 *h = tsn2_o(o)->hc; unsigned i = (unsigned)((uintptr_t)h >> 4) & 7;
  if (tsn2_js_plain_c[i].hc == h && tsn2_js_plain_c[i].ep == tsn2_proto_epoch && *tsn2_js_plain_c[i].ctor == tsn2_array_ctor_v && tsn2_js_species_own()) return true;
  return tsn2_arr_species_plain_fill(o);
}
TSN2_FN TsnV __tsn2_js_species_create(TsnV o, TsnV lenv) {
  double len = tsn2_d(lenv);
  if (tsn2_arr_species_plain_c(o)) return tsn2_js_array_create(len);
  if (!tsn2_js_isarray(o)) return tsn2_js_array_create(len);
  TsnV c = tsn2_getk(o, tsn2_k_constructor);
  if (tsn2_pend) return TSN2_UNDEF;
  if (c == tsn2_array_ctor_v && tsn2_js_species_own()) return tsn2_js_array_create(len);
  if (tsn2_isobj(c)) {
    if (!tsn2_js_species_key) { tsn2_js_species_key = tsn2_getc(tsn2_getc(tsn2_ov(tsn2_global), "Symbol"), "species"); tsn2_gc_root(&tsn2_js_species_key); }
    c = tsn2_get_elem(c, tsn2_js_species_key);
    if (tsn2_pend) return TSN2_UNDEF;
    if (c == TSN2_NULL) c = TSN2_UNDEF;
  }
  if (c == TSN2_UNDEF) return tsn2_js_array_create(len);
  if (!tsn2_isctor(c)) { tsn2_raise(TSN2_E_TYPE, "object.constructor[Symbol.species] is not a constructor"); return TSN2_UNDEF; }
  if (c == tsn2_array_ctor_v) return tsn2_js_array_create(len);
  TsnV n = tsn2_num(len);
  return tsn2_construct(c, 1, &n, c, tsn2_iname("constructor"));
}
// CreateDataPropertyOrThrow(a, ToString(k), v)
TSN2_FN TsnV tsn2_js_define_slow(TsnV a, TsnV k, TsnV v);
// the common cases inline: an existing element or the next one (filter / flatMap append; no holes made)
static inline __attribute__((always_inline)) TsnV __tsn2_js_define(TsnV a, TsnV k, TsnV v) {
  if (tsn2_isarr(a) && tsn2_isnum(k) && !(tsn2_o(a)->hc->oflags & TSN2_HC_INTEG)) {
    double d = tsn2_d(k); TsnArr2 *ar = (TsnArr2 *)tsn2_o(a);
    if (d >= 0 && d < ar->len && d == (uint32_t)d) { tsn2_arr_put(ar, (uint32_t)d, v); return TSN2_UNDEF; }
    if (d == ar->len && ar->len < ar->cap) { tsn2_arr_append(ar, v); return TSN2_UNDEF; }
  }
  return tsn2_js_define_slow(a, k, v);
}
TSN2_FN __attribute__((noinline)) TsnV tsn2_js_define_slow(TsnV a, TsnV k, TsnV v) {
  if (tsn2_isarr(a) && tsn2_isnum(k) && !(tsn2_o(a)->hc->oflags & TSN2_HC_INTEG)) {
    double d = tsn2_d(k); TsnArr2 *ar = (TsnArr2 *)tsn2_o(a);
    if (d >= 0 && d < 4294967295.0 && d == (uint32_t)d) {
      if ((uint32_t)d == ar->len) { TsnV av[1] = { v }; tsn2_arr_push(NULL, a, 1, av); return TSN2_UNDEF; }
      if ((uint32_t)d > ar->len) { tsn2_arr_setlen(a, (uint32_t)d + 1); ar = (TsnArr2 *)tsn2_o(a); }
      tsn2_arr_put(ar, (uint32_t)d, v);
      return TSN2_UNDEF;
    }
  }
  if (!tsn2_isobj(a)) { tsn2_rt_unsupported("CreateDataProperty on a primitive"); return TSN2_UNDEF; }

  TsnStr2 *key = tsn2_key(k);
  if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_o(a)->hc->kind != TSN2_K_PLAIN && tsn2_o(a)->hc->kind != TSN2_K_ARRAY) { tsn2_rt_unsupported("CreateDataProperty on an exotic object"); return TSN2_UNDEF; }
  if (tsn2_o(a)->hc->kind == TSN2_K_ARRAY) { tsn2_set_elem_wb(a, k, v); return TSN2_UNDEF; }
  tsn2_def_own(a, key, v, 0);
  return TSN2_UNDEF;
}
// IsArray(v): arrays, and proxies whose target is an array
TSN2_FN bool tsn2_js_isarray(TsnV v) {
  while (tsn2_isproxy(v)) {
    TsnProxy2 *p = (TsnProxy2 *)tsn2_o(v);
    if (p->handler == TSN2_NULL) { tsn2_raise(TSN2_E_TYPE, "Cannot perform 'IsArray' on a proxy that has been revoked"); return false; }
    v = p->target;
  }
  return tsn2_isarr(v);
}
TSN2_FN TsnV __tsn2_js_is_array(TsnV v) { return tsn2_bool(tsn2_js_isarray(v)); }
// install the methods of the object `methods` on Array.prototype (non-enumerable, writable, configurable), each with the
// `length` given by the same key of `lengths` (non-writable, non-enumerable, configurable)
// Array.prototype.map's code and forEach as installed (lib/js/array.ts): a map whose result is not used runs as forEach
TSN2_VAR TsnCode2 tsn2_js_map_code; TSN2_VAR TsnV tsn2_js_foreach_v;
TSN2_FN TsnV __tsn2_js_install_array(TsnV methods, TsnV lengths) {

  for (uint32_t i = 0; i < tsn2_o(methods)->hc->nkeys; i++) {
    TsnStr2 *k = tsn2_o(methods)->hc->keys[i];
    TsnV f = *tsn2_slot(tsn2_o(methods), i);

    TsnV n = tsn2_getk(lengths, k);
    tsn2_def_own(f, tsn2_k_length, n, TSN2_A_NOENUM | TSN2_A_RO);
    ((TsnFn2 *)tsn2_o(f))->flags |= TSN2_FN_BUILTIN;
    tsn2_def_own(tsn2_ov(tsn2_array_proto), k, f, TSN2_A_NOENUM);
    if (k == tsn2_iname("map")) tsn2_js_map_code = ((TsnFn2 *)tsn2_o(f))->code;
    else if (k == tsn2_iname("forEach")) { tsn2_js_foreach_v = f; tsn2_gc_root(&tsn2_js_foreach_v); }
  }
  return TSN2_UNDEF;
}
// ArraySpeciesCreate(t, n) of the array t would be ArrayCreate(n), and finding that out runs no code of the program: t is a
// plain array (Array.prototype its [[Prototype]], no own constructor), Array.prototype.constructor is a data property holding
// Array, and Array[@@species] is the intrinsic getter
TSN2_FN bool tsn2_arr_species_plain(TsnV t) {
  if (!tsn2_isarr(t)) return false;
  TsnObj2 *o = tsn2_o(t), *p = tsn2_array_proto;
  if (o->hc->proto != p || tsn2_hc_find(o->hc, tsn2_k_constructor) >= 0) return false;
  int32_t j = tsn2_hc_find(p->hc, tsn2_k_constructor);
  if (j < 0 || (tsn2_hc_attr(p->hc, (uint32_t)j) & TSN2_A_ACC) || *tsn2_slot(p, (uint32_t)j) != tsn2_array_ctor_v) return false;
  return tsn2_js_species_own();
}
// f called on o with its result not used (tsn2_call_method_u): splice copies no removed elements, map on a plain array
// runs as forEach (the same calls of the callback in the same order: map's ArraySpeciesCreate would be ArrayCreate, whose
// array nobody sees); anything else as tsn2_call
TSN2_FN TsnV tsn2_call_unused(TsnV f, TsnV o, int argc, const TsnV *argv) {
  TsnCode2 c = ((TsnFn2 *)tsn2_o(f))->code;
  if (c == tsn2_arr_splice) return tsn2_arr_splice_do(o, argc, argv, false);
  if (c == tsn2_js_map_code && c && tsn2_js_foreach_v && tsn2_arr_species_plain(o)) { tsn2_call(tsn2_js_foreach_v, o, argc, argv); return TSN2_UNDEF; }
  return tsn2_call(f, o, argc, argv);
}
#endif
