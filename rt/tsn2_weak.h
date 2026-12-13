// tsn2_weak.h — WeakMap and WeakSet (ECMA-262 24.3, 24.4). Included by tsn2_lib.h after tsn2_coll.h.
//
// The same entry table as Map / Set (tsn2_coll.h) under their own kinds: object keys only, no size, no iteration.
// Ephemeron tables for the collector: an entry dies with its key (tsn2_weak_trace at the end of this file).
#ifndef TSN2_WEAK_H
#define TSN2_WEAK_H

#define TSN2_K_WEAKMAP 10
#define TSN2_K_WEAKSET 11
TSN2_VAR TsnObj2 *tsn2_weakmap_proto; TSN2_VAR TsnObj2 *tsn2_weakset_proto;

TSN2_FN TsnColl2 *tsn2_this_weak(TsnV t, bool map, const char *m) {
  if (!tsn2_isobj(t) || tsn2_o(t)->hc->kind != (map ? TSN2_K_WEAKMAP : TSN2_K_WEAKSET)) {
    char b[200]; char *ts = tsn2_isobj(t) ? strdup("#<Object>") : tsn2_str_cstr(tsn2_tostr_s(t));
    snprintf(b, sizeof b, "Method %s.prototype.%s called on incompatible receiver %s", map ? "WeakMap" : "WeakSet", m, ts);
    tsn2_throw_type_r("%s", b); free(ts);
    return NULL;   // TypeError raised: callers return
  }
  return (TsnColl2 *)tsn2_o(t);
}
// CanBeHeldWeakly (no symbols yet): objects only
static inline bool tsn2_weak_key(TsnV k) { return tsn2_isobj(k); }
TSN2_FN bool tsn2_weak_put(TsnColl2 *c, bool map, TsnV k, TsnV v) {   // false: TypeError raised
  if (!tsn2_weak_key(k)) { tsn2_throw_type_r("%s", map ? "Invalid value used as weak map key" : "Invalid value used in weak set"); return false; }
  tsn2_coll_add(c, k, v);
  return true;
}
TSN2_FN TsnV tsn2_weak_new(bool map, TsnV nt, int argc, const TsnV *argv) {
  TsnObj2 *dflt = map ? tsn2_weakmap_proto : tsn2_weakset_proto;
  TsnColl2 *c = tsn2_coll_new(map, dflt);
  c->hc = tsn2_hc_proot(1, map ? TSN2_K_WEAKMAP : TSN2_K_WEAKSET, tsn2_proto_from_ctor(nt, dflt));
  TsnV it = TSN2_ARG(0);
  if (!tsn2_nullish(it)) {
    if (!tsn2_isarr(it)) return tsn2_unsup(map ? "new WeakMap(iterable) of a non-array" : "new WeakSet(iterable) of a non-array");
    TsnArr2 *a = tsn2_arr(it);
    for (uint32_t i = 0; i < a->len; i++) {
      TsnV x = tsn2_el(a, i);
      if (!map) { if (!tsn2_weak_put(c, false, x, TSN2_UNDEF)) break; continue; }
      if (!tsn2_isobj(x)) { tsn2_raise_type_v("Iterator value ", x, " is not an entry object", false); break; }
      if (!tsn2_weak_put(c, true, tsn2_get_elem(x, tsn2_num(0)), tsn2_get_elem(x, tsn2_num(1)))) break;
    }
  }
  return tsn2_ov((TsnObj2 *)c);
}
TSN2_NATIVE(tsn2_weakmap_call) { TSN2_UNUSED; tsn2_throw_type_r("%s", "Constructor WeakMap requires 'new'"); return TSN2_UNDEF; }
TSN2_NATIVE(tsn2_weakset_call) { TSN2_UNUSED; tsn2_throw_type_r("%s", "Constructor WeakSet requires 'new'"); return TSN2_UNDEF; }
TSN2_FN TsnV tsn2_weakmap_ctor(struct TsnFn2 *self_, int argc, const TsnV *argv, TsnV nt) { (void)self_; return tsn2_weak_new(true, nt, argc, argv); }
TSN2_FN TsnV tsn2_weakset_ctor(struct TsnFn2 *self_, int argc, const TsnV *argv, TsnV nt) { (void)self_; return tsn2_weak_new(false, nt, argc, argv); }
TSN2_NATIVE(tsn2_weakmapp_get) {
  TSN2_UNUSED; TsnColl2 *c = tsn2_this_weak(t, true, "get"); if (!c) return TSN2_UNDEF;
  if (!tsn2_weak_key(TSN2_ARG(0))) return TSN2_UNDEF;
  int64_t e = tsn2_coll_find(c, TSN2_ARG(0)); return e < 0 ? TSN2_UNDEF : TSN2_CV(c, e);
}
TSN2_NATIVE(tsn2_weakmapp_set) { TSN2_UNUSED; TsnColl2 *c = tsn2_this_weak(t, true, "set"); if (!c || !tsn2_weak_put(c, true, TSN2_ARG(0), TSN2_ARG(1))) return TSN2_UNDEF; return t; }
TSN2_NATIVE(tsn2_weakmapp_has) { TSN2_UNUSED; TsnColl2 *c = tsn2_this_weak(t, true, "has"); if (!c) return TSN2_UNDEF; return tsn2_bool(tsn2_weak_key(TSN2_ARG(0)) && tsn2_coll_find(c, TSN2_ARG(0)) >= 0); }
TSN2_NATIVE(tsn2_weakmapp_delete) { TSN2_UNUSED; TsnColl2 *c = tsn2_this_weak(t, true, "delete"); if (!c) return TSN2_UNDEF; return tsn2_bool(tsn2_weak_key(TSN2_ARG(0)) && tsn2_coll_del(c, TSN2_ARG(0))); }
TSN2_NATIVE(tsn2_weaksetp_add) { TSN2_UNUSED; TsnColl2 *c = tsn2_this_weak(t, false, "add"); if (!c || !tsn2_weak_put(c, false, TSN2_ARG(0), TSN2_UNDEF)) return TSN2_UNDEF; return t; }
TSN2_NATIVE(tsn2_weaksetp_has) { TSN2_UNUSED; TsnColl2 *c = tsn2_this_weak(t, false, "has"); if (!c) return TSN2_UNDEF; return tsn2_bool(tsn2_weak_key(TSN2_ARG(0)) && tsn2_coll_find(c, TSN2_ARG(0)) >= 0); }
TSN2_NATIVE(tsn2_weaksetp_delete) { TSN2_UNUSED; TsnColl2 *c = tsn2_this_weak(t, false, "delete"); if (!c) return TSN2_UNDEF; return tsn2_bool(tsn2_weak_key(TSN2_ARG(0)) && tsn2_coll_del(c, TSN2_ARG(0))); }

TSN2_FN TSN2_RCOLD void tsn2_weak_init(void) {
  tsn2_weakmap_proto = tsn2_new_plain(8); tsn2_weakset_proto = tsn2_new_plain(8);
  TsnObj2 *m = tsn2_weakmap_proto, *s = tsn2_weakset_proto;
  tsn2_defn(m, "delete", tsn2_weakmapp_delete); tsn2_defn(m, "get", tsn2_weakmapp_get);
  tsn2_defn(m, "set", tsn2_weakmapp_set); tsn2_defn(m, "has", tsn2_weakmapp_has);
  tsn2_defn(s, "delete", tsn2_weaksetp_delete); tsn2_defn(s, "has", tsn2_weaksetp_has); tsn2_defn(s, "add", tsn2_weaksetp_add);
  TsnV mc = tsn2_native_ctor("WeakMap", tsn2_weakmap_call, tsn2_weakmap_ctor), sc = tsn2_native_ctor("WeakSet", tsn2_weakset_call, tsn2_weakset_ctor);
  tsn2_defv(tsn2_o(mc), "prototype", tsn2_ov(m), TSN2_A_NOENUM | TSN2_A_RO | TSN2_A_NOCONF);
  tsn2_defv(tsn2_o(sc), "prototype", tsn2_ov(s), TSN2_A_NOENUM | TSN2_A_RO | TSN2_A_NOCONF);
  tsn2_defv(m, "constructor", mc, TSN2_A_NOENUM); tsn2_defv(s, "constructor", sc, TSN2_A_NOENUM);
  tsn2_defv(tsn2_global, "WeakMap", mc, TSN2_A_NOENUM); tsn2_defv(tsn2_global, "WeakSet", sc, TSN2_A_NOENUM);
}
// GC: ephemeron tables. The entry arrays are kept (marked) but not traced; an entry's value is traced once its key is
// alive (step); entries whose key died are deleted (clear). A minor collection that reaches an old table's entry array
// through a dirty card traces it strongly (the entries then wait for a major collection).
TSN2_FN bool tsn2_weak_step(void *p) {
  TsnColl2 *c = (TsnColl2 *)p;
  bool any = false;
  if (c->st == 1) return false;
  for (uint32_t e = 0; e < c->used; e++)
    if (TSN2_CK(c, e) != TSN2_DELETED && tsn2_gc_is_live(TSN2_CK(c, e)) && !tsn2_gc_is_live(TSN2_CV(c, e))) { tsn2_visit_v(&TSN2_CV(c, e)); any = true; }
  return any;
}
TSN2_FN void tsn2_weak_clear(void *p) {
  TsnColl2 *c = (TsnColl2 *)p;
  for (uint32_t e = 0; e < c->used; e++) {
    if (TSN2_CK(c, e) == TSN2_DELETED) continue;
    if (!tsn2_gc_is_live(TSN2_CK(c, e))) { TSN2_CK(c, e) = TSN2_DELETED; if (c->st == 2) TSN2_CV(c, e) = TSN2_UNDEF; c->live--; }
    else { tsn2_gc_update_v(&TSN2_CK(c, e)); if (c->st == 2) tsn2_gc_update_v(&TSN2_CV(c, e)); }
  }
}
TSN2_FN void tsn2_weak_trace(void *p) {
  TsnColl2 *c = (TsnColl2 *)p;
  if (tsn2_gc.phase == 3) { tsn2_coll_trace(p); return; }   // verification: every reference
  tsn2_visit_inline((TsnObj2 *)c, 1);
  tsn2_gc_keep_p((void **)(void *)&c->keys); tsn2_gc_keep_p((void **)(void *)&c->idx);
  tsn2_gc_weak(c, tsn2_weak_step, tsn2_weak_clear);
}
TSN2_GC_KIND(TSN2_K_WEAKMAP, tsn2_weak_trace)
TSN2_GC_KIND(TSN2_K_WEAKSET, tsn2_weak_trace)
#endif
