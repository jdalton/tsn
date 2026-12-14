// tsn2_proxy.h — Proxy and Reflect (docs/design-v2-ir.md §1.5). Included by tsn2_lib.h.
//
// A proxy is an object of kind TSN2_K_PROXY: { hc, s0, target, handler, flags }. Its hidden class is one of two
// program-wide roots (plain / callable) with no keys, so no inline cache ever matches it: every access to a proxy goes to
// the slow path, whose first step dispatches on hc->kind to the trap code here. Prototype-chain walks ([[Get]], [[Set]],
// [[HasProperty]], instanceof) call into the proxy when they meet one, with the original receiver; results found through a
// proxy are never cached (the slow paths only fill an IC for an own data property of an ordinary receiver).
// Revocation sets target and handler to null.
//
// Internal methods implemented: [[Get]], [[Set]], [[HasProperty]], [[OwnPropertyKeys]], [[GetOwnProperty]] (as far as
// enumerability), [[GetPrototypeOf]], [[IsExtensible]], [[Call]], [[Construct]]. [[DefineOwnProperty]], [[Delete]],
// [[SetPrototypeOf]], [[PreventExtensions]] and [[IsExtensible]] are in tsn2_integ_lib.h (with the ordinary versions);
// [[DefineOwnProperty]] and [[Delete]] traps exit as unsupported. Trap invariant violations (which V8 reports
// as TypeErrors) also exit as unsupported.
#ifndef TSN2_PROXY_H
#define TSN2_PROXY_H

typedef struct TsnProxy2 { TsnHC2 *hc; TsnV s0; TsnV target, handler; uint32_t flags; } TsnProxy2;
#define TSN2_PX_CALL 1   // target is callable
#define TSN2_PX_CTOR 2   // target is a constructor
TSN2_VAR TsnHC2 *tsn2_proxy_hc; TSN2_VAR TsnHC2 *tsn2_proxy_hc_fn;

static inline bool tsn2_isproxy(TsnV v) { return tsn2_isobj(v) && tsn2_o(v)->hc->kind == TSN2_K_PROXY; }
TSN2_FN bool tsn2_iscallable(TsnV v) {
  return tsn2_isfn(v) || (tsn2_isproxy(v) && (((TsnProxy2 *)tsn2_o(v))->flags & TSN2_PX_CALL));
}
TSN2_FN bool tsn2_isctor(TsnV v) {
  if (tsn2_isfn(v)) return ((TsnFn2 *)tsn2_o(v))->construct != NULL;
  return tsn2_isproxy(v) && (((TsnProxy2 *)tsn2_o(v))->flags & TSN2_PX_CTOR);
}

// the trap `name` of a live proxy (TSN2_UNDEF: none); a revoked proxy throws like V8
TSN2_FN TsnV tsn2_proxy_trap(TsnProxy2 *p, const char *name) {
  if (p->handler == TSN2_NULL) { tsn2_throw_type_r("Cannot perform '%s' on a proxy that has been revoked", name); return TSN2_UNDEF; }
  TsnV t = tsn2_getk(p->handler, tsn2_iname(name));
  if (tsn2_pend) return TSN2_UNDEF;
  if (t == TSN2_UNDEF || t == TSN2_NULL) return TSN2_UNDEF;
  if (!tsn2_iscallable(t)) return tsn2_unsup("a Proxy trap that is not callable");
  return t;
}
TSN2_FN TsnV tsn2_keyv(TsnStr2 *k) { return tsn2_key_symbol(k) ? tsn2_symv(k) : tsn2_sv(k); }   // (a symbol key reaches a trap as the symbol)
TSN2_FN bool tsn2_samevalue(TsnV a, TsnV b) {
  if (tsn2_isnum(a) && tsn2_isnum(b)) {
    double x = tsn2_d(a), y = tsn2_d(b);
    return x == y ? (x != 0 || signbit(x) == signbit(y)) : (x != x && y != y);
  }
  return tsn2_samevaluezero(a, b);
}

// own data property of an ordinary object (the target side of invariant checks): slot index or -1
TSN2_FN int tsn2_own_data(TsnObj2 *o, TsnStr2 *k) {
  if (o->hc->kind == TSN2_K_PROXY || o->hc->kind == TSN2_K_ARRAY) return -1;
  int j = tsn2_hc_find(o->hc, k);
  return j >= 0 && !(tsn2_hc_attr(o->hc, (uint32_t)j) & TSN2_A_ACC) ? j : -1;
}

// ---- [[Get]] ----
TSN2_FN TsnV tsn2_get_recv(TsnObj2 *q, TsnStr2 *k, TsnV recv);
TSN2_FN TsnV tsn2_proxy_get(TsnObj2 *o, TsnStr2 *k, TsnV recv) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "get");
  if (tsn2_pend) return TSN2_UNDEF;   // (every caller of tsn2_proxy_trap: a revoked proxy or a throwing handler getter)
  if (trap == TSN2_UNDEF) return tsn2_get_recv(tsn2_o(p->target), k, recv);
  TsnV r = tsn2_call(trap, p->handler, 3, (TsnV[]){p->target, tsn2_keyv(k), recv});
  int j = tsn2_own_data(tsn2_o(p->target), k);
  if (j >= 0) {
    TsnObj2 *t = tsn2_o(p->target);
    uint8_t at = tsn2_hc_attr(t->hc, (uint32_t)j);
    if ((at & TSN2_A_RO) && (at & TSN2_A_NOCONF) && !tsn2_samevalue(r, *tsn2_slot(t, (uint32_t)j)))
      return tsn2_unsup("a Proxy 'get' trap invariant violation (TypeError)");
  }
  return r;
}
// target.[[Get]](k, receiver) for any object
TSN2_FN TsnV tsn2_get_recv(TsnObj2 *q, TsnStr2 *k, TsnV recv) {
  if (q->hc->kind == TSN2_K_PROXY) return tsn2_pxh.get(q, k, recv);
  if (recv == tsn2_ov(q)) { TsnIC2 ic = {0}; return tsn2_get_slow(recv, k, &ic); }
  if (q->hc->kind == TSN2_K_ARRAY) {
    TsnArr2 *a = (TsnArr2 *)q;
    int64_t i = tsn2_index_key(k);
    if (i >= 0 && i < a->len && tsn2_arr_get(a, i) != TSN2_HOLE) return tsn2_arr_get(a, i);
    if (k == tsn2_k_length) return tsn2_num(a->len);
  }
  if (q->hc->kind >= TSN2_K_MAP && q->hc->kind != TSN2_K_PROXY) return tsn2_unsup("a Proxy over a Map / Set / Error with a different receiver");
  return tsn2_get_proto(q, k, recv);
}

// ---- [[Set]] ----
TSN2_FN bool tsn2_oset(TsnObj2 *q, TsnStr2 *k, TsnV v, TsnV recv);
TSN2_FN bool tsn2_proxy_set(TsnObj2 *o, TsnStr2 *k, TsnV v, TsnV recv) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "set");
  if (tsn2_pend) return true;   // (true: the strict caller adds no TypeError of its own)
  if (trap == TSN2_UNDEF) return tsn2_oset(tsn2_o(p->target), k, v, recv);
  if (!tsn2_truthy(tsn2_call(trap, p->handler, 4, (TsnV[]){p->target, tsn2_keyv(k), v, recv}))) return false;
  int j = tsn2_own_data(tsn2_o(p->target), k);
  if (j >= 0) {
    TsnObj2 *t = tsn2_o(p->target);
    uint8_t at = tsn2_hc_attr(t->hc, (uint32_t)j);
    if ((at & TSN2_A_RO) && (at & TSN2_A_NOCONF) && !tsn2_samevalue(v, *tsn2_slot(t, (uint32_t)j)))
      tsn2_unsupported("a Proxy 'set' trap invariant violation (TypeError)");
  }
  return true;
}
// the Receiver step of OrdinarySet: CreateDataProperty / update on the receiver
TSN2_FN bool tsn2_put_on_receiver(TsnV recv, TsnStr2 *k, TsnV v) {
  if (!tsn2_isobj(recv)) return false;
  TsnObj2 *r = tsn2_o(recv);
  if (r->hc->kind == TSN2_K_PROXY) {
    TsnProxy2 *p = (TsnProxy2 *)r;
    if (tsn2_proxy_trap(p, "getOwnPropertyDescriptor") != TSN2_UNDEF || (!tsn2_pend && tsn2_proxy_trap(p, "defineProperty") != TSN2_UNDEF))
      tsn2_unsupported("a Proxy receiver with 'getOwnPropertyDescriptor' / 'defineProperty' traps");
    if (tsn2_pend) return true;
    return tsn2_put_on_receiver(p->target, k, v);
  }
  if (r->hc->kind == TSN2_K_ARRAY) {
    TsnArr2 *a = (TsnArr2 *)r;
    int64_t i = tsn2_index_key(k);
    uint32_t at;
    if (i >= 0) { if ((r->hc->oflags & TSN2_HC_INTEG) && tsn2_arr_elem_set_fails(a, (uint32_t)i)) return false; if (i >= a->len) tsn2_arr_setlen_p(a, (uint32_t)i + 1); tsn2_arr_put(a, i, v); return true; }
    if (k == tsn2_k_length) { if ((r->hc->oflags & TSN2_HC_INTEG) && tsn2_arr_len_set_fails(a, (uint32_t)tsn2_tonum(v), &at)) return false; tsn2_arr_setlen_p(a, (uint32_t)tsn2_tonum(v)); return true; }
  } else if (r->hc->kind == TSN2_K_FUNC && k == tsn2_k_prototype) tsn2_fn_lazy(tsn2_ov(r));
  int j = tsn2_hc_find(r->hc, k);
  if (j >= 0) {
    uint8_t at = tsn2_hc_attr(r->hc, (uint32_t)j);
    if (at & (TSN2_A_ACC | TSN2_A_RO)) { tsn2_gwatch(r, k); return false; }
    tsn2_kind_w(r, (uint32_t)j, v);
    *tsn2_slot(r, (uint32_t)j) = v; tsn2_wb(tsn2_slot(r, (uint32_t)j));
    return true;
  }
  if ((r->hc->oflags & TSN2_HC_NOEXT) && !tsn2_key_private(k)) return false;
  tsn2_obj_addkey_p(r, k, v);
  return true;
}
// OrdinarySet(q, k, v, receiver) with proxies on the chain; false where strict mode throws
TSN2_FN bool tsn2_oset(TsnObj2 *q, TsnStr2 *k, TsnV v, TsnV recv) {
  for (; q; q = q->hc->proto) {
    if (q->hc->kind == TSN2_K_PROXY) return tsn2_pxh.set(q, k, v, recv);
    if (q->hc->kind == TSN2_K_ARRAY) {
      TsnArr2 *a = (TsnArr2 *)q;
      int64_t i = tsn2_index_key(k);
      if ((i >= 0 && i < a->len && tsn2_arr_get(a, i) != TSN2_HOLE) || k == tsn2_k_length) break;
    } else if (q->hc->kind == TSN2_K_FUNC && k == tsn2_k_prototype) tsn2_fn_lazy(tsn2_ov(q));
    int j = tsn2_hc_find(q->hc, k);
    if (j < 0) continue;
    uint8_t at = tsn2_hc_attr(q->hc, (uint32_t)j);
    if (at & TSN2_A_ACC) {
      TsnAcc2 *ac = tsn2_acc(*tsn2_slot(q, (uint32_t)j));
      if (ac->set == TSN2_UNDEF) return false;
      tsn2_call(ac->set, recv, 1, &v);
      return true;
    }
    if (at & TSN2_A_RO) {
      // (a pinned property, tsn2_gwatch.h: read-only only for its own object, writable for those that inherit it)
      if (!(at & TSN2_A_WATCH) || (tsn2_isobj(recv) && tsn2_o(recv) == q) || q == tsn2_global) { tsn2_gwatch(q, k); return false; }
    }
    break;
  }
  return tsn2_put_on_receiver(recv, k, v);
}
// a proxy met by the ordinary [[Set]] (as the receiver or on its chain): strict mode throws on false
TSN2_FN void tsn2_proxy_set_strict(TsnObj2 *o, TsnStr2 *k, TsnV v, TsnV recv) {
  if (tsn2_proxy_set(o, k, v, recv) || tsn2_pend) return;
  bool trap = tsn2_proxy_trap((TsnProxy2 *)o, "set") != TSN2_UNDEF;
  if (tsn2_pend) return;
  if (trap) { tsn2_throw_type_r("'set' on proxy: trap returned falsish for property '%s'", tsn2_str_cstr(k)); return; }
  tsn2_set_failed(recv, k);
}

// ---- [[HasProperty]] ----
TSN2_FN bool tsn2_proxy_has(TsnObj2 *o, TsnStr2 *k) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "has");
  if (tsn2_pend) return false;
  if (trap == TSN2_UNDEF) return tsn2_has(p->target, tsn2_keyv(k));
  bool r = tsn2_truthy(tsn2_call(trap, p->handler, 2, (TsnV[]){p->target, tsn2_keyv(k)}));
  if (!r) {
    TsnObj2 *t = tsn2_o(p->target);
    int j = t->hc->kind == TSN2_K_PROXY ? -1 : tsn2_hc_find(t->hc, k);
    if (j >= 0 && (tsn2_hc_attr(t->hc, (uint32_t)j) & TSN2_A_NOCONF)) tsn2_unsupported("a Proxy 'has' trap invariant violation (TypeError)");
  }
  return r;
}

// ---- [[GetPrototypeOf]] / [[IsExtensible]] ----
TSN2_FN TsnV tsn2_getproto_of(TsnV v);
TSN2_FN TsnV tsn2_genfn_proto(bool async);   // tsn2_iter_lib.h
TSN2_FN TsnV tsn2_proxy_getproto(TsnObj2 *o) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "getPrototypeOf");
  if (tsn2_pend) return TSN2_NULL;
  if (trap == TSN2_UNDEF) return tsn2_getproto_of(p->target);
  TsnV r = tsn2_call(trap, p->handler, 1, &p->target);
  if (tsn2_pend) return TSN2_NULL;
  if (!tsn2_isobj(r) && r != TSN2_NULL) { tsn2_throw_type_r("%s", "'getPrototypeOf' on proxy: trap returned neither object nor null"); return TSN2_NULL; }
  return r;
}
TSN2_FN TsnV tsn2_getproto_of(TsnV v) {
  TsnObj2 *o = tsn2_o(v);
  if (o->hc->kind == TSN2_K_PROXY) return tsn2_pxh.getproto(o);
  // a generator function: %GeneratorFunction.prototype% / %AsyncGeneratorFunction.prototype%, whose `prototype` is the
  // generators' prototype (whatwg-url takes %AsyncIteratorPrototype% from there). The function objects themselves keep
  // Function.prototype as their class's prototype: only this reflective read tells them apart.
  if (o->hc->kind == TSN2_K_FUNC && (((TsnFn2 *)o)->flags & TSN2_FN_GEN) && o->hc->proto == tsn2_function_proto) return tsn2_genfn_proto((((TsnFn2 *)o)->flags & TSN2_FN_AGEN) != 0);
  return o->hc->proto ? tsn2_ov(o->hc->proto) : TSN2_NULL;
}
TSN2_FN bool tsn2_is_extensible(TsnV v) { return tsn2_is_extensible_o(tsn2_o(v)); }   // tsn2_integ.h (module namespaces too)

// ---- [[OwnPropertyKeys]] / [[GetOwnProperty]] ----
// own string keys of an ordinary object in property order, as a new array
TSN2_FN TsnV tsn2_ord_own_keys(TsnObj2 *o) {
  if (o->hc->kind == TSN2_K_FUNC || o->hc->kind == TSN2_K_ERROR) return tsn2_special_own_keys(tsn2_ov(o));
  TsnV r = tsn2_new_arr(0, NULL);
  if (o->hc->kind == TSN2_K_ARRAY) {
    TsnArr2 *a = (TsnArr2 *)o;
    for (uint32_t i = 0; i < a->len; i++) if (tsn2_arr_get(a, i) != TSN2_HOLE) tsn2_arr_push1(r, tsn2_idxstr(i));
  }
  uint32_t n; uint32_t *ord = tsn2_own_order(o, false, &n);
  for (uint32_t j = 0; j < n; j++) tsn2_arr_push1(r, tsn2_sv(o->hc->keys[ord[j]]));
  free(ord);
  if (o->hc->kind == TSN2_K_ARRAY) {
    // V8: indices, then "length", then the other keys
    TsnArr2 *ra = (TsnArr2 *)tsn2_o(r);
    uint32_t ni = 0; while (ni < ra->len && tsn2_index_key(tsn2_s(tsn2_arr_get(ra, ni))) >= 0) ni++;
    tsn2_arr_setlen_p(ra, ra->len + 1);
    memmove(tsn2_arr_els_v(ra) + ni + 1, tsn2_arr_els_v(ra) + ni, sizeof(TsnV) * (ra->len - 1 - ni));
    tsn2_arr_put(ra, ni, tsn2_sv(tsn2_k_length));
    tsn2_wb_range(tsn2_arr_els_v(ra), ra->len);
  }
  if (__builtin_expect(tsn2_v8k_maybe(o), 0)) return tsn2_v8_order(o, r);   // a built-in object: V8's order (tsn2_ownkeys.h)
  return r;
}
TSN2_FN TsnV tsn2_own_keys(TsnV v);
// The ownKeys trap's list: strings and symbols (the usual trap is `ownKeys(t) { return Reflect.ownKeys(t) }`: vue, mobx,
// immer). syms: with the symbols (Reflect.ownKeys, spread); else the string keys only.
TSN2_FN TsnV tsn2_proxy_own_keys_x(TsnObj2 *o, bool syms) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "ownKeys");
  if (tsn2_pend) return tsn2_new_arr(0, NULL);
  if (trap == TSN2_UNDEF) return tsn2_own_keys(p->target);
  TsnV r = tsn2_call(trap, p->handler, 1, &p->target);
  if (tsn2_pend) return tsn2_new_arr(0, NULL);
  if (!tsn2_isobj(r)) { tsn2_throw_type_r("%s", "CreateListFromArrayLike called on non-object"); return tsn2_new_arr(0, NULL); }
  if (!tsn2_isarr(r)) return tsn2_unsup("a Proxy 'ownKeys' trap returning a non-array"), tsn2_new_arr(0, NULL);
  TsnArr2 *a = (TsnArr2 *)tsn2_o(r);
  for (uint32_t i = 0; i < a->len; i++) {
    TsnV x = tsn2_arr_get(a, i);
    if (!tsn2_isstr(x) && !tsn2_issym(x)) { tsn2_raise_type_v("", x, " is not a valid property name", false); return tsn2_new_arr(0, NULL); }
    for (uint32_t j = 0; j < i; j++) {
      TsnV y = tsn2_arr_get(a, j);
      if (tsn2_isstr(x) ? tsn2_isstr(y) && tsn2_str_eq(tsn2_s(x), tsn2_s(y)) : x == y) { tsn2_throw_type_r("'ownKeys' on proxy: trap returned duplicate entries%s", ""); return tsn2_new_arr(0, NULL); }
    }
  }
  // invariants: every non-configurable own key of the target must be listed (V8 TypeError otherwise)
  TsnObj2 *t = tsn2_o(p->target);
  if (t->hc->kind != TSN2_K_PROXY)
    for (uint32_t i = 0; i < t->hc->nkeys; i++) {
      if (!(tsn2_hc_attr(t->hc, i) & TSN2_A_NOCONF) || tsn2_key_private(t->hc->keys[i])) continue;
      bool found = false, ks = tsn2_key_symbol(t->hc->keys[i]);
      for (uint32_t j = 0; j < a->len && !found; j++) {
        TsnV y = tsn2_arr_get(a, j);
        found = ks ? tsn2_issym(y) && tsn2_sym(y) == t->hc->keys[i] : tsn2_isstr(y) && tsn2_str_eq(tsn2_s(y), t->hc->keys[i]);
      }
      if (!found) return tsn2_unsup("a Proxy 'ownKeys' trap invariant violation (TypeError)"), tsn2_new_arr(0, NULL);
    }
  TsnV out = tsn2_new_arr(0, NULL);
  for (uint32_t i = 0; i < ((TsnArr2 *)tsn2_o(r))->len; i++) { TsnV x = tsn2_arr_get((TsnArr2 *)tsn2_o(r), i); if (syms || tsn2_isstr(x)) tsn2_arr_push1(out, x); }
  return out;
}
TSN2_FN TsnV tsn2_proxy_own_keys(TsnObj2 *o) { return tsn2_proxy_own_keys_x(o, false); }
// [[OwnPropertyKeys]] (string keys) of any object, as a new array
TSN2_FN TsnV tsn2_own_keys(TsnV v) {
  TsnObj2 *o = tsn2_o(v);
  if (o->hc->kind == TSN2_K_MODNS) return tsn2_modns_own_keys(o);
  return o->hc->kind == TSN2_K_PROXY ? tsn2_pxh.own_keys_x(o, false) : tsn2_ord_own_keys(o);
}
// A proxy's [[GetOwnProperty]] through its getOwnPropertyDescriptor trap (ECMA-262 10.5.5): undefined, or the trap's
// descriptor completed (ToPropertyDescriptor, CompletePropertyDescriptor) as a new object. The invariants against the
// target (steps 9-17: a handler that reports a non-configurable property the target does not have, or hides one it has)
// are not checked: such a handler gets no TypeError here.
TSN2_FN TsnV tsn2_proxy_trap_desc(TsnProxy2 *p, TsnV trap, TsnStr2 *k) {
  static TsnStr2 *n[6];
  if (!n[0]) { n[0] = tsn2_iname("value"); n[1] = tsn2_iname("writable"); n[2] = tsn2_iname("get"); n[3] = tsn2_iname("set"); n[4] = tsn2_iname("enumerable"); n[5] = tsn2_iname("configurable"); }
  TsnV d = tsn2_call(trap, p->handler, 2, (TsnV[]){p->target, tsn2_keyv(k)});
  if (tsn2_pend || d == TSN2_UNDEF) return TSN2_UNDEF;
  if (!tsn2_isobj(d)) { tsn2_throw_type_r("'getOwnPropertyDescriptor' on proxy: trap returned neither object nor undefined for property '%s'", tsn2_str_cstr(k)); return TSN2_UNDEF; }
  TsnV x[6]; bool has[6];
  for (int i = 0; i < 6; i++) {
    has[i] = tsn2_has(d, tsn2_sv(n[i])); if (tsn2_pend) return TSN2_UNDEF;
    x[i] = has[i] ? tsn2_getk(d, n[i]) : TSN2_UNDEF; if (tsn2_pend) return TSN2_UNDEF;
  }
  if ((has[2] || has[3]) && (has[0] || has[1])) { tsn2_throw_type_r("%s", "Invalid property descriptor. Cannot both specify accessors and a value or writable attribute"); return TSN2_UNDEF; }
  TsnObj2 *r = tsn2_new_plain(4);
  if (has[2] || has[3]) { tsn2_obj_addkey_p(r, n[2], x[2]); tsn2_obj_addkey_p(r, n[3], x[3]); }
  else { tsn2_obj_addkey_p(r, n[0], x[0]); tsn2_obj_addkey_p(r, n[1], tsn2_bool(tsn2_truthy(x[1]))); }
  tsn2_obj_addkey_p(r, n[4], tsn2_bool(tsn2_truthy(x[4])));
  tsn2_obj_addkey_p(r, n[5], tsn2_bool(tsn2_truthy(x[5])));
  return tsn2_ov(r);
}
// [[GetOwnProperty]] reduced to what the callers need: 0 absent, 1 present non-enumerable, 2 present enumerable
TSN2_FN int tsn2_own_prop_enum(TsnV v, TsnStr2 *k);
TSN2_FN int tsn2_proxy_own_prop_enum(TsnObj2 *o, TsnStr2 *k) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "getOwnPropertyDescriptor");
  if (tsn2_pend) return 0;
  if (trap == TSN2_UNDEF) return tsn2_own_prop_enum(p->target, k);
  TsnV d = tsn2_proxy_trap_desc(p, trap, k);
  if (tsn2_pend || !tsn2_isobj(d)) return 0;
  return tsn2_truthy(tsn2_getc(d, "enumerable")) ? 2 : 1;
}
TSN2_FN int tsn2_own_prop_enum(TsnV v, TsnStr2 *k) {
  TsnObj2 *o = tsn2_o(v);
  if (o->hc->kind == TSN2_K_PROXY) return tsn2_pxh.own_prop_enum(o, k);
  if (o->hc->kind == TSN2_K_MODNS) return tsn2_modns_has(v, k) ? 2 : 0;
  if (o->hc->kind == TSN2_K_ARRAY) {
    TsnArr2 *a = (TsnArr2 *)o;
    int64_t i = tsn2_index_key(k);
    if (i >= 0) return i < a->len && tsn2_arr_get(a, i) != TSN2_HOLE ? 2 : 0;
    if (k == tsn2_k_length) return 1;
  }
  int j = tsn2_hc_find(o->hc, k);
  if (j < 0) return 0;
  return tsn2_hc_attr(o->hc, (uint32_t)j) & TSN2_A_NOENUM ? 1 : 2;
}
// EnumerableOwnProperties for a proxy (Object.keys / values / entries)
TSN2_FN TsnV tsn2_proxy_enum_own(TsnV v, int kind) {
  TsnV keys = tsn2_own_keys(v), r = tsn2_new_arr(0, NULL);
  TsnArr2 *ka = (TsnArr2 *)tsn2_o(keys);
  for (uint32_t i = 0; i < ka->len; i++) {
    TsnStr2 *k = tsn2_intern_str(tsn2_s(tsn2_arr_get(ka, i)));
    if (tsn2_own_prop_enum(v, k) != 2) continue;
    if (kind == 0) { tsn2_arr_push1(r, tsn2_sv(k)); continue; }
    TsnV x = tsn2_proxy_get(tsn2_o(v), k, v);
    tsn2_arr_push1(r, kind == 1 ? x : tsn2_new_arr(2, (TsnV[]){tsn2_sv(k), x}));
  }
  return r;
}

// ---- [[Delete]] ----
TSN2_FN bool tsn2_delete_b(TsnV v, TsnStr2 *k);
TSN2_FN bool tsn2_proxy_delete(TsnObj2 *o, TsnStr2 *k) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "deleteProperty");
  if (tsn2_pend) return true;
  if (trap == TSN2_UNDEF) return tsn2_delete_b(p->target, k);
  bool r = tsn2_truthy(tsn2_call(trap, p->handler, 2, (TsnV[]){p->target, tsn2_keyv(k)}));
  if (r) {
    TsnObj2 *t = tsn2_o(p->target);
    int j = t->hc->kind == TSN2_K_PROXY ? -1 : tsn2_hc_find(t->hc, k);
    if (j >= 0 && (tsn2_hc_attr(t->hc, (uint32_t)j) & TSN2_A_NOCONF)) tsn2_unsupported("a Proxy 'deleteProperty' trap invariant violation (TypeError)");
  }
  return r;
}
// [[Delete]] for any object: false where strict mode throws
TSN2_FN bool tsn2_delete_b(TsnV v, TsnStr2 *k) {
  TsnObj2 *o = tsn2_o(v);
  if (o->hc->kind == TSN2_K_PROXY) return tsn2_pxh.del(o, k);
  if (o->hc->kind == TSN2_K_MODNS) return !tsn2_modns_has(v, k);
  if (o->hc->kind == TSN2_K_ARRAY && k == tsn2_k_length) return false;
  if (o->hc->kind == TSN2_K_ARRAY && (o->hc->oflags & TSN2_HC_INTEG)) {   // a non-configurable element
    TsnArr2 *a = (TsnArr2 *)o; int64_t i = tsn2_index_key(k);
    if (i >= 0 && i < a->len && tsn2_arr_get(a, i) != TSN2_HOLE && (tsn2_arr_eattr(a, (uint32_t)i) & TSN2_A_NOCONF)) return false;
  }
  int j = tsn2_hc_find(o->hc, k);
  if (j >= 0 && (tsn2_hc_attr(o->hc, (uint32_t)j) & TSN2_A_NOCONF)) return false;
  tsn2_delete(v, tsn2_sv(k));
  return true;
}
TSN2_FN void tsn2_proxy_delete_strict(TsnObj2 *o, TsnStr2 *k) {
  if (tsn2_proxy_delete(o, k) || tsn2_pend) return;
  bool trap = tsn2_proxy_trap((TsnProxy2 *)o, "deleteProperty") != TSN2_UNDEF;
  if (tsn2_pend) return;
  if (trap) { tsn2_throw_type_r("'deleteProperty' on proxy: trap returned falsish for property '%s'", tsn2_str_cstr(k)); return; }
  tsn2_unsupported("delete of a non-configurable property through a Proxy (TypeError)");
}

// ---- [[Call]] / [[Construct]] ----
TSN2_FN TsnV tsn2_proxy_call(TsnObj2 *o, TsnV this_, int argc, const TsnV *argv) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  if (!(p->flags & TSN2_PX_CALL)) tsn2_not_fn(tsn2_ov(o));
  TsnV trap = tsn2_proxy_trap(p, "apply");
  if (tsn2_pend) return TSN2_UNDEF;
  if (trap == TSN2_UNDEF) return tsn2_call(p->target, this_, argc, argv);
  return tsn2_call(trap, p->handler, 3, (TsnV[]){p->target, this_, tsn2_new_arr((uint32_t)argc, argv)});
}
TSN2_FN TsnV tsn2_proxy_construct(TsnObj2 *o, int argc, const TsnV *argv, TsnV nt) {
  TsnProxy2 *p = (TsnProxy2 *)o;
  TsnV trap = tsn2_proxy_trap(p, "construct");
  if (tsn2_pend) return TSN2_UNDEF;
  if (trap == TSN2_UNDEF) return tsn2_construct(p->target, argc, argv, nt, tsn2_s(tsn2_cs("target")));
  TsnV r = tsn2_call(trap, p->handler, 3, (TsnV[]){p->target, tsn2_new_arr((uint32_t)argc, argv), nt});
  if (tsn2_pend) return TSN2_UNDEF;
  if (!tsn2_isobj(r)) { tsn2_raise_type_v("'construct' on proxy: trap returned non-object ('", r, "')", false); return TSN2_UNDEF; }
  return r;
}

// IsArray: a proxy answers for its target
TSN2_FN bool tsn2_isarray_spec(TsnV v) {
  while (tsn2_isproxy(v)) {
    TsnProxy2 *p = (TsnProxy2 *)tsn2_o(v);
    if (p->handler == TSN2_NULL) { tsn2_throw_type_r("%s", "Cannot perform 'IsArray' on a proxy that has been revoked"); return false; }
    v = p->target;
  }
  return tsn2_isarr(v) || (tsn2_isobj(v) && tsn2_o(v) == tsn2_array_proto);   // Array.prototype is an (empty) array
}

// ---- Proxy ----
TSN2_FN TsnV tsn2_proxy_new(TsnV target, TsnV handler) {
  if (!tsn2_isobj(target) || !tsn2_isobj(handler)) { tsn2_throw_type_r("%s", "Cannot create proxy with a non-object as target or handler"); return TSN2_UNDEF; }
  uint32_t fl = (tsn2_iscallable(target) ? TSN2_PX_CALL : 0) | (tsn2_isctor(target) ? TSN2_PX_CTOR : 0);
  TsnProxy2 *p = (TsnProxy2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof(TsnProxy2));
  p->hc = fl & TSN2_PX_CALL ? tsn2_proxy_hc_fn : tsn2_proxy_hc; p->s0 = TSN2_UNDEF;
  p->target = target; p->handler = handler; p->flags = fl;
  return tsn2_ov((TsnObj2 *)p);
}
TSN2_NATIVE(tsn2_proxy_callf) { TSN2_UNUSED; tsn2_throw_type_r("%s", "Constructor Proxy requires 'new'"); return TSN2_UNDEF; }
TSN2_FN TsnV tsn2_proxy_ctor(struct TsnFn2 *self, int argc, const TsnV *argv, TsnV nt) {
  (void)self; (void)nt;
  return tsn2_proxy_new(argc > 0 ? argv[0] : TSN2_UNDEF, argc > 1 ? argv[1] : TSN2_UNDEF);
}
TSN2_NATIVE(tsn2_proxy_revoke) {
  TSN2_UNUSED;
  TsnV pv = self_->env[0];
  if (pv != TSN2_NULL) {
    TsnProxy2 *p = (TsnProxy2 *)tsn2_o(pv);
    p->target = TSN2_NULL; p->handler = TSN2_NULL;
    self_->env[0] = TSN2_NULL;
  }
  return TSN2_UNDEF;
}
TSN2_NATIVE(tsn2_proxy_revocable) {
  TSN2_UNUSED;
  TsnV px = tsn2_proxy_new(TSN2_ARG(0), TSN2_ARG(1));
  TsnObj2 *r = tsn2_new_plain(2);
  tsn2_obj_addkey_p(r, tsn2_iname("proxy"), px);
  tsn2_obj_addkey_p(r, tsn2_iname("revoke"), tsn2_closure_v(tsn2_proxy_revoke, "", 1, &px));
  return tsn2_ov(r);
}

// ---- Reflect: the internal methods, exposed ----
TSN2_FN TsnObj2 *tsn2_reflect_target(TsnV v, const char *fn) {
  if (!tsn2_isobj(v)) { tsn2_throw_type_r("Reflect.%s called on non-object", fn); return NULL; }   // (callers return at NULL)
  return tsn2_o(v);
}
TSN2_NATIVE(tsn2_reflect_get) {
  TSN2_UNUSED; TsnObj2 *o = tsn2_reflect_target(TSN2_ARG(0), "get"); if (!o) return TSN2_UNDEF;
  return tsn2_get_recv(o, tsn2_key(TSN2_ARG(1)), argc > 2 ? argv[2] : tsn2_ov(o));
}
TSN2_NATIVE(tsn2_reflect_set) {
  TSN2_UNUSED; TsnObj2 *o = tsn2_reflect_target(TSN2_ARG(0), "set"); if (!o) return TSN2_UNDEF;
  return tsn2_bool(tsn2_oset(o, tsn2_key(TSN2_ARG(1)), TSN2_ARG(2), argc > 3 ? argv[3] : tsn2_ov(o)));
}
TSN2_NATIVE(tsn2_reflect_has) {
  TSN2_UNUSED; TsnObj2 *o = tsn2_reflect_target(TSN2_ARG(0), "has"); if (!o) return TSN2_UNDEF;
  return tsn2_bool(tsn2_has(tsn2_ov(o), TSN2_ARG(1)));
}
TSN2_NATIVE(tsn2_reflect_ownkeys) {
  TSN2_UNUSED; TsnObj2 *o = tsn2_reflect_target(TSN2_ARG(0), "ownKeys");
  if (!o) return TSN2_UNDEF;
  for (; o->hc->kind == TSN2_K_PROXY; o = tsn2_o(((TsnProxy2 *)o)->target)) {   // the first ownKeys trap gives the list, symbols too
    bool trap = tsn2_proxy_trap((TsnProxy2 *)o, "ownKeys") != TSN2_UNDEF;
    if (tsn2_pend) return TSN2_UNDEF;
    if (trap) return tsn2_proxy_own_keys_x(o, true);
  }
  TsnV r = tsn2_own_keys(tsn2_ov(o));
  if (o->hc->kind == TSN2_K_MODNS) return tsn2_unsup("Reflect.ownKeys of a module namespace object (Symbol.toStringTag)");
  for (uint32_t i = 0; i < o->hc->nkeys; i++) if (tsn2_key_symbol(o->hc->keys[i])) tsn2_arr_push1(r, tsn2_symv(o->hc->keys[i]));
  return r;
}
TSN2_NATIVE(tsn2_reflect_getproto) {
  TSN2_UNUSED; TsnObj2 *o = tsn2_reflect_target(TSN2_ARG(0), "getPrototypeOf"); if (!o) return TSN2_UNDEF;
  return tsn2_getproto_of(tsn2_ov(o));
}
TSN2_NATIVE(tsn2_reflect_isext) {
  TSN2_UNUSED; TsnObj2 *o = tsn2_reflect_target(TSN2_ARG(0), "isExtensible"); if (!o) return TSN2_UNDEF;
  return tsn2_bool(tsn2_is_extensible(tsn2_ov(o)));
}
TSN2_NATIVE(tsn2_reflect_apply) {
  TSN2_UNUSED; TsnV f = TSN2_ARG(0), args = TSN2_ARG(2);
  if (!tsn2_fn_this_check(f, "apply")) return TSN2_UNDEF;
  if (!tsn2_isobj(args)) { tsn2_throw_type_r("%s", "CreateListFromArrayLike called on non-object"); return TSN2_UNDEF; }
  TsnV a[2] = { TSN2_ARG(1), args };
  return tsn2_fnproto_apply(NULL, f, 2, a);
}
// "<value> is not a constructor" (V8: a function by its source text, another object as #<Object>), catchable
TSN2_FN void tsn2_not_ctor(TsnV v) {
  if (tsn2_iscallable(v) && tsn2_isfn(v)) { TsnBuf2 b = {0}; tsn2_str_utf8out(&b, tsn2_s(tsn2_tostr(v))); tsn2_bputs(&b, " is not a constructor"); tsn2_bput(&b, "", 1); tsn2_raise(1, b.p); free(b.p); return; }
  tsn2_raise_type_v("", v, " is not a constructor", false);
}
TSN2_NATIVE(tsn2_reflect_construct) {
  TSN2_UNUSED; TsnV f = TSN2_ARG(0), args = TSN2_ARG(1), nt = argc > 2 ? argv[2] : f;
  if (!tsn2_isctor(f)) { tsn2_not_ctor(f); return TSN2_UNDEF; }
  if (!tsn2_isctor(nt)) { tsn2_not_ctor(nt); return TSN2_UNDEF; }
  if (!tsn2_isarr(args)) {   // CreateListFromArrayLike: the `arguments` object (Babel's _construct), any array-like
    if (!tsn2_isobj(args)) { tsn2_throw_type_r("%s", "CreateListFromArrayLike called on non-object"); return TSN2_UNDEF; }
    TsnArr2 *al = tsn2_this_arr_ro(args); if (!al) return TSN2_UNDEF;
    args = tsn2_ov((TsnObj2 *)al);
  }
  TsnArr2 *a = (TsnArr2 *)tsn2_o(args);
  return tsn2_construct(f, (int)a->len, tsn2_arr_els_v(a), nt, tsn2_s(tsn2_cs("target")));
}
TSN2_NATIVE(tsn2_reflect_delete) {
  TSN2_UNUSED; TsnObj2 *o = tsn2_reflect_target(TSN2_ARG(0), "deleteProperty"); if (!o) return TSN2_UNDEF;
  return tsn2_bool(tsn2_delete_b(tsn2_ov(o), tsn2_key(TSN2_ARG(1))));
}
TSN2_NATIVE(tsn2_reflect_unsup) {
  TSN2_UNUSED;
  char m[96]; snprintf(m, sizeof m, "Reflect.%s", self_->name); return tsn2_unsup(m);
  return TSN2_UNDEF;
}
// FromPropertyDescriptor([[GetOwnProperty]](o, k)) — undefined when absent
TSN2_FNS TsnV tsn2_own_desc(TsnV v, TsnStr2 *k) {
  TsnObj2 *o = tsn2_o(v);
  static TsnStr2 *kv, *kw, *ke, *kc, *kg, *ks;
  if (!kv) { kv = tsn2_iname("value"); kw = tsn2_iname("writable"); ke = tsn2_iname("enumerable"); kc = tsn2_iname("configurable"); kg = tsn2_iname("get"); ks = tsn2_iname("set"); }
  if (o->hc->kind == TSN2_K_PROXY) {
    TsnProxy2 *p = (TsnProxy2 *)o;
    TsnV trap = tsn2_proxy_trap(p, "getOwnPropertyDescriptor");
    if (tsn2_pend) return TSN2_UNDEF;
    if (trap != TSN2_UNDEF) return tsn2_proxy_trap_desc(p, trap, k);
    return tsn2_own_desc(p->target, k);
  }
  if (tsn2_key_private(k)) return TSN2_UNDEF;
  TsnObj2 *d = tsn2_new_plain(4);
  if (o->hc->kind == TSN2_K_BYTES) { int r = tsn2_bytes_has(o, k); if (r == 0) return TSN2_UNDEF; if (r == 1) { TsnV x = TSN2_UNDEF; tsn2_bytes_get(o, tsn2_index_key(k), &x); tsn2_obj_addkey_p(d, kv, x); tsn2_obj_addkey_p(d, kw, TSN2_TRUE); tsn2_obj_addkey_p(d, ke, TSN2_TRUE); tsn2_obj_addkey_p(d, kc, TSN2_TRUE); return tsn2_ov(d); } }   // typed array elements
  if (o->hc->kind == TSN2_K_ARRAY) {
    TsnArr2 *a = (TsnArr2 *)o;
    int64_t i = tsn2_index_key(k);
    if (i >= 0) {
      if (i >= a->len || tsn2_arr_get(a, i) == TSN2_HOLE) return TSN2_UNDEF;
      uint8_t x = tsn2_arr_eattr(a, (uint32_t)i);
      tsn2_obj_addkey_p(d, kv, tsn2_arr_get(a, i)); tsn2_obj_addkey_p(d, kw, tsn2_bool(!(x & TSN2_A_RO))); tsn2_obj_addkey_p(d, ke, TSN2_TRUE); tsn2_obj_addkey_p(d, kc, tsn2_bool(!(x & TSN2_A_NOCONF)));
      return tsn2_ov(d);
    }
    if (k == tsn2_k_length) {
      tsn2_obj_addkey_p(d, kv, tsn2_num(a->len)); tsn2_obj_addkey_p(d, kw, tsn2_bool(!(o->hc->oflags & TSN2_HC_FROZEN) && !tsn2_arr_lenro(a))); tsn2_obj_addkey_p(d, ke, TSN2_FALSE); tsn2_obj_addkey_p(d, kc, TSN2_FALSE);
      return tsn2_ov(d);
    }
  }
  if (o->hc->kind == TSN2_K_FUNC) {
    if (k == tsn2_k_prototype) tsn2_fn_lazy(tsn2_ov(o));
    if ((k == tsn2_k_name || k == tsn2_k_length) && tsn2_hc_find(o->hc, k) < 0) return tsn2_fn_virtual_desc(o, k);
  }
  int j = tsn2_hc_find(o->hc, k);
  if (j < 0 && o->hc->kind == TSN2_K_ERROR && k == tsn2_k_stack) {
    TsnV g, st; tsn2_err_stack_fns(&g, &st);
    tsn2_obj_addkey_p(d, kg, g); tsn2_obj_addkey_p(d, ks, st); tsn2_obj_addkey_p(d, ke, TSN2_FALSE); tsn2_obj_addkey_p(d, kc, TSN2_TRUE);
    return tsn2_ov(d);
  }
  if (j < 0 && tsn2_fn_sloppy_key(o, k)) {
    tsn2_obj_addkey_p(d, kv, TSN2_NULL); tsn2_obj_addkey_p(d, kw, TSN2_FALSE); tsn2_obj_addkey_p(d, ke, TSN2_FALSE); tsn2_obj_addkey_p(d, kc, TSN2_FALSE);
    return tsn2_ov(d);
  }
  if (j < 0) return TSN2_UNDEF;
  uint8_t at = tsn2_hc_attr(o->hc, (uint32_t)j);
  TsnV x = *tsn2_slot(o, (uint32_t)j);
  if ((at & TSN2_A_ACC) && !tsn2_is_mapped_arg(o, x)) { tsn2_obj_addkey_p(d, kg, tsn2_acc(x)->get); tsn2_obj_addkey_p(d, ks, tsn2_acc(x)->set); }
  else {
    if (at & TSN2_A_ACC) { x = tsn2_call(tsn2_acc(x)->get, TSN2_UNDEF, 0, NULL); at &= (uint8_t)~TSN2_A_ACC; }
    tsn2_obj_addkey_p(d, kv, x); tsn2_obj_addkey_p(d, kw, tsn2_bool(!(at & TSN2_A_RO) || (at & TSN2_A_WATCH)));
  }
  tsn2_obj_addkey_p(d, ke, tsn2_bool(!(at & TSN2_A_NOENUM)));
  tsn2_obj_addkey_p(d, kc, tsn2_bool(!(at & TSN2_A_NOCONF)));
  return tsn2_ov(d);
}
TSN2_NATIVE(tsn2_object_gopd) {
  TSN2_UNUSED; TsnV v = TSN2_ARG(0);
  if (tsn2_nullish(v)) { tsn2_throw_type_r("%s", "Cannot convert undefined or null to object"); return TSN2_UNDEF; }
  if (!tsn2_isobj(v)) return tsn2_unsup("Object.getOwnPropertyDescriptor of a primitive");
  return tsn2_own_desc(v, tsn2_key(TSN2_ARG(1)));
}
TSN2_NATIVE(tsn2_reflect_gopd) {
  TSN2_UNUSED; TsnObj2 *o = tsn2_reflect_target(TSN2_ARG(0), "getOwnPropertyDescriptor"); if (!o) return TSN2_UNDEF;
  return tsn2_own_desc(tsn2_ov(o), tsn2_key(TSN2_ARG(1)));
}
TSN2_NATIVE(tsn2_object_hasown) {
  TSN2_UNUSED;
  if (__builtin_expect(argc >= 2 && tsn2_isobj(argv[0]) && tsn2_isstr(argv[1]), 1)) {
    TsnObj2 *o = tsn2_o(argv[0]);
    TsnHC2 *h = o->hc;
    if (__builtin_expect(h->kind == TSN2_K_PLAIN, 1)) {
      if (h->nkeys == 0) return TSN2_FALSE;
      TsnStr2 *s = tsn2_s(argv[1]);
      TsnStr2 *k = __builtin_expect(s->interned != 0, 1) ? s : tsn2_intern_cached(s);
      if (__builtin_expect(!k, 0)) k = tsn2_intern_str(s);
      int j = __builtin_expect((h->oflags & TSN2_HC_DICT) == 0, 1) ? tsn2_hc_find(h, k) : tsn2_dict_find(h, k);
      if (j < 0) return TSN2_FALSE;
      if (__builtin_expect(!(h->oflags & TSN2_HC_DICT) && !(tsn2_hc_attr(h, (uint32_t)j) & TSN2_A_ACC), 1)) {
        tsn2_has_last.k = k; tsn2_has_last.h = h;
        tsn2_has_last.off = (h->nkeys <= h->cap || (uint32_t)j < h->cap - 1) ? (uint32_t)(offsetof(TsnObj2, s) + sizeof(TsnV) * (uint32_t)j) : 0;
        tsn2_has_last.j = (uint32_t)j;
      }
      return TSN2_TRUE;
    }
  }
  TsnV v = TSN2_ARG(0);
  if (tsn2_nullish(v)) { tsn2_throw_type_r("%s", "Cannot convert undefined or null to object"); return TSN2_UNDEF; }
  TsnStr2 *k = tsn2_key(TSN2_ARG(1));
  if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_isstr(v)) { int64_t i = tsn2_index_key(k); return tsn2_bool(k == tsn2_k_length || (i >= 0 && i < tsn2_s(v)->len)); }
  if (!tsn2_isobj(v)) return TSN2_FALSE;
  TsnObj2 *o = tsn2_o(v); uint16_t kind = o->hc->kind;
  if (kind == TSN2_K_PLAIN) return tsn2_bool(!tsn2_key_private(k) && tsn2_hc_find(o->hc, k) >= 0);
  if (kind == TSN2_K_ARRAY) {
    int64_t i = tsn2_index_key(k);
    if (i >= 0) return tsn2_bool(i < ((TsnArr2 *)o)->len && tsn2_arr_get((TsnArr2 *)o, i) != TSN2_HOLE);
    return tsn2_bool(k == tsn2_k_length || (!tsn2_key_private(k) && tsn2_hc_find(o->hc, k) >= 0));
  }
  if (kind == TSN2_K_MODNS) return tsn2_bool(tsn2_modns_has(v, k));
  if (kind == TSN2_K_FUNC && (k == tsn2_k_name || k == tsn2_k_length)) return TSN2_TRUE;
  if (kind == TSN2_K_ERROR && k == tsn2_k_stack) return TSN2_TRUE;
  return tsn2_bool(tsn2_own_desc(v, k) != TSN2_UNDEF);
}
TSN2_NATIVE(tsn2_object_getproto) {
  TSN2_UNUSED; TsnV v = TSN2_ARG(0);
  if (tsn2_nullish(v)) { tsn2_throw_type_r("%s", "Cannot convert undefined or null to object"); return TSN2_UNDEF; }
  if (tsn2_isobj(v)) return tsn2_getproto_of(v);
  if (tsn2_isstr(v)) return tsn2_ov(tsn2_string_proto);
  if (tsn2_isnum(v)) return tsn2_ov(tsn2_number_proto);
  return tsn2_ov(tsn2_boolean_proto);
}

TSN2_FN TsnV tsn2_proxy_test_integ(TsnV o, int level);   // tsn2_integ_lib.h
TSN2_FN TsnV tsn2_proxy_integ_target(TsnV v, bool test);
// the Proxy group (src/emit_c.rs group_inits): the constructor, and the hooks the rest of the runtime reaches proxies by
TSN2_FN TSN2_RCOLD void tsn2_proxy_grp(void) {
  tsn2_pxh = (TsnPxHooks2){ tsn2_proxy_get, tsn2_proxy_set, tsn2_proxy_set_strict, tsn2_proxy_has, tsn2_proxy_call, tsn2_proxy_construct,
    tsn2_proxy_getproto, tsn2_proxy_delete, tsn2_proxy_delete_strict, tsn2_proxy_own_keys_x, tsn2_proxy_own_prop_enum, tsn2_proxy_enum_own,
    tsn2_proxy_isext, tsn2_proxy_setproto, tsn2_proxy_prevent_ext, tsn2_proxy_test_integ, tsn2_proxy_integ_target };
  TsnV pc = tsn2_native_ctor("Proxy", tsn2_proxy_callf, tsn2_proxy_ctor);
  (tsn2_defn)(tsn2_o(pc), "revocable", tsn2_proxy_revocable);
  tsn2_defv(tsn2_global, "Proxy", pc, TSN2_A_NOENUM);
}
// the Reflect group
TSN2_FN TSN2_RCOLD void tsn2_reflect_grp(void) {
  TsnObj2 *r = tsn2_new_plain(16);
  (tsn2_defn)(r, "apply", tsn2_reflect_apply);
  (tsn2_defn)(r, "construct", tsn2_reflect_construct);
  (tsn2_defn)(r, "defineProperty", tsn2_reflect_unsup);
  (tsn2_defn)(r, "deleteProperty", tsn2_reflect_delete);
  (tsn2_defn)(r, "get", tsn2_reflect_get);
  (tsn2_defn)(r, "getOwnPropertyDescriptor", tsn2_reflect_gopd);
  (tsn2_defn)(r, "getPrototypeOf", tsn2_reflect_getproto);
  (tsn2_defn)(r, "has", tsn2_reflect_has);
  (tsn2_defn)(r, "isExtensible", tsn2_reflect_isext);
  (tsn2_defn)(r, "ownKeys", tsn2_reflect_ownkeys);
  (tsn2_defn)(r, "preventExtensions", tsn2_reflect_unsup);
  (tsn2_defn)(r, "set", tsn2_reflect_set);
  (tsn2_defn)(r, "setPrototypeOf", tsn2_reflect_unsup);
  tsn2_defv(tsn2_global, "Reflect", tsn2_ov(r), TSN2_A_NOENUM);
}
TSN2_FN TSN2_RCOLD void tsn2_proxy_init(void) {
  tsn2_proxy_hc = tsn2_hc_newroot(1, TSN2_K_PROXY, NULL);
  tsn2_proxy_hc_fn = tsn2_hc_newroot(1, TSN2_K_PROXY, NULL);
  if (tsn2_grp_proxy) tsn2_grp_proxy();
  if (tsn2_grp_reflect) tsn2_grp_reflect();
  TsnIC2 ic = {0};
  TsnObj2 *oc = tsn2_o(tsn2_get(tsn2_ov(tsn2_global), tsn2_iname("Object"), &ic));
  tsn2_defn(oc, "getPrototypeOf", tsn2_object_getproto);
  tsn2_defn(oc, "getOwnPropertyDescriptor", tsn2_object_gopd);
  tsn2_defn(oc, "hasOwn", tsn2_object_hasown);
}
TSN2_FN void tsn2_proxy_trace(void *p) { TsnProxy2 *x = (TsnProxy2 *)p; tsn2_visit_inline((TsnObj2 *)x, 1); tsn2_visit_v(&x->target); tsn2_visit_v(&x->handler); }
TSN2_GC_KIND(TSN2_K_PROXY, tsn2_proxy_trace)
#endif
