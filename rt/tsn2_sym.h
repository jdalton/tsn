// tsn2_sym.h — Symbol (ECMA-262 20.4). Included by tsn2_lib.h.
//
// A symbol value (tag TSN2_SYM) points at a fresh, never-interned key string: pad 3 = it has a description (the string's
// contents), pad 4 = its description is undefined. Because property keys are TsnStr2 pointers compared by identity, the
// same pointer is the symbol's property key: hidden classes, ICs and [[Get]] need no change. String-key enumerations skip
// symbol keys (tsn2_key_symbol); Object.getOwnPropertySymbols lists them. Well-known symbols exist as values, but no
// protocol consults them yet (iteration, instanceof, ToPrimitive and toStringTag use the built-in paths).
#ifndef TSN2_SYM_H
#define TSN2_SYM_H

TSN2_VAR TsnObj2 *tsn2_symbol_proto;
TSN2_VAR TsnStr2 *tsn2_k_description;

TSN2_FN TsnStr2 *tsn2_str_copy(TsnStr2 *s0) {
  TsnStr2 *s = tsn2_flat(s0), *r = s->kind == TSN2_S2 ? tsn2_salloc2(s->len) : tsn2_salloc1(s->len);
  memcpy(r->b, s->b, (size_t)s->len * (s->kind == TSN2_S2 ? 2 : 1));
  return r;
}
TSN2_FN TsnV tsn2_sym_new(TsnV desc) {
  TsnStr2 *k;
  if (desc == TSN2_UNDEF) {
    k = (TsnStr2 *)tsn2_alloc_old(TSN2_GK_STR, sizeof(TsnStr2) + 1, true);
    k->kind = TSN2_S1; k->pad = 4;
  } else {
    TsnStr2 *s = tsn2_flat(tsn2_s(tsn2_tostr(desc)));
    size_t ubytes = (size_t)s->len * (s->kind == TSN2_S2 ? 2 : 1);
    size_t bytes = sizeof(TsnStr2) + ubytes + (s->kind == TSN2_S2 ? 2 : 1);
    k = (TsnStr2 *)tsn2_alloc_old(TSN2_GK_STR, bytes, true);
    k->len = s->len; k->kind = s->kind; k->wide = s->wide; k->pad = 3;
    memcpy(k->b, s->b, ubytes);
  }
  return tsn2_symv(k);
}
TSN2_FN TsnV tsn2_sym_desc(TsnStr2 *k) { return k->pad == 4 ? TSN2_UNDEF : tsn2_sv(tsn2_str_copy(k)); }
// SymbolDescriptiveString: "Symbol(desc)"
TSN2_FN TsnStr2 *tsn2_sym_text(TsnStr2 *k) {
  TsnSB2 b = {0};
  tsn2_sb_cs(&b, "Symbol(");
  if (k->pad == 3) tsn2_sb_str(&b, k);
  tsn2_sb_unit(&b, ')');
  return tsn2_sb_done(&b);
}
TSN2_FN TsnV tsn2_sym_get(TsnV sym, TsnStr2 *k) {
  if (k == tsn2_k_description) return tsn2_sym_desc(tsn2_sym(sym));
  return tsn2_get_proto(tsn2_symbol_proto, k, sym);
}
TSN2_FN TsnStr2 *tsn2_this_sym(TsnV t, const char *m) {
  if (tsn2_is_primw(t) && tsn2_issym(tsn2_primw_unwrap(t))) t = tsn2_primw_unwrap(t);
  if (!tsn2_issym(t)) {
    char b[160]; snprintf(b, sizeof b, "Symbol.prototype.%s requires that 'this' be a Symbol", m);
    tsn2_throw_type_r("%s", b); return NULL;
  }
  return tsn2_sym(t);
}
TSN2_NATIVE(tsn2_symbol_call) { TSN2_UNUSED; return tsn2_sym_new(TSN2_ARG(0)); }
TSN2_NATIVE(tsn2_symp_tostring) { TSN2_UNUSED; TsnStr2 *y = tsn2_this_sym(t, "toString"); if (!y) return TSN2_UNDEF; return tsn2_sv(tsn2_sym_text(y)); }
TSN2_NATIVE(tsn2_symp_valueof) { TSN2_UNUSED; if (!tsn2_this_sym(t, "valueOf")) return TSN2_UNDEF; return tsn2_primw_unwrap(t); }
// Symbol.prototype.description: a symbol primitive's get answers before the prototype (tsn2_get_sym); this getter serves
// Symbol wrapper objects (Object(sym)) and Reflect.get
TSN2_NATIVE(tsn2_symp_description) { TSN2_UNUSED; TsnStr2 *y = tsn2_this_sym(t, "description"); if (!y) return TSN2_UNDEF; return tsn2_sym_desc(y); }

// the global symbol registry (Symbol.for / Symbol.keyFor): interned key string → symbol
TSN2_VAR TsnStr2 **tsn2_symreg_k; TSN2_VAR TsnV *tsn2_symreg_v; TSN2_VAR uint32_t tsn2_symreg_n; TSN2_VAR uint32_t tsn2_symreg_cap;
TSN2_FN void tsn2_symreg_trace(void *d) {   // the registry's strings and symbols are GC blocks (strong: Symbol.for is forever)
  (void)d;
  for (uint32_t i = 0; i < tsn2_symreg_n; i++) { tsn2_visit_p((void **)(void *)&tsn2_symreg_k[i]); tsn2_visit_v(&tsn2_symreg_v[i]); }
}
TSN2_NATIVE(tsn2_symbol_for) {
  TSN2_UNUSED; TsnStr2 *k = tsn2_intern_str(tsn2_s(tsn2_tostr(TSN2_ARG(0))));
  for (uint32_t i = 0; i < tsn2_symreg_n; i++) if (tsn2_symreg_k[i] == k) return tsn2_symreg_v[i];
  if (tsn2_symreg_n == tsn2_symreg_cap) {
    if (!tsn2_symreg_cap) tsn2_gc_tracer(tsn2_symreg_trace, NULL);
    tsn2_symreg_cap = tsn2_symreg_cap ? tsn2_symreg_cap * 2 : 8;
    tsn2_symreg_k = (TsnStr2 **)realloc(tsn2_symreg_k, sizeof(TsnStr2 *) * tsn2_symreg_cap);
    tsn2_symreg_v = (TsnV *)realloc(tsn2_symreg_v, sizeof(TsnV) * tsn2_symreg_cap);
  }
  TsnV s = tsn2_sym_new(tsn2_sv(k));
  tsn2_symreg_k[tsn2_symreg_n] = k; tsn2_symreg_v[tsn2_symreg_n++] = s;
  return s;
}
TSN2_NATIVE(tsn2_symbol_keyfor) {
  TSN2_UNUSED; TsnV s = TSN2_ARG(0);
  if (!tsn2_issym(s)) {
    char b[200]; snprintf(b, sizeof b, "%s is not a symbol", tsn2_isobj(s) ? "#<Object>" : tsn2_str_cstr(tsn2_tostr_s(s)));
    tsn2_throw_type_r("%s", b); return TSN2_UNDEF;
  }
  for (uint32_t i = 0; i < tsn2_symreg_n; i++) if (tsn2_symreg_v[i] == s) return tsn2_sv(tsn2_symreg_k[i]);
  return TSN2_UNDEF;
}
// o's symbol keys, in insertion order, at the end of array a
TSN2_FN void tsn2_push_symkeys(TsnV a, TsnObj2 *o) { for (uint32_t i = 0; i < o->hc->nkeys; i++) if (tsn2_key_symbol(o->hc->keys[i])) tsn2_arr_push1(a, tsn2_symv(o->hc->keys[i])); }
// Object.getOwnPropertySymbols: symbol keys in insertion order
TSN2_NATIVE(tsn2_object_getownsyms) {
  TSN2_UNUSED; TsnV v = TSN2_ARG(0);
  if (tsn2_nullish(v)) { tsn2_throw_type_r("%s", "Cannot convert undefined or null to object"); return TSN2_UNDEF; }
  TsnV r = tsn2_new_arr(0, NULL);
  if (!tsn2_isobj(v)) return r;
  TsnObj2 *o = tsn2_o(v);
  if (o->hc->kind == TSN2_K_PROXY) return tsn2_unsup("Object.getOwnPropertySymbols of a Proxy");
  if (o->hc->kind == TSN2_K_MODNS) return tsn2_unsup("Object.getOwnPropertySymbols of a module namespace object (Symbol.toStringTag)");
  tsn2_push_symkeys(r, o);
  return r;
}
// the enumerable own symbol-keyed properties of src copied onto dst ([[Set]]), after the string keys (Object.assign)
TSN2_FN void tsn2_assign_symbols(TsnV dst, TsnV src) {
  if (!tsn2_isobj(src)) return;
  TsnObj2 *o = tsn2_o(src);
  if (o->hc->kind == TSN2_K_PROXY) return;
  for (uint32_t i = 0; i < o->hc->nkeys; i++) {
    TsnStr2 *k = o->hc->keys[i];
    if (!tsn2_key_symbol(k) || (tsn2_hc_attr(o->hc, i) & TSN2_A_NOENUM)) continue;
    tsn2_setk(dst, k, tsn2_getk(src, k));
  }
}

TSN2_FNS void tsn2_sym_init(void) {
  tsn2_k_description = tsn2_iname("description");
  tsn2_symbol_proto = tsn2_new_plain(8);
  tsn2_defn(tsn2_symbol_proto, "toString", tsn2_symp_tostring);
  tsn2_defn(tsn2_symbol_proto, "valueOf", tsn2_symp_valueof);
  tsn2_obj_addkey_ap(tsn2_symbol_proto, tsn2_k_description,
                     tsn2_acc_new(tsn2_closure_c(tsn2_symp_description, NULL, 0, "get description", 0, NULL), TSN2_UNDEF), TSN2_A_ACC | TSN2_A_NOENUM);
  TsnV sc = tsn2_native_ctor("Symbol", tsn2_symbol_call, NULL);
  tsn2_defv(tsn2_o(sc), "prototype", tsn2_ov(tsn2_symbol_proto), TSN2_A_NOENUM | TSN2_A_RO | TSN2_A_NOCONF);
  tsn2_defv(tsn2_symbol_proto, "constructor", sc, TSN2_A_NOENUM);
  tsn2_defn(tsn2_o(sc), "for", tsn2_symbol_for);
  tsn2_defn(tsn2_o(sc), "keyFor", tsn2_symbol_keyfor);
  static const char *wk[] = { "asyncIterator", "hasInstance", "isConcatSpreadable", "iterator", "match", "matchAll", "replace",
                              "search", "species", "split", "toPrimitive", "toStringTag", "unscopables", "dispose", "asyncDispose" };
  for (size_t i = 0; i < sizeof wk / sizeof wk[0]; i++) {
    char d[40]; snprintf(d, sizeof d, "Symbol.%s", wk[i]);
    tsn2_defv(tsn2_o(sc), wk[i], tsn2_sym_new(tsn2_cs(d)), TSN2_A_NOENUM | TSN2_A_RO | TSN2_A_NOCONF);
  }
  tsn2_defv(tsn2_global, "Symbol", sc, TSN2_A_NOENUM);
  TsnIC2 ic = {0};
  TsnObj2 *oc = tsn2_o(tsn2_get(tsn2_ov(tsn2_global), tsn2_iname("Object"), &ic));
  tsn2_defn(oc, "getOwnPropertySymbols", tsn2_object_getownsyms);
}
#endif
