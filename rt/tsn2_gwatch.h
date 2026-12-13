// tsn2_gwatch.h — the globals the program reads directly, not from the global object (src/hir_gwrite.rs): replacing one is
// refused when it happens (the compiler saw no assignment to it, so the program would go on with the old one). Their properties
// carry TSN2_A_WATCH, data properties TSN2_A_RO too: a write takes the path of a read-only property, which asks tsn2_gwatch.
#ifndef TSN2_GWATCH_H
#define TSN2_GWATCH_H
// (o: the object that has the property; one message for the global object's bindings, one for a pinned key of another
// built-in — the same contract as the sealed built-ins, tsn2_closed.h tsn2_seal_write)
TSN2_FN char *tsn2_seal_name(TsnObj2 *p);   // tsn2_closed.h
TSN2_FN void tsn2_gwatch_stop(TsnObj2 *o, TsnStr2 *k) {
  char m[384];
  if (!o || o == tsn2_global)
    snprintf(m, sizeof m, "replacing the global '%s' in a way the compiler does not see (globalThis.%s = ... is seen); tsn's closed world "
                          "takes the built-in globals the compiled code relies on as fixed: build with TSN_V2_OPT=-pin if that is needed", tsn2_str_cstr(k), tsn2_str_cstr(k));
  else
    snprintf(m, sizeof m, "tsn's closed world does not allow changing property '%s' of built-in object %s at run time; "
                          "build with TSN_V2_OPT=-pin if that is needed (a class's static method: -cstatic)", tsn2_str_cstr(k), tsn2_seal_name(o));
  tsn2_rt_unsupported(m);
}
TSN2_FN bool tsn2_is_global(TsnObj2 *o) { return o == tsn2_global; }
// a write of k to o (the global object, or an object that inherits from it) failed: was it a watched global's? A pinned
// property of another built-in (o's own, tsn2_pin below) stops the program the same way.
TSN2_FN void tsn2_gwatch(TsnObj2 *o, TsnStr2 *k) {
  if (o && o != tsn2_global && o->hc->kind != TSN2_K_PROXY) {
    int i = tsn2_hc_find(o->hc, k);
    if (i >= 0 && (tsn2_hc_attr(o->hc, (uint32_t)i) & TSN2_A_WATCH)) tsn2_gwatch_stop(o, k);
  }
  int j = tsn2_hc_find(tsn2_global->hc, k);
  if (j < 0 || !(tsn2_hc_attr(tsn2_global->hc, (uint32_t)j) & TSN2_A_WATCH)) return;
  for (; o; o = o->hc->proto) if (o == tsn2_global) tsn2_gwatch_stop(tsn2_global, k);
}
TSN2_FN TsnV __tsn2_global_watch(TsnV names) {
  char *s = tsn2_str_cstr(tsn2_s(names)), *save = NULL;
  for (char *p = strtok_r(s, " ", &save); p; p = strtok_r(NULL, " ", &save)) {
    int j = tsn2_hc_find(tsn2_global->hc, tsn2_iname(p));
    if (j < 0) continue;
    TsnHC2 *h = tsn2_global->hc;
    uint8_t *at = (uint8_t *)malloc(h->nkeys);
    for (uint32_t i = 0; i < h->nkeys; i++) at[i] = tsn2_hc_attr(h, i);
    at[j] |= (uint8_t)(TSN2_A_WATCH | (at[j] & TSN2_A_ACC ? 0 : TSN2_A_RO));
    tsn2_global->hc = tsn2_hc_relayed(h, at);
    free(at);
  }
  return TSN2_UNDEF;
}

// ---- pins (src/pins.rs): built-ins the compiled code takes as fixed. main pins them before any module runs; a
// write, definition or deletion that reaches one stops the program (the paths above: TSN2_A_WATCH, data properties
// TSN2_A_RO too, which objects that inherit the property ignore: tsn2_set_slow / tsn2_oset). Reads are unchanged.
TSN2_FN void tsn2_pin_key(TsnObj2 *o, TsnStr2 *k) {
  int j = tsn2_hc_find(o->hc, k);
  if (j < 0) return;
  TsnHC2 *h = o->hc;
  if (tsn2_hc_attr(h, (uint32_t)j) & TSN2_A_WATCH) return;
  if (h->oflags & TSN2_HC_DICT) { uint8_t *da = tsn2_dict_attrs(tsn2_ov(o)); da[j] |= (uint8_t)(TSN2_A_WATCH | (da[j] & TSN2_A_ACC ? 0 : TSN2_A_RO)); return; }
  uint8_t *at = (uint8_t *)malloc(h->nkeys);
  for (uint32_t i = 0; i < h->nkeys; i++) at[i] = tsn2_hc_attr(h, i);
  at[j] |= (uint8_t)(TSN2_A_WATCH | (at[j] & TSN2_A_ACC ? 0 : TSN2_A_RO));
  uint8_t keep = h->oflags & TSN2_HC_BUILTIN;   // (a built-in prototype's own class: tsn2_closed.h)
  o->hc = tsn2_hc_relayed(h, at);
  o->hc->oflags |= keep;
  free(at);
}
// a static method of a class the compiler took as fixed although the class escapes (src/predict.rs `cstatic`): defined,
// then pinned like a built-in (a write the compiler does not see, through a computed key or a defining built-in, stops
// the program; TSN_V2_OPT=-cstatic does without)
TSN2_FN TsnV tsn2_def_method_pin(TsnV o, TsnV key, TsnV f) {
  tsn2_def_method_a(o, key, f, TSN2_A_NOENUM);
  if (tsn2_pend || !tsn2_isobj(o)) return TSN2_UNDEF;
  tsn2_pin_key(tsn2_o(o), tsn2_key(key));
  return TSN2_UNDEF;
}
// a pinned global binding: its value (the variable tsn2_gp_<name> the compiled reads load)
TSN2_FN TsnV tsn2_pin_global(const char *name) {
  TsnStr2 *k = tsn2_iname(name);
  int j = tsn2_hc_find(tsn2_global->hc, k);
  if (j < 0 || (tsn2_hc_attr(tsn2_global->hc, (uint32_t)j) & TSN2_A_ACC)) {
    char m[160]; snprintf(m, sizeof m, "the built-in global '%s' the program was compiled for is missing", name); tsn2_rt_unsupported(m);
    return TSN2_UNDEF;
  }
  TsnV v = *tsn2_slot(tsn2_global, (uint32_t)j);
  tsn2_pin_key(tsn2_global, k);
  return v;
}
// `Math.floor`, `String.prototype.indexOf`: the last key on the object the others lead to from the global object
TSN2_FN void tsn2_pin_path(const char *path) {
  TsnV o = tsn2_ov(tsn2_global);
  const char *p = path, *d;
  while ((d = strchr(p, '.'))) {
    char seg[64]; size_t n = (size_t)(d - p) < sizeof seg - 1 ? (size_t)(d - p) : sizeof seg - 1;
    memcpy(seg, p, n); seg[n] = 0;
    o = tsn2_getk(o, tsn2_iname(seg));
    if (!tsn2_isobj(o)) return;
    p = d + 1;
  }
  tsn2_pin_key(tsn2_o(o), tsn2_iname(p));
}
#define TSN2_GP(n) TSN2_VAR TsnV tsn2_gp_##n;
TSN2_GP(Array) TSN2_GP(BigInt) TSN2_GP(Boolean) TSN2_GP(Date) TSN2_GP(JSON) TSN2_GP(Map) TSN2_GP(Math) TSN2_GP(Number) TSN2_GP(Object)
TSN2_GP(Set) TSN2_GP(String) TSN2_GP(Symbol) TSN2_GP(WeakMap) TSN2_GP(WeakSet) TSN2_GP(decodeURIComponent) TSN2_GP(encodeURIComponent)
TSN2_GP(isFinite) TSN2_GP(isNaN) TSN2_GP(parseFloat) TSN2_GP(parseInt)
#undef TSN2_GP
#endif
