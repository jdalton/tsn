// Array subclasses: `class A extends Array` instances (the Array constructor honours newTarget: tsn2_array_ctor), and
// the results of map / filter / slice / splice / concat / flat / flatMap on them (ArraySpeciesCreate), Array.of / from
// called on a subclass, and the Array[Symbol.species] getter.
// The built-ins make their plain-array result first; when the receiver is not a plain array, that result is copied into
// the species constructor's instance (same elements and length as Node: the constructor runs after the callbacks, not
// before).
#ifndef TSN2_ARRSUB_H
#define TSN2_ARRSUB_H

TSN2_VAR TsnV tsn2_array_ctor_v;   // the Array constructor (registered root)

// the elements of the plain array r copied into A (CreateDataPropertyOrThrow per present index), then A.length = r's length
// when set_len
TSN2_FN TsnV tsn2_arr_copy_into(TsnV A, TsnV r, bool set_len) {
  uint32_t n = tsn2_arr(r)->len;
  for (uint32_t i = 0; i < n; i++) {
    TsnV x = tsn2_arr_get(tsn2_arr(r), i);
    if (x == TSN2_HOLE) continue;
    tsn2_set_elem_wb(A, tsn2_num(i), x);
    if (tsn2_pend) return TSN2_UNDEF;
  }
  if (set_len) { TsnIC2 ic = {0}; tsn2_set_slow(A, tsn2_k_length, tsn2_num(n), &ic); if (tsn2_pend) return TSN2_UNDEF; }
  return A;
}
TSN2_FN TsnV tsn2_new_from_ctor(TsnV C, int argc, const TsnV *argv) {
  return tsn2_construct(C, argc, argv, C, tsn2_s(tsn2_cs("C")));
}
// ArraySpeciesCreate(t, len) applied to the plain result r of a built-in called on t (set_len: the built-in ends with
// Set(A, "length", n), slice / splice / concat)
TSN2_FN TsnV tsn2_arr_species(TsnV t, TsnV r, uint32_t len, bool set_len) {
  if (tsn2_pend) return TSN2_UNDEF;
  if (!tsn2_isarr(t)) return r;
  TsnObj2 *o = tsn2_o(t);
  if (o->hc->proto == tsn2_array_proto && tsn2_hc_find(o->hc, tsn2_k_constructor) < 0) return r;   // a plain array
  TsnV C = tsn2_getk(t, tsn2_k_constructor);
  if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_isobj(C)) {
    C = tsn2_getk(C, tsn2_sym(tsn2_getc(tsn2_getc(tsn2_ov(tsn2_global), "Symbol"), "species")));
    if (tsn2_pend) return TSN2_UNDEF;
    if (C == TSN2_NULL) C = TSN2_UNDEF;
  }
  if (C == TSN2_UNDEF || C == tsn2_array_ctor_v) return r;
  if (!tsn2_isctor(C)) { tsn2_throw_type_r("%s", "object.constructor[Symbol.species] is not a constructor"); return TSN2_UNDEF; }
  TsnV n = tsn2_num(len);
  TsnV A = tsn2_new_from_ctor(C, 1, &n);
  if (tsn2_pend) return TSN2_UNDEF;
  return tsn2_arr_copy_into(A, r, set_len);
}
// ArraySpeciesCreate's first steps for a Proxy of an array (IsArray sees through it): its `constructor` (through the get
// trap) and that one's Symbol.species, read before the built-in reads any element, as the spec orders them. Returns
// undefined for the plain Array (the built-in makes a plain array), the constructor otherwise (tsn2_arr_species_make).
TSN2_FN TsnV tsn2_arr_species_pre(TsnV t) {
  if (!tsn2_isobj(t) || tsn2_o(t)->hc->kind != TSN2_K_PROXY || !tsn2_isarray_spec(t)) return TSN2_UNDEF;
  if (tsn2_pend) return TSN2_UNDEF;
  TsnV C = tsn2_getk(t, tsn2_k_constructor);
  if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_isobj(C)) {
    C = tsn2_getk(C, tsn2_sym(tsn2_getc(tsn2_getc(tsn2_ov(tsn2_global), "Symbol"), "species")));
    if (tsn2_pend) return TSN2_UNDEF;
    if (C == TSN2_NULL) C = TSN2_UNDEF;
  }
  if (C == TSN2_UNDEF || C == tsn2_array_ctor_v) return TSN2_UNDEF;
  if (!tsn2_isctor(C)) { tsn2_throw_type_r("%s", "object.constructor[Symbol.species] is not a constructor"); return TSN2_UNDEF; }
  return C;
}
// the result of a built-in whose ArraySpeciesCreate gave C (tsn2_arr_species_pre): r itself for undefined, else new C(len)
// filled from r
TSN2_FN TsnV tsn2_arr_species_make(TsnV C, TsnV r, uint32_t len, bool set_len) {
  if (tsn2_pend) return TSN2_UNDEF;
  if (C == TSN2_UNDEF) return r;
  TsnV n = tsn2_num(len);
  TsnV A = tsn2_new_from_ctor(C, 1, &n);
  if (tsn2_pend) return TSN2_UNDEF;
  return tsn2_arr_copy_into(A, r, set_len);
}
// Array.of / Array.from called with a `this` constructor other than Array: new C(len) (of; from an array-like) or new C()
// (from an iterable), filled from the plain result r, length set
TSN2_FN TsnV tsn2_arr_of_ctor(TsnV t, TsnV r, bool with_len) {
  if (tsn2_pend) return TSN2_UNDEF;
  if (t == tsn2_array_ctor_v || !tsn2_isctor(t)) return r;
  TsnV n = tsn2_num(tsn2_arr(r)->len);
  TsnV A = tsn2_new_from_ctor(t, with_len ? 1 : 0, &n);
  if (tsn2_pend) return TSN2_UNDEF;
  return tsn2_arr_copy_into(A, r, true);
}
TSN2_NATIVE(tsn2_species_get) { TSN2_UNUSED; return t; }

TSN2_FN TSN2_RCOLD void tsn2_arrsub_init(void) {
  tsn2_array_ctor_v = tsn2_getc(tsn2_ov(tsn2_global), "Array"); tsn2_gc_root(&tsn2_array_ctor_v);
  TsnV sp = tsn2_getc(tsn2_getc(tsn2_ov(tsn2_global), "Symbol"), "species");
  TsnV g = tsn2_closure(tsn2_species_get, "get [Symbol.species]", 0, NULL);
  tsn2_obj_addkey_ap(tsn2_o(tsn2_array_ctor_v), tsn2_sym(sp), tsn2_acc_new(g, TSN2_UNDEF), TSN2_A_ACC | TSN2_A_NOENUM);
}
#endif
