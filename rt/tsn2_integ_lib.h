// tsn2_integ_lib.h — the library entry points of tsn2_integ.h (prototype changes, integrity levels): Object.setPrototypeOf /
// preventExtensions / seal / freeze / isExtensible / isSealed / isFrozen / create, Reflect.setPrototypeOf /
// preventExtensions, the Object.prototype.__proto__ accessor, and the Proxy [[SetPrototypeOf]] / [[PreventExtensions]] /
// [[IsExtensible]] traps (with their invariant checks). Included by tsn2_lib.h after tsn2_proxy.h. Messages as Node 24.
#ifndef TSN2_INTEG_LIB_H
#define TSN2_INTEG_LIB_H

// ---- proxy internal methods ----
TSN2_FN bool tsn2_proxy_isext(TsnObj2 *o) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV target = p->target, handler = p->handler;
  TsnV trap = tsn2_proxy_trap(p, "isExtensible");
  if (tsn2_pend) return false;
  if (trap == TSN2_UNDEF) return tsn2_is_extensible_v(target);
  TsnV rv = tsn2_call(trap, handler, 1, &target);
  if (tsn2_pend) return false;
  bool r = tsn2_truthy(rv), t = tsn2_is_extensible_v(target);
  if (tsn2_pend) return false;
  if (r != t) tsn2_throw_type_r("'isExtensible' on proxy: trap result does not reflect extensibility of proxy target (which is '%s')", t ? "true" : "false");
  return r;
}
TSN2_FN bool tsn2_proxy_setproto(TsnObj2 *o, TsnV proto) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "setPrototypeOf");
  if (tsn2_pend) return false;
  if (trap == TSN2_UNDEF) return tsn2_setproto(p->target, proto);
  TsnV args[2] = { p->target, proto };
  TsnV rv = tsn2_call(trap, p->handler, 2, args);
  if (tsn2_pend || !tsn2_truthy(rv)) return false;
  bool ext = tsn2_is_extensible_v(p->target);
  if (tsn2_pend) return false;
  if (ext) return true;
  TsnV tp = tsn2_getproto_of(p->target);
  if (tsn2_pend) return false;
  if (!tsn2_samevalue(tp, proto))
    tsn2_throw_type_r("%s", "'setPrototypeOf' on proxy: trap returned truish for setting a new prototype on the non-extensible proxy target");
  return true;
}
TSN2_FN bool tsn2_proxy_prevent_ext(TsnObj2 *o) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "preventExtensions");
  if (tsn2_pend) return false;
  if (trap == TSN2_UNDEF) return tsn2_integrity(p->target, 0);
  TsnV rv = tsn2_call(trap, p->handler, 1, &p->target);
  if (tsn2_pend) return false;
  bool r = tsn2_truthy(rv);
  if (r && tsn2_is_extensible_v(p->target)) { if (!tsn2_pend) tsn2_throw_type_r("%s", "'preventExtensions' on proxy: trap returned truish but the proxy target is extensible"); return false; }
  return r;
}
// SetIntegrityLevel / TestIntegrityLevel through a proxy whose handler has none of the traps involved: the target's
TSN2_FN TsnV tsn2_proxy_integ_target(TsnV v, bool test) {
  while (tsn2_isproxy(v)) {
    TsnProxy2 *p = (TsnProxy2 *)tsn2_o(v);
    if (tsn2_proxy_trap(p, test ? "isExtensible" : "preventExtensions") != TSN2_UNDEF || tsn2_proxy_trap(p, "ownKeys") != TSN2_UNDEF
        || tsn2_proxy_trap(p, "getOwnPropertyDescriptor") != TSN2_UNDEF || tsn2_proxy_trap(p, "defineProperty") != TSN2_UNDEF)
      return tsn2_unsup("Object.seal / freeze / isSealed / isFrozen through Proxy traps");
    if (tsn2_pend) return TSN2_UNDEF;
    v = p->target;
  }
  return v;
}

// ---- Object.* ----
// false: the TypeError is pending
TSN2_FN bool tsn2_proto_arg(TsnV p) {
  if (tsn2_isobj(p) || p == TSN2_NULL) return true;
  TsnV s = tsn2_tostr(p);
  if (!tsn2_pend) tsn2_throw_type_r("Object prototype may only be an Object or null: %s", tsn2_str_cstr(tsn2_s(s)));
  return false;
}
// the TypeError of a [[SetPrototypeOf]] that returned false
TSN2_FN void tsn2_setproto_failed(TsnV o) {
  if (tsn2_pend) return;
  TsnObj2 *q = tsn2_o(o);
  if (q->hc->kind == TSN2_K_PROXY) { tsn2_throw_type_r("%s", "'setPrototypeOf' on proxy: trap returned falsish for property 'undefined'"); return; }
  if (!tsn2_is_extensible_o(q)) { char b[256]; tsn2_throw_type_r("%s is not extensible", tsn2_obj_desc(q, b, sizeof b)); return; }
  tsn2_throw_type_r("%s", "Cyclic __proto__ value");
}
TSN2_NATIVE(tsn2_object_setproto) {
  TSN2_UNUSED; TsnV o = TSN2_ARG(0), p = TSN2_ARG(1);
  if (tsn2_nullish(o)) { tsn2_throw_type_r("%s", "Object.setPrototypeOf called on null or undefined"); return TSN2_UNDEF; }
  if (!tsn2_proto_arg(p)) return TSN2_UNDEF;
  if (!tsn2_isobj(o)) return o;
  if (!tsn2_setproto(o, p)) { tsn2_setproto_failed(o); return TSN2_UNDEF; }
  return o;
}
TSN2_FN TsnV tsn2_object_integ(TsnV o, int level) {
  if (!tsn2_isobj(o)) return o;
  if (level && tsn2_isproxy(o)) { TsnV tg = tsn2_pxh.integ_target(o, false); if (tsn2_pend || !tsn2_isobj(tg)) return TSN2_UNDEF; tsn2_integrity(tg, level); return tsn2_pend ? TSN2_UNDEF : o; }
  if (!tsn2_integrity(o, level)) { if (!tsn2_pend) tsn2_throw_type_r("%s", "'preventExtensions' on proxy: trap returned falsish"); return TSN2_UNDEF; }
  return o;
}
TSN2_NATIVE(tsn2_object_prevent_ext) { TSN2_UNUSED; return tsn2_object_integ(TSN2_ARG(0), 0); }
TSN2_NATIVE(tsn2_object_seal) { TSN2_UNUSED; return tsn2_object_integ(TSN2_ARG(0), 1); }
TSN2_NATIVE(tsn2_object_freeze) { TSN2_UNUSED; return tsn2_object_integ(TSN2_ARG(0), 2); }
TSN2_NATIVE(tsn2_object_isext) { TSN2_UNUSED; return tsn2_bool(tsn2_is_extensible_v(TSN2_ARG(0))); }
// TestIntegrityLevel of a proxy (ECMA-262 7.3.16) by its own internal methods, traps or not: not extensible, and every own
// property not configurable (frozen: a data property not writable either). immer asks Object.isFrozen of its drafts.
TSN2_FN TsnV tsn2_reflect_ownkeys(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv);   // tsn2_proxy.h
TSN2_FN TsnV tsn2_reflect_gopd(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv);
TSN2_FN TsnV tsn2_proxy_test_integ(TsnV o, int level) {
  bool ext = tsn2_is_extensible(o);
  if (tsn2_pend) return TSN2_UNDEF;
  if (ext) return TSN2_FALSE;
  TsnV keys = tsn2_reflect_ownkeys(NULL, TSN2_UNDEF, 1, &o);
  if (tsn2_pend || !tsn2_isarr(keys)) return TSN2_UNDEF;
  for (uint32_t i = 0; i < tsn2_arr(keys)->len; i++) {
    TsnV a[2] = { o, tsn2_arr_get(tsn2_arr(keys), i) };
    TsnV d = tsn2_reflect_gopd(NULL, TSN2_UNDEF, 2, a);
    if (tsn2_pend) return TSN2_UNDEF;
    if (!tsn2_isobj(d)) continue;
    bool c = tsn2_truthy(tsn2_getc(d, "configurable")), w = level == 2 && tsn2_truthy(tsn2_getc(d, "writable"));
    if (tsn2_pend) return TSN2_UNDEF;
    if (c || w) return TSN2_FALSE;
  }
  return TSN2_TRUE;
}
TSN2_FN TsnV tsn2_object_test_integ(TsnV o, int level) {
  if (!tsn2_isobj(o)) return TSN2_TRUE;
  if (tsn2_isproxy(o)) return tsn2_pxh.test_integ(o, level);
  bool r = tsn2_test_integrity(o, level);
  return tsn2_pend ? TSN2_UNDEF : tsn2_bool(r);
}
TSN2_NATIVE(tsn2_object_issealed) { TSN2_UNUSED; return tsn2_object_test_integ(TSN2_ARG(0), 1); }
TSN2_NATIVE(tsn2_object_isfrozen) { TSN2_UNUSED; return tsn2_object_test_integ(TSN2_ARG(0), 2); }
TSN2_NATIVE(tsn2_object_create) {
  TSN2_UNUSED; TsnV p = TSN2_ARG(0);
  if (__builtin_expect(p == TSN2_NULL && TSN2_ARG(1) == TSN2_UNDEF, 1)) return tsn2_ov(tsn2_obj_alloc(tsn2_hc_nullroot()));
  if (!tsn2_proto_arg(p)) return TSN2_UNDEF;
  if (TSN2_ARG(1) != TSN2_UNDEF) return tsn2_unsup("Object.create with property descriptors");
  if (p == TSN2_NULL) return tsn2_ov(tsn2_obj_alloc(tsn2_hc_nullroot()));
  TsnHC2 *h = tsn2_hc_root(4);
  return tsn2_ov(tsn2_obj_alloc(tsn2_hc_with_proto(h, tsn2_o(p))));
}

// ---- Reflect.* ----
TSN2_NATIVE(tsn2_reflect_setproto) {
  TSN2_UNUSED; TsnV o = TSN2_ARG(0), p = TSN2_ARG(1);
  if (!tsn2_isobj(o)) { tsn2_throw_type_r("%s", "Reflect.setPrototypeOf called on non-object"); return TSN2_UNDEF; }
  if (!tsn2_proto_arg(p)) return TSN2_UNDEF;
  bool r = tsn2_setproto(o, p);
  return tsn2_pend ? TSN2_UNDEF : tsn2_bool(r);
}
TSN2_NATIVE(tsn2_reflect_prevent_ext) {
  TSN2_UNUSED; TsnV o = TSN2_ARG(0);
  if (!tsn2_isobj(o)) { tsn2_throw_type_r("%s", "Reflect.preventExtensions called on non-object"); return TSN2_UNDEF; }
  bool r = tsn2_integrity(o, 0);
  return tsn2_pend ? TSN2_UNDEF : tsn2_bool(r);
}

// ---- Object.prototype.__proto__ ----
TSN2_NATIVE(tsn2_objproto_proto_get) {
  TSN2_UNUSED;
  if (tsn2_nullish(t)) { tsn2_throw_type_r("%s", "Object.prototype.__proto__ called on null or undefined"); return TSN2_UNDEF; }
  TsnV args[1] = { t };
  return tsn2_object_getproto(NULL, TSN2_UNDEF, 1, args);
}
TSN2_NATIVE(tsn2_objproto_proto_set) {
  TSN2_UNUSED; TsnV p = TSN2_ARG(0);
  if (tsn2_nullish(t)) { tsn2_throw_type_r("%s", "Object.prototype.__proto__ called on null or undefined"); return TSN2_UNDEF; }
  if ((!tsn2_isobj(p) && p != TSN2_NULL) || !tsn2_isobj(t)) return TSN2_UNDEF;
  if (!tsn2_setproto(t, p)) tsn2_setproto_failed(t);
  return TSN2_UNDEF;
}

// replace the data property `name` of o (a library function defined earlier) or add it
TSN2_FN void (tsn2_defn_over)(TsnObj2 *o, const char *name, TsnCode2 code) {
  TsnStr2 *k = tsn2_iname(name);
  int j = tsn2_hc_find(o->hc, k);
  if (j < 0) { (tsn2_defn)(o, name, code); return; }
  TsnV *s = tsn2_slot(o, (uint32_t)j);
  *s = tsn2_closure(code, name, 0, NULL); tsn2_wb(s);
}
TSN2_FN TSN2_RCOLD void tsn2_integ_init(void) {
  TsnIC2 ic = {0};
  TsnObj2 *oc = tsn2_o(tsn2_get(tsn2_ov(tsn2_global), tsn2_iname("Object"), &ic));
  tsn2_defn_over(oc, "setPrototypeOf", tsn2_object_setproto);
  tsn2_defn_over(oc, "preventExtensions", tsn2_object_prevent_ext);
  tsn2_defn_over(oc, "seal", tsn2_object_seal);
  tsn2_defn_over(oc, "freeze", tsn2_object_freeze);
  tsn2_defn_over(oc, "isExtensible", tsn2_object_isext);
  tsn2_defn_over(oc, "isSealed", tsn2_object_issealed);
  tsn2_defn_over(oc, "isFrozen", tsn2_object_isfrozen);
  tsn2_defn_over(oc, "create", tsn2_object_create);
  TsnIC2 ic2 = {0};
  TsnV rv = tsn2_get(tsn2_ov(tsn2_global), tsn2_iname("Reflect"), &ic2);
  if (tsn2_isobj(rv)) {
    tsn2_defn_over(tsn2_o(rv), "setPrototypeOf", tsn2_reflect_setproto);
    tsn2_defn_over(tsn2_o(rv), "preventExtensions", tsn2_reflect_prevent_ext);
  }
  TsnV g = tsn2_closure(tsn2_objproto_proto_get, "get __proto__", 0, NULL), s = tsn2_closure(tsn2_objproto_proto_set, "set __proto__", 0, NULL);
  tsn2_obj_addkey_ap(tsn2_object_proto, tsn2_iname("__proto__"), tsn2_acc_new(g, s), TSN2_A_ACC | TSN2_A_NOENUM);
}
#endif
