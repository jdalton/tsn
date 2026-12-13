// tsn2_err.h — Error and its native subclasses (ECMA-262 20.5). Included by tsn2_lib.h.
//
// An error object is an object (one inline slot for named properties) with an internal stack slot. `message` and `cause`
// are own non-enumerable data properties as in V8. `stack` is read through the internal slot: "Name: message" (as they
// are at the first read, as V8 formats it) followed by one "    at ..." line per frame (Error.stackTraceLimit of them),
// from the native frames recorded at construction (rt/tsn2_stack.h: sync frames of the program's own functions).
#ifndef TSN2_ERR_H
#define TSN2_ERR_H

typedef struct TsnErr2 { struct TsnHC2 *hc; TsnV s0; TsnV stack; bool frames; const struct TsnLoc2 *loc; void *bt; } TsnErr2;  // loc: creation site (tsn2_exc.h); bt: recorded frames (tsn2_stack.h)
TSN2_FN void *tsn2_bt_capture(uintptr_t skip);
TSN2_FN void *tsn2_bt_capture_lim(TsnV lim, uintptr_t skip);
TSN2_FN void *tsn2_bt_capture_n(uint32_t cap);
TSN2_FN void tsn2_bt_format(void *bt, TsnBuf2 *b, const struct TsnLoc2 *top);
TSN2_FN bool tsn2_bt_prepare_set(void);
TSN2_FN TsnV tsn2_bt_sites(void *bt, const struct TsnLoc2 *top);
TSN2_FN bool tsn2_bt_prepared(TsnV err, TsnV sites, TsnV *out);
TSN2_VAR TsnV tsn2_error_ctor_v;
TSN2_VAR TsnHC2 *tsn2_err_roots[8]; TSN2_VAR TsnObj2 *tsn2_err_protos[8];

// Error.prototype.toString / the stack header
TSN2_FN TsnStr2 *tsn2_err_tostring(TsnV o) {
  TsnV nv = tsn2_getk(o, tsn2_k_name), mv = tsn2_getk(o, tsn2_k_message);
  TsnStr2 *name = nv == TSN2_UNDEF ? tsn2_iname("Error") : tsn2_tostr_s(nv);
  TsnStr2 *msg = mv == TSN2_UNDEF ? tsn2_iname("") : tsn2_tostr_s(mv);
  if (!name->len) return msg;
  if (!msg->len) return name;
  return tsn2_str_cat(tsn2_str_cat(name, tsn2_iname(": ")), msg);
}
TSN2_NATIVE(tsn2_errp_tostring) {
  TSN2_UNUSED;
  if (!tsn2_isobj(t)) { tsn2_raise_type_v("Method Error.prototype.toString called on incompatible receiver ", t, "", false); return TSN2_UNDEF; }
  return tsn2_sv(tsn2_err_tostring(t));
}
TSN2_FN bool tsn2_has_prop(TsnV o, TsnStr2 *k) {
  for (TsnObj2 *q = tsn2_o(o); q; q = q->hc->proto) if (tsn2_hc_find(q->hc, k) >= 0) return true;
  return false;
}
TSN2_FN TsnV tsn2_err_make(TsnObj2 *proto, int argc, const TsnV *argv) {
  TsnHC2 *h = NULL;
  for (int i = 0; i < 8; i++) if (tsn2_err_protos[i] == proto) h = tsn2_err_roots[i];
  bool is_sub = (h == NULL);
  if (!h) h = tsn2_hc_proot(1, TSN2_K_ERROR, proto);
  TsnErr2 *e = (TsnErr2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof(TsnErr2));
  if (!e) tsn2_oom();
  e->hc = h;
  e->loc = tsn2_new_loc; tsn2_new_loc = NULL;
#ifdef TSN2_PCLOC
  if (!e->loc) e->loc = (const struct TsnLoc2 *)(uintptr_t)(is_sub ? 2 : 1);
#else
  (void)is_sub;
#endif
  TsnV ev = tsn2_ov((TsnObj2 *)e), msg = TSN2_ARG(0), opts = TSN2_ARG(1);
  if (msg != TSN2_UNDEF) tsn2_obj_addkey_ap((TsnObj2 *)e, tsn2_k_message, tsn2_tostr(msg), TSN2_A_NOENUM);
  if (tsn2_isobj(opts) && tsn2_has_prop(opts, tsn2_k_cause)) tsn2_obj_addkey_ap((TsnObj2 *)e, tsn2_k_cause, tsn2_getk(opts, tsn2_k_cause), TSN2_A_NOENUM);
  TsnV lim = tsn2_getc(tsn2_error_ctor_v, "stackTraceLimit");
  e->frames = !(tsn2_isnum(lim) && tsn2_toint_d(tsn2_d(lim)) <= 0);
  e->stack = TSN2_UNDEF;   // V8 formats the stack on first access (the header uses name / message as they are then)
  e->bt = NULL;
  if (e->frames) { void *bt = tsn2_bt_capture_lim(lim, 0); e = (TsnErr2 *)tsn2_o(ev); e->bt = bt; tsn2_wb(&e->bt); }
#ifdef TSN2_PCLOC
  else if ((uintptr_t)e->loc <= 2) { void *bt = tsn2_bt_capture_n(12); e = (TsnErr2 *)tsn2_o(ev); e->bt = bt; tsn2_wb(&e->bt); }
#endif
  return ev;
}
TSN2_VAR bool (*tsn2_err_synth)(TsnObj2 *o, TsnV *out);   // tsn2_exc.h: while reporting an uncaught error, the known frame
TSN2_FN bool tsn2_err_stack(TsnObj2 *o, TsnV *out) {
  TsnErr2 *e = (TsnErr2 *)o;
  if (e->stack == TSN2_UNDEF) {
    if (e->frames && !e->bt && tsn2_err_synth) return tsn2_err_synth(o, out);   // frames not recorded: the known one
    const struct TsnLoc2 *top = (uintptr_t)e->loc > 2 ? e->loc : NULL;
    if (e->frames && tsn2_bt_prepare_set()) {   // Error.prepareStackTrace(error, callSites): its result is the stack
      TsnV sites = tsn2_bt_sites(e->bt, top), r = TSN2_UNDEF;
      tsn2_bt_prepared(tsn2_ov(o), sites, &r);
      e = (TsnErr2 *)o; e->stack = r; tsn2_wb(&e->stack);
      *out = r;
      return true;
    }
    TsnStr2 *h = tsn2_err_tostring(tsn2_ov(o));
    TsnBuf2 b = {0};
    if (e->frames) tsn2_bt_format(e->bt, &b, top);
    if (b.n) h = tsn2_str_cat(h, tsn2_str_utf8(b.p, b.n));
    free(b.p);
    e->stack = tsn2_sv(h); tsn2_wb(&e->stack);
  }
  *out = e->stack;
  return true;
}
// Node 24 (V8): an Error's `stack` is an own accessor { get, set, enumerable: false, configurable: true } whose getter and
// setter are shared by every error (name "", length 0). The runtime keeps the stack in the error's slot (tsn2_kind_get);
// Object.getOwnPropertyDescriptor shows these two functions (tsn2_proxy.h tsn2_own_desc). Made on first use, rooted.
TSN2_VAR TsnObj2 *tsn2_err_stack_get_fn TSN2_I(= NULL);
TSN2_VAR TsnObj2 *tsn2_err_stack_set_fn TSN2_I(= NULL);
TSN2_FN TsnV tsn2_err_stack_getter(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)f; (void)argc; (void)argv; TsnV out = TSN2_UNDEF;
  if (tsn2_isobj(t) && tsn2_o(t)->hc->kind == TSN2_K_ERROR) tsn2_err_stack(tsn2_o(t), &out);
  return out;
}
TSN2_FN TsnV tsn2_err_stack_setter(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) {
  (void)f;
  if (tsn2_isobj(t) && tsn2_o(t)->hc->kind == TSN2_K_ERROR) { TsnErr2 *e = (TsnErr2 *)tsn2_o(t); e->stack = argc ? argv[0] : TSN2_UNDEF; tsn2_wb(&e->stack); }
  return TSN2_UNDEF;
}
TSN2_FN void tsn2_err_stack_fns(TsnV *get, TsnV *set) {
  if (!tsn2_err_stack_get_fn) {
    tsn2_gc.inhibit++;
    tsn2_err_stack_get_fn = tsn2_o(tsn2_closure(tsn2_err_stack_getter, "", 0, NULL));
    tsn2_err_stack_set_fn = tsn2_o(tsn2_closure(tsn2_err_stack_setter, "", 0, NULL));
    tsn2_gc_root_obj(&tsn2_err_stack_get_fn); tsn2_gc_root_obj(&tsn2_err_stack_set_fn);
    tsn2_gc.inhibit--;
  }
  *get = tsn2_ov(tsn2_err_stack_get_fn); *set = tsn2_ov(tsn2_err_stack_set_fn);
}
TSN2_VAR TsnFn2 *tsn2_err_ctors[8];
TSN2_FN TsnV tsn2_err_native(struct TsnFn2 *self_, int argc, const TsnV *argv, TsnV nt) {
  int k = 0; while (k < 7 && tsn2_err_ctors[k] != self_) k++;
  TsnObj2 *dflt = k < 7 ? tsn2_err_protos[k] : tsn2_error_proto;
  return tsn2_err_make(tsn2_proto_from_ctor(nt, dflt), argc, argv);
}
TSN2_NATIVE(tsn2_err_call) { (void)t; return tsn2_err_native(self_, argc, argv, tsn2_ov((TsnObj2 *)self_)); }

TSN2_FN void tsn2_unsupported_stack(void) {
  TsnBuf2 b = {0}; tsn2_bt_format(tsn2_bt_capture(0), &b, NULL);
  if (b.n) fprintf(stderr, "v2: refused at:%.*s\n", (int)b.n, b.p);
  free(b.p);
}
TSN2_FNS void tsn2_err_init(void) {
  if (getenv("TSN_V2_UNSUPPORTED_STACK")) tsn2_unsupported_hook = tsn2_unsupported_stack;
  static const char *names[] = { "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "EvalError", "URIError" };
  for (int i = 0; i < 7; i++) {
    TsnObj2 *p = i == 0 ? tsn2_new_plain(8) : tsn2_obj_alloc(tsn2_hc_newroot(4, TSN2_K_PLAIN, tsn2_error_proto));
    if (i == 0) tsn2_error_proto = p;
    tsn2_err_protos[i] = p; tsn2_err_roots[i] = tsn2_hc_newroot(1, TSN2_K_ERROR, p);
    TsnV c = tsn2_native_ctor(names[i], tsn2_err_call, tsn2_err_native);
    tsn2_err_ctors[i] = (TsnFn2 *)tsn2_o(c);
    if (i == 0) tsn2_error_ctor_v = c;
    else tsn2_o(c)->hc = tsn2_hc_newroot(1, TSN2_K_FUNC, tsn2_o(tsn2_error_ctor_v));   // TypeError.__proto__ === Error
    tsn2_defv(tsn2_o(c), "prototype", tsn2_ov(p), TSN2_A_NOENUM | TSN2_A_RO | TSN2_A_NOCONF);
    tsn2_defv(p, "constructor", c, TSN2_A_NOENUM);
    tsn2_defv(p, "name", tsn2_cs(names[i]), TSN2_A_NOENUM);
    tsn2_defv(p, "message", tsn2_cs(""), TSN2_A_NOENUM);
    if (i == 0) { tsn2_defn(p, "toString", tsn2_errp_tostring); tsn2_defv(tsn2_o(c), "stackTraceLimit", tsn2_num(10), 0); }
    tsn2_defv(tsn2_global, names[i], c, TSN2_A_NOENUM);
  }
}

// a Map / Set subclass that defines its own `size` (quick-lru's getter): a prototype before Map.prototype has the key
TSN2_FN __attribute__((noinline, cold)) bool tsn2_coll_size_over(TsnObj2 *o, TsnStr2 *k, TsnObj2 *base) {
  for (TsnObj2 *q = o->hc->proto; q && q != base; q = q->hc->proto) if (q->hc->kind != TSN2_K_PLAIN || tsn2_hc_find(q->hc, k) >= 0) return true;
  return false;
}
// internal-slot properties read like inherited getters: Map/Set size, Error stack
TSN2_FNS bool tsn2_kind_get(TsnObj2 *o, TsnStr2 *k, TsnV *out) {
  static TsnStr2 *k_size;
  if (!k_size) k_size = tsn2_iname("size");
  if ((o->hc->kind == TSN2_K_MAP || o->hc->kind == TSN2_K_SET) && k == k_size) {
    TsnObj2 *base = o->hc->kind == TSN2_K_MAP ? tsn2_map_proto : tsn2_set_proto;
    if (__builtin_expect(o->hc->proto != base, 0) && tsn2_coll_size_over(o, k, base)) return false;   // the subclass's own answers
    *out = tsn2_num(((TsnColl2 *)o)->live); return true;
  }
  if (o->hc->kind == TSN2_K_ERROR && k == tsn2_k_stack) return tsn2_err_stack(o, out);
#ifdef TSN2_HAVE_REGEX
  if (o->hc->kind == 14 /* TSN2_K_REGEXP */) return tsn2_regexp_kind_get(o, k, out);
#endif
  return false;
}
TSN2_FN void tsn2_err_trace(void *p) { TsnErr2 *e = (TsnErr2 *)p; tsn2_visit_inline((TsnObj2 *)e, 1); tsn2_visit_v(&e->stack); tsn2_visit_p(&e->bt); }
TSN2_GC_KIND(TSN2_K_ERROR, tsn2_err_trace)
#endif
