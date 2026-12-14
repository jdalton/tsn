// tsn2_class.h — constructors, prototypes and classes on the v2 object model (docs/REPORT-v2syn.md §1). Included by tsn2_obj.h.
//
// [[Construct]]: a function object's `construct` entry (NULL = not a constructor). The instance is created by
// OrdinaryCreateFromConstructor(newTarget): its hidden class is a root whose [[Prototype]] is newTarget.prototype, cached on
// newTarget (`inst_hc`) and re-made when `prototype` was replaced (ordinary functions: writable; classes: never).
#ifndef TSN2_CLASS_H
#define TSN2_CLASS_H

// the `prototype` object of an ordinary function, made on its first use (MakeConstructor: { constructor: F }, both
// non-enumerable; `prototype` writable, not configurable)
// May collect.
TSN2_FN TsnV tsn2_bound_call(struct TsnFn2 *self, TsnV t, int argc, const TsnV *argv);   // (a bound function has none)
TSN2_FN void tsn2_fn_lazy(TsnV fv) {
  TsnFn2 *fn = (TsnFn2 *)tsn2_o(fv);
  // (a runtime C function: the runtime defines the prototype it has; Proxy has none — terser reads Proxy.prototype, and a
  // made one was an add to a built-in the closed world stops)
  if (!fn->construct || fn->code == tsn2_bound_call || (fn->flags & TSN2_FN_CLASS) || !(fn->flags & TSN2_FN_USER) || tsn2_hc_find(fn->hc, tsn2_k_prototype) >= 0) return;
  TsnV pv = TSN2_UNDEF;
  pv = tsn2_ov(tsn2_obj_alloc(tsn2_hc_root(4)));
  tsn2_obj_addkey_a(pv, tsn2_k_constructor, fv, TSN2_A_NOENUM);
  tsn2_obj_addkey_a(fv, tsn2_k_prototype, pv, TSN2_A_NOENUM | TSN2_A_NOCONF);
}

// [[Construct]](f, args, newTarget); `text` is the callee's source text for the TypeError
TSN2_FN TsnV tsn2_construct(TsnV f, int argc, const TsnV *argv, TsnV nt, TsnStr2 *text) {
  if (tsn2_isobj(f) && tsn2_o(f)->hc->kind == TSN2_K_PROXY) return tsn2_pxh.construct(tsn2_o(f), argc, argv, nt);
  if (!tsn2_isfn(f) || !((TsnFn2 *)tsn2_o(f))->construct) { tsn2_throw_type_r("%s is not a constructor", tsn2_str_cstr(text)); return TSN2_UNDEF; }
  TsnFn2 *fn = (TsnFn2 *)tsn2_o(f);
  return fn->construct(fn, argc, argv, nt);
}

// the inline slots of a class's instances: a slot per key its constructor and those of its parent classes name
// (src/predict_class.rs inst_keys_proven: the same number)
TSN2_FN uint32_t tsn2_inst_cap(TsnFn2 *f) {
  uint32_t cap = f->inst_cap;
  while (f->flags & TSN2_FN_DERIVED && f->hc->proto && f->hc->proto->hc->kind == TSN2_K_FUNC) { f = (TsnFn2 *)f->hc->proto; cap += f->inst_cap; }
  return cap < 4 ? 4 : cap > 64 ? 64 : cap;
}
// OrdinaryCreateFromConstructor(newTarget, %Object.prototype%). May collect.
TSN2_FN TsnV tsn2_ordinary_create(TsnV nt) {
  if (tsn2_o(nt)->hc->kind == TSN2_K_PROXY) {   // newTarget is a proxy: its `prototype` through the get trap, nothing cached
    TsnIC2 pic = {0}; TsnV pv = tsn2_get(nt, tsn2_k_prototype, &pic);
    return tsn2_ov(tsn2_obj_alloc(tsn2_isobj(pv) ? tsn2_hc_proot(4, TSN2_K_PLAIN, tsn2_o(pv)) : tsn2_hc_root(4)));
  }
  // (a class constructor's `prototype` is a read-only, non-configurable data property: the class made from it holds)
  { TsnFn2 *c = (TsnFn2 *)tsn2_o(nt); if (__builtin_expect((c->flags & TSN2_FN_CLASS) && c->inst_hc, 1)) return tsn2_ov(tsn2_obj_alloc(c->inst_hc)); }
  TsnV pv = tsn2_getk(nt, tsn2_k_prototype);   // may make the prototype or run a getter
  TsnFn2 *f = (TsnFn2 *)tsn2_o(nt);
  TsnObj2 *proto = tsn2_isobj(pv) ? tsn2_o(pv) : NULL;
  TsnHC2 *h = f->inst_hc;
  if (!h || h->proto != proto) {
    uint32_t cap = tsn2_inst_cap(f);
    if (!proto && cap > 32) proto = tsn2_object_proto;   // (hc_root: at most 32 slots; inst_keys_proven counts on up to 64)
    h = proto ? tsn2_hc_proot(cap, TSN2_K_PLAIN, proto) : tsn2_hc_root(cap);
    f->inst_hc = h;
  }
  return tsn2_ov(tsn2_obj_alloc(h));   // h->proto is a root: the prototype may move during the allocation
}

// the [[Construct]] entry of every ordinary function that uses neither `this` nor new.target (emit_c.rs plain_ctor); on an error's
// stack, what the function under it is under `new` (tsn2_stack.h)
TSN2_FN __attribute__((noinline)) TsnV tsn2_plain_ctor(TsnFn2 *self, int argc, const TsnV *argv, TsnV nt) {
  TsnV o = tsn2_ordinary_create(nt);
  if (tsn2_pend) return TSN2_UNDEF;
  TsnV r = self->code(self, o, argc, argv);
  return tsn2_isobj(r) ? r : o;
}

// InstanceofOperator: target[Symbol.hasInstance] when there is one, else OrdinaryHasInstance (what Function.prototype's
// does, so finding that one needs no call)
TSN2_VAR TsnV tsn2_hasinst_sym;   // Symbol.hasInstance (registered root, set by tsn2_iter_lib_init)
TSN2_VAR TsnV tsn2_hasinst_fn;    // Function.prototype[Symbol.hasInstance] (registered root, set by tsn2_hasinst_init)
TSN2_FN TsnV tsn2_bound_call(struct TsnFn2 *self, TsnV t, int argc, const TsnV *argv);
TSN2_FN bool tsn2_instanceof(TsnV v, TsnV f);
// A function's own `prototype` by its class: the slot of that data property (a class's keys and attributes never change, and
// classes are never freed), and whether `Symbol.hasInstance` on such a function finds Function.prototype's (true while
// tsn2_proto_epoch stays: every object above the function is a prototype). `x instanceof Date`, `new date.constructor(t)`
// read the slot instead of two property lookups.
typedef struct { TsnHC2 *hc; uint64_t ep; int32_t pj; } TsnFnPC2;   // ep: the epoch of a known plain hasInstance, else ~0
TSN2_VAR TsnFnPC2 tsn2_fnpc[64];
static inline TsnFnPC2 *tsn2_fnpc_at(const TsnHC2 *h) { return &tsn2_fnpc[((uintptr_t)h >> 5 ^ (uintptr_t)h >> 11) & 63]; }
// fo's own data property `prototype` (*out); false: fo is not a function with one (ask the slow way)
static inline bool tsn2_fn_proto_slot(TsnObj2 *fo, TsnV *out) {
  TsnFnPC2 *c = tsn2_fnpc_at(fo->hc);
  if (__builtin_expect(c->hc != fo->hc, 0)) {
    if (fo->hc->kind != TSN2_K_FUNC) return false;
    int j = tsn2_hc_find(fo->hc, tsn2_k_prototype);
    if (j < 0 || (tsn2_hc_attr(fo->hc, (uint32_t)j) & TSN2_A_ACC)) return false;
    c->hc = fo->hc; c->pj = j; c->ep = ~0ull;
  }
  *out = *tsn2_slot(fo, (uint32_t)c->pj);
  return true;
}
TSN2_FN bool tsn2_ordinary_hasinst(TsnV v, TsnV f) {
  if (!tsn2_iscallable(f)) return false;
  if (tsn2_isfn(f) && ((TsnFn2 *)tsn2_o(f))->code == tsn2_bound_call) return tsn2_instanceof(v, ((TsnFn2 *)tsn2_o(f))->env[0]);
  if (!tsn2_isobj(v)) return false;
  TsnV pv = tsn2_getk(f, tsn2_k_prototype);   // may collect
  if (tsn2_pend) return false;
  if (!tsn2_isobj(pv)) { tsn2_throw_type_r("Function has non-object prototype '%s' in instanceof check", tsn2_str_cstr(tsn2_s(tsn2_tostr(pv)))); return false; }
  TsnObj2 *p = tsn2_o(pv);
  for (TsnObj2 *q = tsn2_proto_step(tsn2_o(v)); q; q = tsn2_proto_step(q)) if (q == p) return true;
  return false;
}
TSN2_FN TsnV tsn2_hasinst_call(struct TsnFn2 *self, TsnV t, int argc, const TsnV *argv) { (void)self; return tsn2_bool(tsn2_ordinary_hasinst(argc > 0 ? argv[0] : TSN2_UNDEF, t)); }
TSN2_FN TSN2_RCOLD void tsn2_hasinst_init(void) {   // after tsn2_hasinst_sym is set
  tsn2_hasinst_fn = tsn2_closure(tsn2_hasinst_call, "[Symbol.hasInstance]", 0, NULL); tsn2_gc_root(&tsn2_hasinst_fn);
  tsn2_obj_addkey_ap(tsn2_function_proto, tsn2_sym(tsn2_hasinst_sym), tsn2_hasinst_fn, TSN2_A_NOENUM | TSN2_A_RO | TSN2_A_NOCONF);
}
// Symbol.hasInstance of the function fo is Function.prototype's data property (found there first, no proxy on the way)
TSN2_FN bool tsn2_hasinst_plain(TsnObj2 *fo) {
  TsnStr2 *k = tsn2_sym(tsn2_hasinst_sym);
  for (TsnObj2 *q = fo; q; q = q->hc->proto) {
    if (q->hc->kind == TSN2_K_PROXY) return false;
    int j = tsn2_hc_find(q->hc, k);
    if (j >= 0) return q == tsn2_function_proto && !(tsn2_hc_attr(q->hc, (uint32_t)j) & TSN2_A_ACC);
  }
  return false;
}
// Tiny cache for OrdinaryHasInstance prototype chain walks: (v->hc, p, proto_epoch) -> bool.
// Valid because hidden classes are immortal, every object on a non-proxy chain is marked PROTO, and any prototype
// mutation bumps tsn2_proto_epoch. Raw pointers are only compared, never dereferenced.
typedef struct { const TsnHC2 *vhc; const TsnObj2 *p; uint64_t ep; uint8_t res; } TsnInstC2;
TSN2_VAR TsnInstC2 tsn2_instc[64];
TSN2_FN bool tsn2_instanceof(TsnV v, TsnV f) {
  if (!tsn2_isobj(f)) { tsn2_throw_type_r("%s", "Right-hand side of 'instanceof' is not an object"); return false; }
  TsnObj2 *fo = tsn2_o(f);
  TsnFnPC2 *c = tsn2_fnpc_at(fo->hc);
  if (__builtin_expect(c->hc == fo->hc && c->ep == tsn2_proto_epoch && ((TsnFn2 *)fo)->code != tsn2_bound_call, 1)) {   // OrdinaryHasInstance, its slot
    if (!tsn2_isobj(v)) return false;
    TsnV pv = *tsn2_slot(fo, (uint32_t)c->pj);
    if (__builtin_expect(tsn2_isobj(pv), 1)) {
      TsnObj2 *vo = tsn2_o(v), *p = tsn2_o(pv);
      TsnHC2 *vhc = vo->hc;
      if (__builtin_expect(vhc->kind != TSN2_K_PROXY, 1)) {
        TsnObj2 *q = vhc->proto;
        if (q == p) return true;
        if (!q) return false;
        TsnInstC2 *ic = &tsn2_instc[(((uintptr_t)vhc >> 5) * 31 ^ ((uintptr_t)p >> 4)) & 63];
        if (__builtin_expect(ic->vhc == vhc && ic->p == p && ic->ep == tsn2_proto_epoch, 1)) return ic->res != 0;
        bool has_proxy = false, found = false;
        for (; q; q = q->hc->proto) {
          if (__builtin_expect(q->hc->kind == TSN2_K_PROXY, 0)) {
            has_proxy = true;
            for (; q; q = tsn2_proto_step(q)) if (q == p) return true;
            return false;
          }
          if (!(q->hc->oflags & TSN2_HC_PROTO)) tsn2_mark_proto(q);
          if (q == p) { found = true; break; }
        }
        if (!has_proxy) { ic->vhc = vhc; ic->p = p; ic->ep = tsn2_proto_epoch; ic->res = found ? 1 : 0; }
        return found;
      }
      for (TsnObj2 *q = tsn2_proto_step(vo); q; q = tsn2_proto_step(q)) if (q == p) return true;
      return false;
    }
  }
  TsnV h = tsn2_hasinst_sym ? tsn2_getk(f, tsn2_sym(tsn2_hasinst_sym)) : TSN2_UNDEF;
  if (tsn2_pend) return false;
  if (!tsn2_nullish(h)) {
    if (h == tsn2_hasinst_fn) {
      TsnV pv;
      fo = tsn2_o(f);
      if (tsn2_fn_proto_slot(fo, &pv) && tsn2_hasinst_plain(fo)) tsn2_fnpc_at(fo->hc)->ep = tsn2_proto_epoch;
      return tsn2_ordinary_hasinst(v, f);
    }
    if (!tsn2_iscallable(h)) { tsn2_unsup("a Symbol.hasInstance that is not callable"); return false; }
    TsnV a = v, r = tsn2_call(h, f, 1, &a);
    return !tsn2_pend && tsn2_truthy(r);
  }
  if (!tsn2_iscallable(f)) { tsn2_throw_type_r("%s", "Right-hand side of 'instanceof' is not callable"); return false; }
  return tsn2_ordinary_hasinst(v, f);
}

// HasProperty(o, ToPropertyKey(k)) for `k in o`
TSN2_FN bool tsn2_has(TsnV o, TsnV kv) {
  if (!tsn2_isobj(o)) {
    TsnV ks = TSN2_UNDEF;
    ks = tsn2_tostr(kv);
    if (tsn2_pend) return false;
    TsnV os = tsn2_tostr(o);
    if (tsn2_pend) return false;
    tsn2_throw_type2("Cannot use 'in' operator to search for '%s' in %s", tsn2_str_cstr(tsn2_s(ks)), tsn2_str_cstr(tsn2_s(os)));
    return false;
  }
  TsnStr2 *k = __builtin_expect(tsn2_isstr(kv), 1)
    ? (tsn2_s(kv)->interned ? tsn2_s(kv) : tsn2_intern_str(tsn2_s(kv)))
    : tsn2_key(kv);   // may collect (interned result)
  if (tsn2_o(o)->hc->kind == TSN2_K_MODNS) return tsn2_modns_has(o, k);
  // the [[Get]] cache knows where k is, or that it is nowhere, for the receivers whose class decides alone (an ordinary chain).
  // "Nowhere" is not trusted for the keys some kinds have outside their classes (a function's name / length / prototype, a
  // Map's size, an error's stack: on a prototype the cache's walk does not see them; the loop below does).
  TsnGetE2 *e = tsn2_getc_find(o, k);
  if (e && (e->what != TSN2_GC_ABSENT || tsn2_key_symbol(k) ||
            (k != tsn2_k_name && k != tsn2_k_length && k != tsn2_k_prototype && k != tsn2_k_arguments && k != tsn2_k_caller &&
             k != tsn2_k_stack && !(k->len == 4 && !memcmp(k->b, "size", 4)))))
    return e->what != TSN2_GC_ABSENT;
  for (TsnObj2 *q = tsn2_o(o); q; q = q->hc->proto) {
    if (q->hc->kind == TSN2_K_PROXY) return tsn2_pxh.has(q, k);
    if (q->hc->kind == TSN2_K_BYTES) { int r = tsn2_bytes_has(q, k); if (r >= 0) return r; }   // typed array elements
    if (q->hc->kind == TSN2_K_ARRAY) {
      TsnArr2 *a = (TsnArr2 *)q;
      int64_t i = tsn2_index_key(k);
      if (i >= 0 && i < a->len && tsn2_arr_get(a, i) != TSN2_HOLE) return true;
      if (k == tsn2_k_length) return true;
    }
    if (q->hc->kind == TSN2_K_FUNC) {
      if (k == tsn2_k_prototype) { TsnV qv = tsn2_ov(q); tsn2_fn_lazy(qv); q = tsn2_o(qv); }
      if (k == tsn2_k_name || k == tsn2_k_length) return true;
    }
    if (tsn2_hc_find(q->hc, k) >= 0) return true;
  }
  return false;
}

// Node's getConstructorName (lib/internal/util/inspect.js): the first own `constructor` data property on the chain that is a
// named function the object is an instance of. NULL: none found (the implicit Object.prototype answers "Object").
// Never allocates (inspect walks raw pointers): a function whose `prototype` was never made has constructed nothing.
// a function's `name` as inspect shows it: an own property (a static member, Object.defineProperty) before the one it was
// made with. The text of an own property lives until the fourth such call after this one.
TSN2_FN const char *tsn2_fn_shown_name(TsnObj2 *o) {
  static char *keep[4]; static unsigned at;
  int j = tsn2_hc_find(o->hc, tsn2_k_name);
  if (j < 0) return ((TsnFn2 *)o)->name;
  TsnV v = *tsn2_slot(o, (uint32_t)j);
  if ((tsn2_hc_attr(o->hc, (uint32_t)j) & TSN2_A_ACC) || !tsn2_isstr(v)) { tsn2_unsup("inspecting a function whose `name` is not a string"); return ""; }
  char **p = &keep[at++ % 4];
  free(*p);
  return *p = tsn2_str_cstr(tsn2_s(v));
}
TSN2_FN const char *tsn2_ctor_name(TsnObj2 *o) {
  TsnV ov = tsn2_ov(o);
  for (TsnObj2 *q = o; q; q = q->hc->proto) {
    if (q->hc->kind == TSN2_K_PROXY) tsn2_unsupported("inspecting an object with a Proxy on its prototype chain");
    int j = tsn2_hc_find(q->hc, tsn2_k_constructor);
    if (j < 0 || (tsn2_hc_attr(q->hc, (uint32_t)j) & TSN2_A_ACC)) continue;
    TsnV c = *tsn2_slot(q, (uint32_t)j);
    if (!tsn2_isfn(c)) continue;
    const char *nm = tsn2_fn_shown_name(tsn2_o(c));
    if (!nm || !*nm) continue;
    TsnObj2 *co = tsn2_o(c);
    int pj = tsn2_hc_find(co->hc, tsn2_k_prototype);
    if (pj < 0 || (tsn2_hc_attr(co->hc, (uint32_t)pj) & TSN2_A_ACC)) continue;
    TsnV pv = *tsn2_slot(co, (uint32_t)pj);
    if (!tsn2_isobj(pv)) continue;
    for (TsnObj2 *r = tsn2_o(ov)->hc->proto; r; r = r->hc->proto) if (r == tsn2_o(pv)) return nm;
  }
  return NULL;
}
// [[Set]] through an accessor without a setter (strict): V8 prints the object holding the accessor as
// NoSideEffectsToString does: "#<" + the name of its `constructor` data property (own or inherited) + ">", else
// "[object Object]"
TSN2_FN void tsn2_throw_getter_only_fn(void);   // tsn2_exc.h
TSN2_FN void tsn2_throw_getter_only(TsnStr2 *k, TsnV recv) {
  TsnObj2 *h = NULL;
  for (TsnObj2 *q = tsn2_isobj(recv) ? tsn2_o(recv) : NULL; q && q->hc->kind != TSN2_K_PROXY; q = q->hc->proto) if (tsn2_hc_find(q->hc, k) >= 0) { h = q; break; }
  if (h && h->hc->kind == TSN2_K_FUNC) { tsn2_throw_getter_only_fn(); return; }   // V8 quotes the function's source text
  const char *c = NULL;
  for (TsnObj2 *q = h; q && q->hc->kind != TSN2_K_PROXY; q = q->hc->proto) {
    int j = tsn2_hc_find(q->hc, tsn2_k_constructor);
    if (j < 0) continue;
    TsnV cv = *tsn2_slot(q, (uint32_t)j);
    if (!(tsn2_hc_attr(q->hc, (uint32_t)j) & TSN2_A_ACC) && tsn2_isfn(cv) && ((TsnFn2 *)tsn2_o(cv))->name && *((TsnFn2 *)tsn2_o(cv))->name) c = ((TsnFn2 *)tsn2_o(cv))->name;
    break;
  }
  char *ks = tsn2_str_cstr(k);
  char m[512];
  if (c) snprintf(m, sizeof m, "Cannot set property %s of #<%s> which has only a getter", ks, c);
  else snprintf(m, sizeof m, "Cannot set property %s of [object Object] which has only a getter", ks);
  free(ks);
  tsn2_throw_type_r("%s", m);
}
// ---- classes (MIR Op::Class, src/mir_class.rs) ----
TSN2_FN void tsn2_throw_ref(const char *msg) { tsn2_raise(4 /* TSN2_E_REFERENCE, tsn2_exc.h */, msg); }
TSN2_FN void tsn2_rt_unsupported(const char *what) {
  tsn2_flush();
  fprintf(stderr, "TsnUnsupportedError: v2: %s not supported yet\n", what);
  exit(1);
}
static inline TsnV tsn2_hole(void) { return TSN2_HOLE; }

// F (the class constructor, a closure of the constructor body) gets its class flags, its [[Prototype]] (the parent for a
// derived class) and F.prototype = P { constructor: F }; P is a prototype object (an unshared class from its first instance on)
// May collect: the raw prototypes are held by the (registered) hidden classes made before the first allocation.
TSN2_FN TsnV tsn2_class_init(TsnV ctor, TsnObj2 *fproto, bool derived, TsnObj2 *pproto) {
  TsnFn2 *F = (TsnFn2 *)tsn2_o(ctor);
  F->flags = (F->flags & 0xffff0000u) | TSN2_FN_USER | TSN2_FN_CLASS | (derived ? TSN2_FN_DERIVED : 0);   // high bits: length (tsn2_fnlen.h)
  // (shared roots: a class declaration that runs again — one inside a function, highlight.js's compileLanguage — finds the
  // classes of its last run, where a root of its own made a class per method each time: 513k classes; REPORT-v2mega)
  if (fproto) F->hc = tsn2_hc_proot(1, TSN2_K_FUNC, fproto);
  TsnHC2 *ph = tsn2_hc_proot(4, TSN2_K_PLAIN, pproto);
  TsnV pv = TSN2_UNDEF;
  pv = tsn2_ov(tsn2_obj_alloc(ph));
  tsn2_obj_addkey_a(pv, tsn2_k_constructor, ctor, TSN2_A_NOENUM);
  tsn2_obj_addkey_a(ctor, tsn2_k_prototype, pv, TSN2_A_RO | TSN2_A_NOENUM | TSN2_A_NOCONF);
  return ctor;
}
// a base class: P.[[Prototype]] is Object.prototype
TSN2_FN TsnV tsn2_make_class(TsnV ctor) { return tsn2_class_init(ctor, NULL, false, tsn2_object_proto); }
TSN2_FN TsnV tsn2_make_class_ext(TsnV ctor, TsnV parent) {
  if (parent == TSN2_NULL) tsn2_rt_unsupported("class extends null");
  if (!tsn2_isfn(parent) || !((TsnFn2 *)tsn2_o(parent))->construct)
    { tsn2_throw_type_r("Class extends value %s is not a constructor or null", tsn2_str_cstr(tsn2_s(tsn2_tostr(parent)))); return TSN2_UNDEF; }
  TsnIC2 ic = {0};
  TsnV pv;
  { pv = tsn2_get(parent, tsn2_k_prototype, &ic); }   // may run a getter
  if (tsn2_pend) return TSN2_UNDEF;
  if (pv == TSN2_NULL) tsn2_rt_unsupported("a parent class whose prototype is null");
  if (!tsn2_isobj(pv)) { tsn2_throw_type_r("Class extends value does not have valid prototype property %s", tsn2_str_cstr(tsn2_s(tsn2_tostr(pv)))); return TSN2_UNDEF; }
  return tsn2_class_init(ctor, tsn2_o(parent), true, tsn2_o(pv));
}

// the root of o's hidden class chain
TSN2_FN TsnHC2 *tsn2_hc_rootof(TsnHC2 *h) { while (h->parent) h = h->parent; return h; }
// DefinePropertyOrThrow of a data property / accessor with attributes a on o (own key may exist: its attributes are
// replaced by replaying the transitions with the new ones, so slot positions do not move)
// May collect (a new key).
static inline bool tsn2_is_mapped_arg(const TsnObj2 *o, TsnV x) {
  if (o->hc->kind != 16 /* TSN2_K_ARGS */) return false;
  TsnAcc2 *ac = tsn2_acc(x);
  return tsn2_isfn(ac->get) && ((TsnFn2 *)tsn2_o(ac->get))->name && ((TsnFn2 *)tsn2_o(ac->get))->name[0] == '\x01';
}
TSN2_FN void tsn2_gwatch_stop(TsnObj2 *o, TsnStr2 *k);   // tsn2_gwatch.h
TSN2_FN void tsn2_def_own(TsnV ov, TsnStr2 *k, TsnV v, uint8_t a) {
  TsnObj2 *o = tsn2_o(ov);
  int j = tsn2_hc_find(o->hc, k);
  if (j < 0) {
    if ((o->hc->oflags & TSN2_HC_NOEXT) && !tsn2_key_private(k)) { tsn2_throw_noext(k, true); return; }
    tsn2_obj_addkey_a(ov, k, v, a);
    return;
  }
  TSN2_SEAL_CHK(o, k, "define");
  uint8_t was = tsn2_hc_attr(o->hc, (uint32_t)j);
  // redefining a sloppy mapped argument slot as a data property updates the bound parameter once before unmapping it
  if ((was & TSN2_A_ACC) && !(a & TSN2_A_ACC) && tsn2_is_mapped_arg(o, *tsn2_slot(o, (uint32_t)j))) {
    TsnV st = tsn2_acc(*tsn2_slot(o, (uint32_t)j))->set;
    if (st != TSN2_UNDEF) { tsn2_call(st, TSN2_UNDEF, 1, &v); if (tsn2_pend) return; o = tsn2_o(ov); }
  }
  // a non-configurable property cannot change, except that a writable one changes its value or becomes read-only
  // (ValidateAndApplyPropertyDescriptor)
  if ((was & TSN2_A_NOCONF) && (((was ^ a) & ~TSN2_A_RO) || ((was & TSN2_A_RO) && (!(a & TSN2_A_RO) || *tsn2_slot(o, (uint32_t)j) != v))))
    { tsn2_throw_type_r("Cannot redefine property: %s", tsn2_str_cstr(k)); return; }
  // (a pinned property: the same value as a data property again changes nothing the compiled code relies on)
  if ((was & TSN2_A_WATCH) && ((was & TSN2_A_ACC) || (a & TSN2_A_ACC) || *tsn2_slot(o, (uint32_t)j) != v)) tsn2_gwatch_stop(o, k);
  if (was & TSN2_A_WATCH) a |= (uint8_t)(TSN2_A_WATCH | TSN2_A_RO);
  if (was != a && (o->hc->oflags & TSN2_HC_DICT)) {   // a dictionary's own class: in place (tsn2_dict.h)
    uint8_t *at = tsn2_dict_attrs(ov);
    o = tsn2_o(ov);
    at[j] = a;
    if (o->hc->oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;
  } else if (was != a) {
    TsnHC2 *old = o->hc;
    uint8_t *at = (uint8_t *)malloc(old->nkeys);
    for (uint32_t i = 0; i < old->nkeys; i++) at[i] = i == (uint32_t)j ? a : tsn2_hc_attr(old, i);
    o->hc = tsn2_hc_relayed(old, at);
    free(at);
  }
  tsn2_kind_w(o, (uint32_t)j, v);
  TsnV *sl = tsn2_slot(o, (uint32_t)j);
  *sl = v;
  tsn2_wb(sl);
}
// a function defined under a computed key gets its name at run time (SetFunctionName)
// (the test inline: a field definition calls it for every value it stores, nearly never a nameless function)
TSN2_FN void tsn2_fn_setname_slow(TsnV f, TsnStr2 *k, const char *prefix) {
  TsnFn2 *fn = (TsnFn2 *)tsn2_o(f);
  size_t n = strlen(prefix) + 3 * (size_t)k->len + 1;   // UTF-8 of the key
  char *b = (char *)malloc(n);
  snprintf(b, n, "%s%s", prefix, tsn2_str_cstr(k));
  fn->name = b;
}
static inline void tsn2_fn_setname(TsnV f, TsnStr2 *k, const char *prefix) {
  if (tsn2_isfn(f) && !(((TsnFn2 *)tsn2_o(f))->name && *((TsnFn2 *)tsn2_o(f))->name)) tsn2_fn_setname_slow(f, k, prefix);
}
TSN2_FN TsnV tsn2_def_method_a(TsnV o, TsnV key, TsnV f, uint8_t a) {
  TsnStr2 *k = tsn2_key(key);   // may collect (interned result)
  tsn2_fn_setname(f, k, "");
  tsn2_def_own(o, k, f, a);
  return TSN2_UNDEF;
}
TSN2_VAR TsnHC2 tsn2_acc_hc TSN2_I(= { .kind = TSN2_K_ACCPAIR });
// an accessor pair is a heap object (GK_OBJ, kind TSN2_K_ACCPAIR)
TSN2_FN TsnV tsn2_acc_new(TsnV g, TsnV s) {
  TsnAcc2 *p = (TsnAcc2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof *p);
  p->hc = &tsn2_acc_hc; p->get = g; p->set = s;
  return tsn2_ov((TsnObj2 *)p);
}
TSN2_FN TsnV tsn2_def_acc(TsnV ov, TsnV key, TsnV f, bool setter, uint8_t a) {
  TsnStr2 *k = tsn2_key(key);   // may collect (interned result)
  tsn2_fn_setname(f, k, setter ? "set " : "get ");
  TsnObj2 *o = tsn2_o(ov);
  int j = tsn2_hc_find(o->hc, k);
  if (j >= 0 && (tsn2_hc_attr(o->hc, (uint32_t)j) & TSN2_A_ACC)) {
    TsnAcc2 *p = tsn2_acc(*tsn2_slot(o, (uint32_t)j));
    TsnV *sl = setter ? &p->set : &p->get;
    *sl = f;
    tsn2_wb(sl);
    tsn2_def_own(ov, k, *tsn2_slot(o, (uint32_t)j), a | TSN2_A_ACC);   // existing key: no allocation
    return TSN2_UNDEF;
  }
  TsnV pv = tsn2_acc_new(setter ? TSN2_UNDEF : f, setter ? f : TSN2_UNDEF);
  tsn2_def_own(ov, k, pv, a | TSN2_A_ACC);
  return TSN2_UNDEF;
}
TSN2_FN TsnV tsn2_def_method(TsnV o, TsnV k, TsnV f) { return tsn2_def_method_a(o, k, f, TSN2_A_NOENUM); }
TSN2_FN TsnV tsn2_def_method_e(TsnV o, TsnV k, TsnV f) { return tsn2_def_method_a(o, k, f, 0); }
TSN2_FN TsnV tsn2_def_getter(TsnV o, TsnV k, TsnV f) { return tsn2_def_acc(o, k, f, false, TSN2_A_NOENUM); }
TSN2_FN TsnV tsn2_def_setter(TsnV o, TsnV k, TsnV f) { return tsn2_def_acc(o, k, f, true, TSN2_A_NOENUM); }
TSN2_FN TsnV tsn2_def_getter_e(TsnV o, TsnV k, TsnV f) { return tsn2_def_acc(o, k, f, false, 0); }
TSN2_FN TsnV tsn2_def_setter_e(TsnV o, TsnV k, TsnV f) { return tsn2_def_acc(o, k, f, true, 0); }
// tsn2_def_field's cache of new keys: (class, key) -> the class after the key was added in an inline slot (a key transition
// of an ordinary class never changes; classes are never freed). A constructor that the compiler does not allocate with its
// keys (it observes `this`, e.g. `Object.freeze(this)`) defines its fields through this on every instance.
typedef struct { const TsnHC2 *h; const TsnStr2 *k; TsnHC2 *c; uint32_t slot; } TsnDfC2;
TSN2_VAR TsnDfC2 *tsn2_dfc;
#define TSN2_DFC_N 4096
static inline TsnDfC2 *tsn2_dfc_at(const TsnHC2 *h, const TsnStr2 *k) {
  return &tsn2_dfc[((((uintptr_t)h >> 4) * 31) ^ ((uintptr_t)k >> 4)) & (TSN2_DFC_N - 1)];
}
// CreateDataPropertyOrThrow (class fields and post-spread object literal properties)
TSN2_FNS TsnV tsn2_def_field(TsnV o, TsnV key, TsnV v) {
  TsnObj2 *p = tsn2_o(o);
#if !(defined(TSN2_DICT_STRESS) && TSN2_DICT_STRESS > 1)
  if (__builtin_expect(tsn2_dfc != NULL, 1) && tsn2_isstr(key) && tsn2_s(key)->interned) {
    TsnHC2 *h = p->hc;
    TsnDfC2 *e = tsn2_dfc_at(h, tsn2_s(key));
    if (e->h == h && e->k == tsn2_s(key)) {
      TSN2_ACCN(6);
      if (tsn2_isfn(v)) { tsn2_fn_setname(v, tsn2_s(key), ""); p = tsn2_o(o); }
      uint32_t i = e->slot;
      p->s[i] = v; if (tsn2_isheapv(v)) tsn2_wb(&p->s[i]); p->hc = e->c;
      return TSN2_UNDEF;
    }
  }
#endif
  TsnStr2 *k = tsn2_key(key);   // may collect (interned result)
  p = tsn2_o(o);
  TsnHC2 *h0 = p->hc;
  if (h0->kind == TSN2_K_ARRAY && (tsn2_index_key(k) >= 0 || k == tsn2_k_length)) tsn2_rt_unsupported("a class field on an array element");
  tsn2_fn_setname(v, k, "");
  // (cached: a new key added in an inline slot, or an existing plain writable/enum/conf inline data key overwritten in place)
  int j0 = (!(h0->oflags & (TSN2_HC_NOEXT | TSN2_HC_PROTO | TSN2_HC_DICT | TSN2_HC_SEALMASK))
            && h0->kind == TSN2_K_PLAIN && !tsn2_hc_kinded(h0)) ? tsn2_hc_find(h0, k) : -2;
  tsn2_def_own(o, k, v, 0);
  if (j0 >= -1 && !tsn2_pend) {
    TsnHC2 *c = tsn2_o(o)->hc;
    if (j0 < 0) {
      if (c->parent && c->nkeys == h0->nkeys + 1 && c->nkeys <= c->cap && c->keys[h0->nkeys] == k && !tsn2_hc_attr(c, h0->nkeys) && !(c->oflags & TSN2_HC_DICT) && !tsn2_hc_kinded(c)) {
        if (!tsn2_dfc) { tsn2_dfc = (TsnDfC2 *)calloc(TSN2_DFC_N, sizeof *tsn2_dfc); if (!tsn2_dfc) tsn2_oom(); }
        TsnDfC2 *e = tsn2_dfc_at(h0, k);
        e->h = h0; e->k = k; e->c = c; e->slot = h0->nkeys;
      }
    } else if (c == h0 && h0->nkeys <= h0->cap && (uint32_t)j0 < h0->cap && tsn2_hc_attr(h0, (uint32_t)j0) == 0) {
      if (!tsn2_dfc) { tsn2_dfc = (TsnDfC2 *)calloc(TSN2_DFC_N, sizeof *tsn2_dfc); if (!tsn2_dfc) tsn2_oom(); }
      TsnDfC2 *e = tsn2_dfc_at(h0, k);
      e->h = h0; e->k = k; e->c = h0; e->slot = (uint32_t)j0;
    }
  }
  return TSN2_UNDEF;
}
// [[GetPrototypeOf]] (the parent of a derived class constructor for super())
TSN2_FN TsnV tsn2_getproto(TsnV o) {
  if (!tsn2_isobj(o)) tsn2_rt_unsupported("[[GetPrototypeOf]] of a primitive");
  TsnObj2 *p = tsn2_o(o)->hc->proto;
  return p ? tsn2_ov(p) : TSN2_NULL;
}
TSN2_FN TsnV tsn2_bind_this(TsnV old, TsnV t) {
  if (old != TSN2_HOLE) tsn2_throw_ref("Super constructor may only be called once");
  return t;
}
TSN2_FN TsnV tsn2_check_this(TsnV t) {
  if (t == TSN2_HOLE) { tsn2_throw_ref("Must call super constructor in derived class before accessing 'this' or returning from derived constructor"); return TSN2_UNDEF; }
  return t;
}
TSN2_FN TsnV tsn2_derived_result(TsnV r, TsnV t) {
  if (tsn2_isobj(r)) return r;
  if (r != TSN2_UNDEF) { tsn2_throw_type_r("%s", "Derived constructors may only return object or undefined"); return TSN2_UNDEF; }
  return tsn2_check_this(t);
}
// super.k = [[Get]](home.[[GetPrototypeOf]](), k, receiver)
TSN2_FN TsnV tsn2_get_super(TsnV home, TsnV key, TsnV recv) {
  TsnStr2 *k;
  { k = tsn2_key(key); }   // may collect (interned result)
  TsnObj2 *p = tsn2_o(home)->hc->proto;
  return p ? tsn2_get_proto(p, k, recv) : TSN2_UNDEF;
}
// super.k = v: OrdinarySet starting at home.[[GetPrototypeOf]]() with the receiver this (a setter found there runs with
// this; otherwise the value lands on the receiver itself, bypassing the receiver's own class)
TSN2_FN TsnV tsn2_set_super(TsnV home, TsnV key, TsnV v, TsnV recv) {
  TsnStr2 *k = tsn2_key(key);   // may collect (interned result)
  for (TsnObj2 *q = tsn2_o(home)->hc->proto; q; q = q->hc->proto) {
    int j = tsn2_hc_find(q->hc, k);
    if (j < 0) continue;
    uint8_t a = tsn2_hc_attr(q->hc, (uint32_t)j);
    if (a & TSN2_A_ACC) { tsn2_acc_set(*tsn2_slot(q, (uint32_t)j), recv, k, v); return TSN2_UNDEF; }
    if (a & TSN2_A_RO) { if (!tsn2_isobj(recv)) tsn2_rt_unsupported("super.x = v with a primitive this"); tsn2_throw_ro_o(k, tsn2_o(recv)); return TSN2_UNDEF; }
    break;
  }
  if (!tsn2_isobj(recv)) tsn2_rt_unsupported("super.x = v with a primitive this");
  TsnObj2 *r = tsn2_o(recv);
  if (r->hc->kind == TSN2_K_ARRAY && (tsn2_index_key(k) >= 0 || k == tsn2_k_length)) tsn2_rt_unsupported("super.x = v on an array element");
  int j = tsn2_hc_find(r->hc, k);
  if (j >= 0) {
    uint8_t a = tsn2_hc_attr(r->hc, (uint32_t)j);
    if (a & TSN2_A_ACC) tsn2_throw_type("Cannot redefine property: %s", k->b);
    if (a & TSN2_A_RO) { tsn2_throw_ro_o(k, r); return TSN2_UNDEF; }
    tsn2_kind_w(r, (uint32_t)j, v);
    TsnV *sl = tsn2_slot(r, (uint32_t)j);
    *sl = v;
    tsn2_wb(sl);
  } else tsn2_obj_addkey(recv, k, v);
  return TSN2_UNDEF;
}
TSN2_FN TsnV tsn2_to_property_key(TsnV v) { return tsn2_issym(v) ? v : tsn2_sv(tsn2_key(v)); }   // a symbol stays a symbol
// the [[Construct]] of a derived class without a constructor: the parent constructs with the same arguments
TSN2_FN TsnV tsn2_super_construct(TsnFn2 *self, int argc, const TsnV *argv, TsnV nt) {
  TsnObj2 *p = self->hc->proto;
  if (!p || p->hc->kind != TSN2_K_FUNC || !((TsnFn2 *)p)->construct) { tsn2_throw_type_r("Super constructor %s of anonymous class is not a constructor", p ? "[object]" : "null"); return TSN2_UNDEF; }
  return ((TsnFn2 *)p)->construct((TsnFn2 *)p, argc, argv, nt);
}
// ---- private names (#x): a non-interned key string with pad = 2, created per class evaluation; entries are own,
// invisible to every enumeration and never found through the prototype chain. Malloc'd, not on the GC heap: hidden
// classes (malloc'd, untraced) keep it in their key lists ----
TSN2_FN TsnV tsn2_new_private(TsnV desc) {
  TsnStr2 *d = tsn2_flat(tsn2_s(desc));
  size_t ubytes = (size_t)d->len * (d->kind == TSN2_S2 ? 2 : 1);
  size_t bytes = sizeof(TsnStr2) + ubytes + (d->kind == TSN2_S2 ? 2 : 1);
  TsnStr2 *k = (TsnStr2 *)tsn2_alloc_old(TSN2_GK_STR, bytes, true);
  k->len = d->len; k->kind = d->kind; k->wide = d->wide; k->pad = 2;   // a fresh (never interned) key string in non-moving old space
  memcpy(k->kind == TSN2_S2 ? (void *)tsn2_s2p(k) : (void *)k->b, d->kind == TSN2_S2 ? (const void *)tsn2_s2p(d) : (const void *)d->b, ubytes);
  return tsn2_sv(k);
}
TSN2_FN int tsn2_priv_find(TsnV o, TsnV name) { return tsn2_isobj(o) ? tsn2_hc_find(tsn2_o(o)->hc, tsn2_s(name)) : -1; }
TSN2_FN TsnV tsn2_priv_get(TsnV o, TsnV name) {
  int j = tsn2_priv_find(o, name);
  if (j < 0 && tsn2_nullish(o)) { tsn2_throw_type2("Cannot read properties of %s (reading '%s')", o == TSN2_UNDEF ? "undefined" : "null", tsn2_str_cstr(tsn2_s(name))); return TSN2_UNDEF; }
  if (j < 0) { tsn2_throw_type_r("Cannot read private member %s from an object whose class did not declare it", tsn2_str_cstr(tsn2_s(name))); return TSN2_UNDEF; }
  TsnObj2 *p = tsn2_o(o);
  TsnV v = *tsn2_slot(p, (uint32_t)j);
  if (tsn2_hc_attr(p->hc, (uint32_t)j) & TSN2_A_ACC) {
    if (tsn2_acc(v)->get == TSN2_UNDEF) { tsn2_throw_type_r("'%s' was defined without a getter", tsn2_str_cstr(tsn2_s(name))); return TSN2_UNDEF; }
    return tsn2_acc_get(v, o);
  }
  return v;
}
TSN2_FN TsnV tsn2_priv_set(TsnV o, TsnV name, TsnV v) {
  int j = tsn2_priv_find(o, name);
  if (j < 0 && tsn2_nullish(o)) { tsn2_throw_type2("Cannot set properties of %s (setting '%s')", o == TSN2_UNDEF ? "undefined" : "null", tsn2_str_cstr(tsn2_s(name))); return TSN2_UNDEF; }
  if (j < 0) { tsn2_throw_type_r("Cannot write private member %s to an object whose class did not declare it", tsn2_str_cstr(tsn2_s(name))); return TSN2_UNDEF; }
  TsnObj2 *p = tsn2_o(o);
  uint8_t a = tsn2_hc_attr(p->hc, (uint32_t)j);
  if (a & TSN2_A_ACC) {
    if (tsn2_acc(*tsn2_slot(p, (uint32_t)j))->set == TSN2_UNDEF) { tsn2_throw_type_r("'%s' was defined without a setter", tsn2_str_cstr(tsn2_s(name))); return TSN2_UNDEF; }
    tsn2_call(tsn2_acc(*tsn2_slot(p, (uint32_t)j))->set, o, 1, &v);
    return TSN2_UNDEF;
  }
  if (a & TSN2_A_RO) { tsn2_throw_type_r("%s", "Private method is not writable"); return TSN2_UNDEF; }
  tsn2_kind_w(p, (uint32_t)j, v);
  TsnV *sl = tsn2_slot(p, (uint32_t)j);
  *sl = v;
  tsn2_wb(sl);
  return TSN2_UNDEF;
}
// A constructor adds its private names one by one to instances of the same classes: (class, name) -> the next class, in
// the program's set cache (tsn2_setcache.h; a private name is the key of nothing else, its attributes are its
// declaration's, and no prototype or integrity level stands in the way of adding it, so the entry holds whatever the epoch).
TSN2_FN void tsn2_priv_add(TsnV o, TsnV name, TsnV v, uint8_t a) {
  TsnStr2 *k = tsn2_s(name);
  if (tsn2_scache && tsn2_isobj(o)) {
    TsnObj2 *p = tsn2_o(o); TsnHC2 *h = p->hc; TsnSetE2 *e = tsn2_setc_at(h, k);
    if (e->h == h && e->k == k && e->c && e->c->nkeys <= e->c->cap) { TSN2_ACCN(6); TsnV *s = &p->s[h->nkeys]; *s = v; tsn2_wb(s); p->hc = e->c; return; }
  }
  if (tsn2_priv_find(o, name) >= 0) {
    if (a) tsn2_throw_type_r("%s", "Cannot initialize private methods of class twice on the same object");
    else tsn2_throw_type_r("Cannot initialize %s twice on the same object", tsn2_str_cstr(tsn2_s(name)));
    return;
  }
  TsnHC2 *h = tsn2_o(o)->hc;
  tsn2_obj_addkey_a(o, k, v, a);
  tsn2_setc_put(h, k, tsn2_o(o)->hc, 0);
}
TSN2_FN TsnV tsn2_priv_add_field(TsnV o, TsnV name, TsnV v) { tsn2_priv_add(o, name, v, 0); return TSN2_UNDEF; }
TSN2_FN TsnV tsn2_priv_add_method(TsnV o, TsnV name, TsnV f) { tsn2_priv_add(o, name, f, TSN2_A_RO); return TSN2_UNDEF; }
TSN2_FN TsnV tsn2_priv_add_accessor(TsnV o, TsnV name, TsnV g, TsnV s) {
  TsnV pv = tsn2_acc_new(g, s);   // name is malloc'd (tsn2_new_private)
  tsn2_priv_add(o, name, pv, TSN2_A_ACC);
  return TSN2_UNDEF;
}
TSN2_FN TsnV tsn2_priv_has(TsnV o, TsnV name) {
  if (!tsn2_isobj(o)) { tsn2_throw_type_r("Cannot use 'in' operator to search for '%s' in a primitive", tsn2_str_cstr(tsn2_s(name))); return TSN2_UNDEF; }
  return tsn2_bool(tsn2_priv_find(o, name) >= 0);
}
#endif
