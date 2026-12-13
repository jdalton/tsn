// tsn2_primw.h — primitive wrapper objects: new Number / new String / new Boolean and Object(primitive) (also for symbols
// and BigInts). An ordinary object kind with a [[PrimitiveValue]] slot (TSN2_K_PRIMW); it exists only on slow paths:
// constructors, the this-value checks of the prototype methods (thisNumberValue ...), Object.prototype.toString, inspect
// and JSON.stringify unwrap it. A String wrapper's index properties and length are real own data properties (read-only,
// non-configurable; length non-enumerable) defined at construction, so every generic object path sees String's exotic
// [[GetOwnProperty]] results. Included by tsn2_obj.h.
#ifndef TSN2_PRIMW_H
#define TSN2_PRIMW_H

#define TSN2_K_PRIMW 17
typedef struct TsnPrimW2 { struct TsnHC2 *hc; TsnV s0; TsnV prim; } TsnPrimW2;
TSN2_VAR TsnObj2 *tsn2_symbol_proto;   // tsn2_sym.h

static inline bool tsn2_is_primw(TsnV v) { return tsn2_isobj(v) && tsn2_o(v)->hc->kind == TSN2_K_PRIMW; }
// the wrapped primitive of v when v is a wrapper object, else v itself
static inline TsnV tsn2_primw_unwrap(TsnV v) { return tsn2_is_primw(v) ? ((TsnPrimW2 *)tsn2_o(v))->prim : v; }

TSN2_FN void tsn2_visit_inline(TsnObj2 *o, uint32_t cap);   // tsn2_gc_impl.h
static inline void tsn2_visit_v(TsnV *s);
TSN2_FN TsnV tsn2_primw_new(TsnV prim, TsnObj2 *proto) {
  TsnPrimW2 *w = (TsnPrimW2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof(TsnPrimW2));
  if (!w) tsn2_oom();
  w->hc = tsn2_hc_proot(1, TSN2_K_PRIMW, proto);
  w->s0 = TSN2_UNDEF;
  w->prim = prim;
  TsnV ov = tsn2_ov((TsnObj2 *)w);
  if (tsn2_isstr(prim)) {
    TsnStr2 *s = tsn2_flat(tsn2_s(prim));
    for (uint32_t i = 0; i < s->len; i++) {
      char b[16]; snprintf(b, sizeof b, "%u", i);
      tsn2_def_own(ov, tsn2_iname(b), tsn2_sv(tsn2_str_sub(s, i, i + 1)), TSN2_A_RO | TSN2_A_NOCONF);
    }
    tsn2_def_own(ov, tsn2_k_length, tsn2_num((double)s->len), TSN2_A_RO | TSN2_A_NOENUM | TSN2_A_NOCONF);
  }
  return ov;
}
// ToObject of a primitive (not null / undefined)
TSN2_FN TsnV tsn2_primw_of(TsnV prim) {
  TsnObj2 *proto = tsn2_isnum(prim) ? tsn2_number_proto : tsn2_isstr(prim) ? tsn2_string_proto
                 : tsn2_issym(prim) ? tsn2_symbol_proto : tsn2_isbig(prim) ? tsn2_bigint_proto : tsn2_boolean_proto;
  return tsn2_primw_new(prim, proto);
}
// the type name inspect and Object.prototype.toString use
TSN2_FN const char *tsn2_primw_type(TsnV prim) {
  return tsn2_isnum(prim) ? "Number" : tsn2_isstr(prim) ? "String" : tsn2_issym(prim) ? "Symbol" : tsn2_isbig(prim) ? "BigInt" : "Boolean";
}
TSN2_FN void tsn2_primw_trace(void *p) { tsn2_visit_inline((TsnObj2 *)p, 1); tsn2_visit_v(&((TsnPrimW2 *)p)->prim); }
TSN2_GC_KIND(TSN2_K_PRIMW, tsn2_primw_trace)
TSN2_FN TsnStr2 *tsn2_sym_text(TsnStr2 *k);   // tsn2_sym.h
// [[Set]] on a primitive base (strict code, as all of v2's): an inherited setter runs with the primitive as `this`; a
// String's length / indices and inherited read-only properties are read-only; anything else would create a property on
// a value that has none: TypeError (V8's messages)
TSN2_FN void tsn2_prim_set(TsnV o, TsnStr2 *k, TsnV v) {
  bool str = tsn2_isstr(o);
  TsnObj2 *proto = str ? tsn2_string_proto : tsn2_isnum(o) ? tsn2_number_proto : tsn2_isbig(o) ? tsn2_bigint_proto : tsn2_issym(o) ? tsn2_symbol_proto : tsn2_boolean_proto;
  const char *what = str ? "string" : tsn2_isnum(o) ? "number" : tsn2_isbig(o) ? "bigint" : tsn2_issym(o) ? "symbol" : "boolean";
  bool ro = false;
  if (str) { int64_t i = tsn2_index_key(k); ro = k == tsn2_k_length || (i >= 0 && i < tsn2_s(o)->len); }
  for (TsnObj2 *q = proto; q && !ro; q = q->hc->proto) {
    int j = tsn2_hc_find(q->hc, k);
    if (j < 0) continue;
    uint8_t at = tsn2_hc_attr(q->hc, (uint32_t)j);
    if (at & TSN2_A_ACC) { tsn2_acc_set(*tsn2_slot(q, (uint32_t)j), o, k, v); return; }
    ro = (at & TSN2_A_RO) != 0;
    break;
  }
  TsnBuf2 b = {0};
  tsn2_bputs(&b, ro ? "Cannot assign to read only property '" : "Cannot create property '");
  tsn2_str_utf8out(&b, tsn2_key_symbol(k) ? tsn2_sym_text(k) : k);
  tsn2_bputs(&b, ro ? "' of " : "' on "); tsn2_bputs(&b, what); tsn2_bputs(&b, " '");
  tsn2_str_utf8out(&b, tsn2_issym(o) ? tsn2_sym_text(tsn2_sym(o)) : tsn2_s(tsn2_tostr(o)));
  tsn2_bputs(&b, "'"); tsn2_bput(&b, "", 1);
  tsn2_raise(1, b.p); free(b.p);
}
#endif
