// tsn2_integ.h — changing an object's prototype, integrity levels (preventExtensions / seal / freeze) and the prototype
// epoch (docs/design-v2-ir.md §1.5). Included by tsn2_obj.h after tsn2_class.h.
//
// Everything here is a hidden-class transition; objects never move and slots never change place:
// - [[SetPrototypeOf]]: the object goes to the class with the same keys / attributes / flags whose proto is p. Each class
//   keeps a small table of the classes it went to (matched by their proto pointer, which the collector updates); a miss
//   replays the keys from the shared root for (capacity, kind, p).
// - preventExtensions / seal / freeze: the keys are replayed with the new attributes (seal: NOCONF; freeze: NOCONF and RO
//   for data properties) and the result gets the class flags NOEXT (+ SEALED / FROZEN for array elements, which have no
//   per-element attributes). "Flag" classes are children of the class they flag (same keys, parent = it), so a replay
//   from the root (attribute change, delete) re-applies the flags of the old class (tsn2_hc_relayed).
// - prototypes: an object that becomes the [[Prototype]] of a class gets an unshared class chain of its own (flag PROTO,
//   inherited by every class reached from it). Adding / deleting / changing a key of such an object, changing its
//   prototype or its integrity level increments tsn2_proto_epoch (the validity check of prototype-chain inline caches,
//   w-v2opt). Array elements of prototypes are not covered (an index key on a prototype is not cached).
// Private names (#x) are not properties: integrity levels do not touch them and PrivateFieldAdd works on non-extensible
// objects (V8).
#ifndef TSN2_INTEG_H
#define TSN2_INTEG_H
TSN2_FN uint8_t tsn2_arr_eattr(TsnArr2 *a, uint32_t i);   // (below: an element's attributes)


// the class h with flags f added (same keys; cached per class)
TSN2_FN TsnHC2 *tsn2_hc_flagged(TsnHC2 *h, uint32_t f) {
  if ((h->oflags & f) == f) return h;
  TsnHCRare2 *r = tsn2_hc_rare(h);
  for (uint32_t i = 0; i < r->nftr; i++) if (r->ftr[i]->oflags == (h->oflags | f)) return r->ftr[i];
  TsnHC2 *c = tsn2_hc_new();
  c->nkeys = h->nkeys; c->cap = h->cap; c->kind = h->kind; c->proto = h->proto; c->parent = h;
  c->keys = h->keys; c->attr = h->attr;   // never written in place (transitions copy)
  c->oflags = h->oflags | f; c->ekind = h->ekind;
  if (r->nftr == r->ftrcap) { r->ftrcap = r->ftrcap ? r->ftrcap * 2 : 2; r->ftr = (TsnHC2 **)realloc(r->ftr, sizeof(TsnHC2 *) * r->ftrcap); }
  r->ftr[r->nftr++] = c;
  return c;
}
// the empty class a chain starts from (flag classes have parent = the class they flag, so this is the empty root)
TSN2_FN TsnHC2 *tsn2_hc_base(TsnHC2 *h) { while (h->parent) h = h->parent; return h; }
// replay old's keys from h; attrs (NULL: old's) gives each key's attributes
TSN2_FN TsnHC2 *tsn2_hc_replay(TsnHC2 *h, const TsnHC2 *old, const uint8_t *attrs) {
  return tsn2_hc_add_n(h, old->nkeys, old->keys, attrs ? attrs : old->attr);
}
// old's keys replayed from its own root with new attributes, keeping old's integrity flags (DefineOwnProperty of an
// existing key). Slots do not move: the keys keep their positions.
TSN2_FN TsnHC2 *tsn2_hc_relayed(TsnHC2 *old, const uint8_t *attrs) {
  if (old->oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;
  return tsn2_hc_flagged(tsn2_hc_replay(tsn2_hc_base(old), old, attrs), old->oflags & (TSN2_HC_INTEG | TSN2_HC_SEALMASK));   // (a sealed built-in stays so)
}

// shared roots: one empty class per (capacity, kind, proto, elements kind) — the classes [[SetPrototypeOf]] reaches, and the
// instances a constructor makes with a prototype that is not its default one (class E extends Error: every E has one class).
// A hash table, as classes are never freed and the list only grows.
TSN2_VAR TsnHC2 **tsn2_proots; TSN2_VAR uint32_t tsn2_nproots; TSN2_VAR uint32_t tsn2_cproots;   // (capacity: a power of 2)
TSN2_FN uint32_t tsn2_proot_at(uint32_t cap, uint32_t kind, TsnObj2 *p, uint32_t ek) {
  uint32_t i = (uint32_t)((((uintptr_t)p >> 3) ^ (uintptr_t)cap << 40 ^ (uintptr_t)kind << 48 ^ (uintptr_t)ek << 60) * 0x9E3779B97F4A7C15ull >> 32) & (tsn2_cproots - 1);
  for (;; i = (i + 1) & (tsn2_cproots - 1)) { TsnHC2 *r = tsn2_proots[i]; if (!r || (r->proto == p && r->cap == cap && r->kind == kind && r->ekind == ek)) return i; }
}
TSN2_FN TsnHC2 *tsn2_hc_proot_ek(uint32_t cap, uint32_t kind, TsnObj2 *p, uint32_t ek) {
  if (2 * (tsn2_nproots + 1) > tsn2_cproots) {
    TsnHC2 **o = tsn2_proots; uint32_t n = tsn2_cproots;
    tsn2_cproots = n ? 2 * n : 64;
    tsn2_proots = (TsnHC2 **)calloc(tsn2_cproots, sizeof *o);
    if (!tsn2_proots) tsn2_oom();
    for (uint32_t i = 0; i < n; i++) if (o[i]) tsn2_proots[tsn2_proot_at(o[i]->cap, o[i]->kind, o[i]->proto, o[i]->ekind)] = o[i];
    free(o);
  }
  uint32_t i = tsn2_proot_at(cap, kind, p, ek);
  if (tsn2_proots[i]) return tsn2_proots[i];
  TsnHC2 *r = tsn2_hc_new(); r->cap = cap; r->kind = kind; r->proto = p; r->ekind = ek;
  tsn2_proots[i] = r; tsn2_nproots++;
  tsn2_mark_proto(p);   // (may make more classes: after the table has this one)
  return r;
}
TSN2_FN TsnHC2 *tsn2_hc_proot(uint32_t cap, uint32_t kind, TsnObj2 *p) { return tsn2_hc_proot_ek(cap, kind, p, 0); }
// a new unshared root (an object that is a prototype)
TSN2_FN TsnHC2 *tsn2_hc_private_root(uint32_t cap, uint32_t kind, TsnObj2 *p) {
  TsnHC2 *r = tsn2_hc_new(); r->cap = cap; r->kind = kind; r->proto = p; r->oflags = TSN2_HC_PROTO;
  tsn2_mark_proto(p);
  return r;
}
// the class with h's keys, attributes and flags whose [[Prototype]] is p
TSN2_FN TsnHC2 *tsn2_hc_with_proto(TsnHC2 *h, TsnObj2 *p) {
  if (h->proto == p) return h;
  if (h->oflags & TSN2_HC_PROTO)   // unshared: a new chain of its own
    { TsnHC2 *r = tsn2_hc_private_root(h->cap, h->kind, p); r->ekind = h->ekind; return tsn2_hc_flagged(tsn2_hc_replay(r, h, NULL), h->oflags & (TSN2_HC_INTEG | TSN2_HC_SEALMASK)); }
  TsnHCRare2 *r = tsn2_hc_rare(h);
  for (uint32_t i = 0; i < r->nptr; i++) if (r->ptr[i]->proto == p) return r->ptr[i];
  TsnHC2 *c = tsn2_hc_flagged(tsn2_hc_replay(tsn2_hc_proot_ek(h->cap, h->kind, p, h->ekind), h, NULL), h->oflags & TSN2_HC_INTEG);
  if (r->nptr == r->ptrcap) { r->ptrcap = r->ptrcap ? r->ptrcap * 2 : 2; r->ptr = (TsnHC2 **)realloc(r->ptr, sizeof(TsnHC2 *) * r->ptrcap); }
  r->ptr[r->nptr++] = c;
  return c;
}
// o becomes a prototype: an unshared class chain (no-op when it has one, and for proxies, which no cache ever holds)
TSN2_FN void tsn2_mark_builtin(TsnObj2 *p) {
  if (!p) return;
  tsn2_mark_proto(p);
  if (p->hc->oflags & TSN2_HC_PROTO) p->hc->oflags |= TSN2_HC_BUILTIN;   // (the class is the object's own)
}
TSN2_FN void tsn2_mark_proto(TsnObj2 *p) {
  if (!p) return;
  tsn2_gc_pin(p);
  if (p->hc->nkeys > p->hc->cap && p->hc->cap) tsn2_gc_pin((void *)(uintptr_t)p->s[p->hc->cap - 1]);
  if ((p->hc->oflags & TSN2_HC_PROTO) || p->hc->kind == TSN2_K_PROXY || p->hc->kind == TSN2_K_ACCPAIR) return;
  TsnHC2 *h = p->hc;
  if (h->oflags & TSN2_HC_DICT) { h->oflags |= TSN2_HC_PROTO; tsn2_proto_epoch++; return; }   // already its own class (tsn2_dict.h)
  TsnHC2 *r = tsn2_hc_new(); r->cap = h->cap; r->kind = h->kind; r->proto = h->proto; r->oflags = TSN2_HC_PROTO; r->ekind = h->ekind;
  p->hc = tsn2_hc_flagged(tsn2_hc_replay(r, h, NULL), h->oflags & TSN2_HC_INTEG);
}

// ---- the C API (Object.* / Reflect.* / __proto__ / object literals call these) ----
TSN2_FN bool tsn2_proxy_setproto(TsnObj2 *p, TsnV proto);   // tsn2_integ_lib.h
TSN2_FN bool tsn2_proxy_prevent_ext(TsnObj2 *p);
TSN2_FN bool tsn2_proxy_isext(TsnObj2 *p);

// OrdinarySetPrototypeOf: false when o is not extensible (and p differs) or p's chain reaches o (a cycle)
TSN2_FN bool tsn2_setproto(TsnV ov, TsnV pv) {
  tsn2_ctr_note(ov, 1);
  TsnObj2 *o = tsn2_o(ov), *p = pv == TSN2_NULL ? NULL : tsn2_o(pv);
  if (o->hc->kind == TSN2_K_PROXY) return tsn2_pxh.setproto(o, pv);
  if (o->hc->proto == p) return true;
  if (o->hc->oflags & TSN2_HC_NOEXT || o->hc->kind == TSN2_K_MODNS) return false;
  for (TsnObj2 *q = p; q; q = q->hc->proto) {
    if (q == o) return false;
    if (q->hc->kind == TSN2_K_PROXY) break;   // a proxy ends the cycle check (spec: its [[GetPrototypeOf]] is not called)
  }
  TSN2_SEAL_CHK(o, NULL, "setPrototypeOf");
  if (o->hc->oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;
  if (o->hc->oflags & TSN2_HC_DICT) { o->hc->proto = p; tsn2_wb(&o->hc->proto); tsn2_mark_proto(p); return true; }   // its own class, in place (tsn2_dict.h)
  o->hc = tsn2_hc_with_proto(o->hc, p);
  return true;
}
TSN2_FN bool tsn2_is_extensible_o(TsnObj2 *o) {
  if (o->hc->kind == TSN2_K_PROXY) return tsn2_pxh.isext(o);
  return !(o->hc->oflags & TSN2_HC_NOEXT) && o->hc->kind != TSN2_K_MODNS;
}
// level 0: preventExtensions, 1: seal, 2: freeze. A function keeps `name` / `length` outside its keys (tsn2_fnlen.h) and
// makes `prototype` on first use (tsn2_fn_lazy): the prototype is made here first (an ordinary function has it from
// creation), and the two virtual keys are non-configurable once the class is flagged SEALED (tsn2_fn_virtual_desc).
// tsn2_integrity's cache: (class, level) -> the class it goes to (classes are never freed; transitions never change)
typedef struct { const TsnHC2 *h; TsnHC2 *c; } TsnIntegC2;
TSN2_VAR TsnIntegC2 *tsn2_integc;
#define TSN2_INTEGC_N 256
TSN2_FN bool tsn2_integrity(TsnV ov, int level) {
  tsn2_ctr_note(ov, 2);
  TsnObj2 *o = tsn2_o(ov);
  if (o->hc->kind == TSN2_K_PROXY) {
    if (level) { tsn2_unsup("Object.seal / Object.freeze of a Proxy"); return false; }
    return tsn2_pxh.prevent_ext(o);
  }
  if (o->hc->kind == TSN2_K_MODNS) {   // never extensible; exports are writable, enumerable, non-configurable
    TsnArr2 *ks = tsn2_modns_keys_arr(o);
    if (level >= 2 && ks->len) { tsn2_throw_type_r("Cannot redefine property: %s", tsn2_str_cstr(tsn2_s(tsn2_arr_get(ks, 0)))); return false; }
    return true;
  }
  if (o->hc->kind == TSN2_K_FUNC) { tsn2_fn_lazy(ov); o = tsn2_o(ov); }   // its `prototype` exists before the keys are flagged
  TsnHC2 *h = o->hc;
  uint32_t f = TSN2_HC_NOEXT | (level >= 1 ? TSN2_HC_SEALED : 0) | (level >= 2 ? TSN2_HC_FROZEN : 0);
  if (h->oflags & TSN2_HC_DICT) {   // a dictionary's own class: attributes and flags in place (tsn2_dict.h)
    if (level) {
      uint8_t *a = tsn2_dict_attrs(ov);
      o = tsn2_o(ov); h = o->hc;
      for (uint32_t i = 0; i < h->nkeys; i++) if (!tsn2_key_private(h->keys[i])) a[i] |= (uint8_t)(TSN2_A_NOCONF | (level >= 2 && !(a[i] & TSN2_A_ACC) ? TSN2_A_RO : 0));
    }
    if (h->oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;
    h->oflags |= f;
    return true;
  }
  // (cached per class and level: the result is a function of the class alone; not an unshared prototype's class)
  TsnIntegC2 *ce = NULL;
  if (!(h->oflags & TSN2_HC_PROTO) && h->kind != TSN2_K_FUNC) {
    if (!tsn2_integc) { tsn2_integc = (TsnIntegC2 *)calloc(3 * TSN2_INTEGC_N, sizeof *tsn2_integc); if (!tsn2_integc) tsn2_oom(); }
    ce = &tsn2_integc[(uint32_t)level * TSN2_INTEGC_N + ((((uintptr_t)h >> 4) * 0x9E3779B1u) >> 8 & (TSN2_INTEGC_N - 1))];
    if (ce->h == h) { o->hc = ce->c; return true; }
  }
  TsnHC2 *h0 = h;
  if (level) {
    uint8_t *a = (uint8_t *)malloc(h->nkeys ? h->nkeys : 1);
    bool same = true;
    for (uint32_t i = 0; i < h->nkeys; i++) {
      uint8_t x = tsn2_hc_attr(h, i);
      a[i] = tsn2_key_private(h->keys[i]) ? x : (uint8_t)(x | TSN2_A_NOCONF | (level >= 2 && !(x & TSN2_A_ACC) ? TSN2_A_RO : 0));
      same &= a[i] == x;
    }
    if (!same) h = tsn2_hc_relayed(h, a);
    free(a);
  }
  if (o->hc->oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;
  o->hc = tsn2_hc_flagged(h, f);
  if (ce) { ce->h = h0; ce->c = o->hc; }
  return true;
}
TSN2_FN bool tsn2_prevent_ext(TsnV o) { return tsn2_integrity(o, 0); }
TSN2_FN bool tsn2_seal(TsnV o) { return tsn2_integrity(o, 1); }
TSN2_FN bool tsn2_freeze(TsnV o) { return tsn2_integrity(o, 2); }
// TestIntegrityLevel (V8: an array's length is not looked at)
TSN2_FN bool tsn2_test_integrity(TsnV ov, int level) {
  TsnObj2 *o = tsn2_o(ov);
  if (tsn2_is_extensible_o(o)) return false;
  if (o->hc->kind == TSN2_K_PROXY) { tsn2_unsup("Object.isSealed / Object.isFrozen of a Proxy"); return false; }
  TsnHC2 *h = o->hc;
  if (h->kind == TSN2_K_MODNS) return level < 2 || !tsn2_modns_keys_arr(o)->len;
  // a function's virtual `name` / `length` are configurable until the class is flagged SEALED / FROZEN (tsn2_fnlen.h)
  if (h->kind == TSN2_K_FUNC && !(h->oflags & TSN2_HC_SEALED) &&
      (tsn2_hc_find(h, tsn2_k_name) < 0 || tsn2_hc_find(h, tsn2_k_length) < 0)) return false;
  for (uint32_t i = 0; i < h->nkeys; i++) {
    if (tsn2_key_private(h->keys[i])) continue;
    uint8_t x = tsn2_hc_attr(h, i);
    if (!(x & TSN2_A_NOCONF)) return false;
    if (level >= 2 && !(x & (TSN2_A_ACC | TSN2_A_RO))) return false;
  }
  if (h->kind == TSN2_K_ARRAY && !(h->oflags & (level >= 2 ? TSN2_HC_FROZEN : TSN2_HC_SEALED))) {
    TsnArr2 *a = (TsnArr2 *)o;
    for (uint32_t i = 0; i < a->len; i++) if (tsn2_arr_get(a, i) != TSN2_HOLE) {
      uint8_t x = tsn2_arr_eattr(a, i);
      if (!(x & TSN2_A_NOCONF) || (level >= 2 && !(x & TSN2_A_RO))) return false;
    }
  }
  return true;
}
TSN2_FN bool tsn2_is_extensible_v(TsnV o) { return tsn2_isobj(o) && tsn2_is_extensible_o(tsn2_o(o)); }
TSN2_FN bool tsn2_is_sealed(TsnV o) { return !tsn2_isobj(o) || tsn2_test_integrity(o, 1); }
TSN2_FN bool tsn2_is_frozen(TsnV o) { return !tsn2_isobj(o) || tsn2_test_integrity(o, 2); }

// ---- TypeErrors of the strict-mode writes V8 reports (messages as Node 24) ----
// V8's description of a receiver: '#<Ctor>' / '[object Array]' / '[object Object]' (null prototype)
TSN2_FN TSN2_RCOLD const char *tsn2_obj_desc(TsnObj2 *o, char *buf, size_t n) {
  if (o->hc->kind == TSN2_K_ARRAY) return "[object Array]";
  if (o->hc->kind == TSN2_K_MODNS) return "[object Module]";
  if (o->hc->kind == TSN2_K_PRIMW) { snprintf(buf, n, "[object %s]", tsn2_primw_type(((TsnPrimW2 *)o)->prim)); return buf; }
  if (o->hc->kind == TSN2_K_FUNC) tsn2_unsupported("the TypeError text of a write to a function (it quotes the function's source)");
  const char *c = tsn2_ctor_name(o);
  if (!c) return "[object Object]";
  snprintf(buf, n, "#<%s>", c);
  return buf;
}
TSN2_FN void tsn2_gwatch(TsnObj2 *o, TsnStr2 *k); TSN2_FN void tsn2_gwatch_stop(TsnObj2 *o, TsnStr2 *k);   // tsn2_gwatch.h
TSN2_FN TSN2_RCOLD void tsn2_throw_ro_o(TsnStr2 *k, TsnObj2 *o) {
  tsn2_gwatch(o, k);
  char b[256], *key = tsn2_key_text(k);
  tsn2_throw_type2("Cannot assign to read only property '%s' of object '%s'", key, tsn2_obj_desc(o, b, sizeof b));
  free(key);
}
TSN2_FN TSN2_RCOLD void tsn2_throw_noext(TsnStr2 *k, bool define) {
  tsn2_key_error(k, define ? "Cannot define property %s, object is not extensible" : "Cannot add property %s, object is not extensible");
}
TSN2_FN TSN2_RCOLD void tsn2_throw_nodelete(TsnStr2 *k, TsnObj2 *o) {
  char b[256], m[512];
  snprintf(m, sizeof m, "Cannot delete property '%s' of %s", tsn2_str_cstr(k), tsn2_obj_desc(o, b, sizeof b));
  tsn2_throw_type_r("%s", m);
}
// (raises the TypeError through the pending-exception flag; true for `return tsn2_arr_fail(...)`)
TSN2_FN TSN2_RCOLD bool tsn2_arr_fail(int what, uint32_t i) {
  char m[128];
  if (what == 1) snprintf(m, sizeof m, "Cannot assign to read only property '%u' of object '[object Array]'", i);
  else if (what == 2) snprintf(m, sizeof m, "Cannot add property %u, object is not extensible", i);
  else if (what == 3) snprintf(m, sizeof m, "Cannot delete property '%u' of [object Array]", i);
  else snprintf(m, sizeof m, "%s", "Cannot assign to read only property 'length' of object '[object Array]'");
  tsn2_throw_type_r("%s", m);
  return true;
}
#define TSN2_AF_RO 1
#define TSN2_AF_ADD 2
#define TSN2_AF_DEL 3
#define TSN2_AF_LEN 4
// ---- per-element attributes of an array ----
// Object.defineProperty of an element with writable / configurable false (valtio's snapshots: non-writable elements)
// gives the array the class flag TSN2_HC_EATTR (part of TSN2_HC_INTEG: every fast element write takes the checked way)
// and an entry here: the TSN2_A_RO / TSN2_A_NOCONF bits per index. Not enumerable and accessor elements are refused.
// The table is weak (malloc'd, so not scanned; tsn2_eattr_sweep drops the arrays that died). Nothing past the length
// carries bits: a length that shrinks clears them (tsn2_arr_len_set_fails), a delete clears its index, and the mutating
// Array.prototype methods take the generic steps on such an array (TSN2_ARR_GENERIC: [[Set]] / [[Delete]] check each).
typedef struct { TsnArr2 *a; uint32_t n; uint8_t *at; uint8_t lenro; } TsnEAttr2;   // lenro: the length is read-only (Object.defineProperty(a, "length", { writable: false }); the elements stay writable)
TSN2_VAR TsnEAttr2 *tsn2_eattr_tab; TSN2_VAR uint32_t tsn2_eattr_cap; TSN2_VAR uint32_t tsn2_eattr_n;
static inline uint32_t tsn2_eattr_h(const TsnArr2 *a) { return (uint32_t)(((uint64_t)(uintptr_t)a * 0x9E3779B97F4A7C15ull) >> 40); }
TSN2_FN TsnEAttr2 *tsn2_eattr_find(const TsnArr2 *a) {
  if (!tsn2_eattr_n) return NULL;
  for (uint32_t j = tsn2_eattr_h(a) & (tsn2_eattr_cap - 1); tsn2_eattr_tab[j].a; j = (j + 1) & (tsn2_eattr_cap - 1))
    if (tsn2_eattr_tab[j].a == a) return &tsn2_eattr_tab[j];
  return NULL;
}
// (re)hash the live entries into a table of nc slots
TSN2_FN TSN2_RCOLD void tsn2_eattr_rehash(uint32_t nc, bool (*alive)(const void *)) {
  TsnEAttr2 *nt = (TsnEAttr2 *)calloc(nc, sizeof *nt);
  if (!nt) tsn2_oom();
  uint32_t n = 0;
  for (uint32_t i = 0; i < tsn2_eattr_cap; i++) {
    TsnEAttr2 e = tsn2_eattr_tab[i];
    if (!e.a) continue;
    if (alive && !alive(e.a)) { free(e.at); continue; }
    uint32_t j = tsn2_eattr_h(e.a) & (nc - 1);
    while (nt[j].a) j = (j + 1) & (nc - 1);
    nt[j] = e; n++;
  }
  free(tsn2_eattr_tab); tsn2_eattr_tab = nt; tsn2_eattr_cap = nc; tsn2_eattr_n = n;
}
TSN2_FN bool tsn2_gc_alive_p(const void *p);
TSN2_FN TSN2_RCOLD void tsn2_eattr_sweep(void) {
  if (!tsn2_eattr_n) return;
  bool dead = false;
  for (uint32_t i = 0; i < tsn2_eattr_cap && !dead; i++) dead = tsn2_eattr_tab[i].a && !tsn2_gc_alive_p(tsn2_eattr_tab[i].a);
  if (dead) tsn2_eattr_rehash(tsn2_eattr_cap, tsn2_gc_alive_p);
}
// the attributes of element i of a (it exists): the class flags' and its own
TSN2_FN uint8_t tsn2_arr_eattr(TsnArr2 *a, uint32_t i) {
  uint32_t f = a->hc->oflags;
  uint8_t r = f & TSN2_HC_FROZEN ? TSN2_A_RO | TSN2_A_NOCONF : f & TSN2_HC_SEALED ? TSN2_A_NOCONF : 0;
  if (f & TSN2_HC_EATTR) { TsnEAttr2 *e = tsn2_eattr_find(a); if (e && i < e->n) r |= e->at[i]; }
  return r;
}
// the entry of a (made when there is none)
TSN2_FN TSN2_RCOLD TsnEAttr2 *tsn2_eattr_make(TsnArr2 *a) {
  tsn2_gc_pin(a);
  TsnEAttr2 *e = tsn2_eattr_find(a);
  if (e) return e;
  if (!tsn2_eattr_cap) tsn2_gc_after_mark(tsn2_eattr_sweep);
  if (2 * (tsn2_eattr_n + 1) > tsn2_eattr_cap) tsn2_eattr_rehash(tsn2_eattr_cap ? tsn2_eattr_cap * 2 : 16, NULL);
  uint32_t j = tsn2_eattr_h(a) & (tsn2_eattr_cap - 1);
  while (tsn2_eattr_tab[j].a) j = (j + 1) & (tsn2_eattr_cap - 1);
  e = &tsn2_eattr_tab[j]; e->a = a; e->n = 0; e->at = NULL; e->lenro = 0; tsn2_eattr_n++;
  return e;
}
// the length of a is read-only (an array with element attributes only: the class flag TSN2_HC_EATTR is its mark)
TSN2_FN TSN2_RCOLD __attribute__((noinline)) bool tsn2_arr_lenro(TsnArr2 *a) {
  if (!(a->hc->oflags & TSN2_HC_EATTR)) return false;
  TsnEAttr2 *e = tsn2_eattr_find(a);
  return e && e->lenro;
}
TSN2_FN TSN2_RCOLD void tsn2_arr_lenro_set(TsnArr2 *a) {
  tsn2_eattr_make(a)->lenro = 1;
  if (!(a->hc->oflags & TSN2_HC_EATTR)) {
    if (a->hc->oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;
    a->hc = tsn2_hc_flagged(a->hc, TSN2_HC_EATTR);
  }
}
// element i of a gets the bits at (TSN2_A_RO / TSN2_A_NOCONF)
TSN2_FN TSN2_RCOLD void tsn2_arr_eattr_set(TsnArr2 *a, uint32_t i, uint8_t at) {
  TsnEAttr2 *e = tsn2_eattr_find(a);
  if (!e) {
    if (!at) return;
    e = tsn2_eattr_make(a);
  }
  if (i >= e->n) {
    if (!at) return;
    uint32_t nn = i + 1 > 2 * e->n ? i + 1 : 2 * e->n;
    uint8_t *na = (uint8_t *)realloc(e->at, nn);
    if (!na) tsn2_oom();
    memset(na + e->n, 0, nn - e->n); e->at = na; e->n = nn;
  }
  e->at[i] = at;
  if (!(a->hc->oflags & TSN2_HC_EATTR)) {
    if (a->hc->oflags & TSN2_HC_PROTO) tsn2_proto_epoch++;
    a->hc = tsn2_hc_flagged(a->hc, TSN2_HC_EATTR);
  }
}
// the length becomes n: no bits at n and past
TSN2_FN TSN2_RCOLD void tsn2_arr_eattr_cut(TsnArr2 *a, uint32_t n) {
  TsnEAttr2 *e = (a->hc->oflags & TSN2_HC_EATTR) ? tsn2_eattr_find(a) : NULL;
  if (e && n < e->n) memset(e->at + n, 0, e->n - n);
}
// [[Set]] of element i of an array with an integrity level: 0 = allowed, else the failure (TSN2_AF_*)
TSN2_FN TSN2_RCOLD int tsn2_arr_elem_set_fails(TsnArr2 *a, uint32_t i) {
  uint32_t f = a->hc->oflags;
  if (i < a->len && tsn2_arr_get(a, i) != TSN2_HOLE)
    return (f & TSN2_HC_FROZEN) || ((f & TSN2_HC_EATTR) && (tsn2_arr_eattr(a, i) & TSN2_A_RO)) ? TSN2_AF_RO : 0;
  return (f & TSN2_HC_NOEXT) ? TSN2_AF_ADD : (f & TSN2_HC_EATTR) && i >= a->len && tsn2_arr_lenro(a) ? TSN2_AF_LEN : 0;   // (a read-only length: V8 names the length)
}
// `a.length = n` on an array with an integrity level (0 = allowed; then the element bits at n and past are cleared)
TSN2_FN TSN2_RCOLD int tsn2_arr_len_set_fails(TsnArr2 *a, uint32_t n, uint32_t *at) {
  uint32_t f = a->hc->oflags;
  if ((f & TSN2_HC_FROZEN) || ((f & TSN2_HC_EATTR) && tsn2_arr_lenro(a))) return TSN2_AF_LEN;
  if (f & (TSN2_HC_SEALED | TSN2_HC_EATTR))
    for (uint32_t i = a->len; i-- > n;) if (tsn2_arr_get(a, i) != TSN2_HOLE && (tsn2_arr_eattr(a, i) & TSN2_A_NOCONF)) {
      // ArraySetLength deletes from the end and stops at the first element it cannot delete: the length is past it
      *at = i;
      if (i + 1 < a->len) { tsn2_arr_eattr_cut(a, i + 1); tsn2_arr_setlen_p(a, i + 1); }
      return TSN2_AF_DEL;
    }
  if (f & TSN2_HC_EATTR) tsn2_arr_eattr_cut(a, n);
  return 0;
}
// the mutating Array.prototype methods on an array with an integrity level: throw what V8 throws first, or return.
// op: 'p' push(argc), 'o' pop, 's' shift, 'u' unshift(argc), 'r' reverse, 't' sort, 'f' fill [x, y), 'x' splice(start x,
// deleteCount y, argc items)
TSN2_FN TSN2_RCOLD bool tsn2_arr_wcheck_slow(TsnArr2 *a, char op, uint32_t x, uint32_t y, uint32_t argc) {
  uint32_t f = a->hc->oflags, len = a->len;
  if (!(f & (TSN2_HC_NOEXT | TSN2_HC_SEALED | TSN2_HC_FROZEN))) return false;   // (element attributes: the methods take the generic steps)
  bool F = f & TSN2_HC_FROZEN, S = f & TSN2_HC_SEALED;
  #define EX(i) (tsn2_arr_get(a, (i)) != TSN2_HOLE)
  switch (op) {
  case 'p': if (argc) return tsn2_arr_fail(TSN2_AF_ADD, len); if (F) return tsn2_arr_fail(TSN2_AF_LEN, 0); return false;
  case 'u': if (argc) return tsn2_arr_fail(TSN2_AF_ADD, len + argc - 1); if (F) return tsn2_arr_fail(TSN2_AF_LEN, 0); return false;
  case 'o':
    if (!len) { if (F) return tsn2_arr_fail(TSN2_AF_LEN, 0); return false; }
    if (S && EX(len - 1)) return tsn2_arr_fail(TSN2_AF_DEL, len - 1);
    if (F) return tsn2_arr_fail(TSN2_AF_LEN, 0);
    return false;
  case 's':
    if (!len) { if (F) return tsn2_arr_fail(TSN2_AF_LEN, 0); return false; }
    for (uint32_t k = 1; k < len; k++) {   // a[k-1] = a[k] or delete a[k-1]
      if (EX(k)) { int r = tsn2_arr_elem_set_fails(a, k - 1); if (r) return tsn2_arr_fail(r, k - 1); }
      else if (S && EX(k - 1)) return tsn2_arr_fail(TSN2_AF_DEL, k - 1);
    }
    if (S && EX(len - 1)) return tsn2_arr_fail(TSN2_AF_DEL, len - 1);
    if (F) return tsn2_arr_fail(TSN2_AF_LEN, 0);
    return false;
  case 'r':
    for (uint32_t i = 0, j = len ? len - 1 : 0; i < j; i++, j--) {
      bool le = EX(i), ue = EX(j);
      if (le && ue) { if (F) return tsn2_arr_fail(TSN2_AF_RO, i); }
      else if (ue) return tsn2_arr_fail(TSN2_AF_ADD, i);
      else if (le) { if (S) return tsn2_arr_fail(TSN2_AF_DEL, i); return tsn2_arr_fail(TSN2_AF_ADD, j); }
    }
    return false;
  case 't': {
    uint32_t n = 0;
    for (uint32_t i = 0; i < len; i++) n += EX(i);
    if (F && n >= 2) return tsn2_arr_fail(TSN2_AF_RO, 0);
    for (uint32_t i = 0; i < n; i++) if (!EX(i)) return tsn2_arr_fail(TSN2_AF_ADD, i);
    if (S) for (uint32_t i = len; i-- > n;) if (EX(i)) return tsn2_arr_fail(TSN2_AF_DEL, i);
    return false;
  }
  case 'f':
    for (uint32_t i = x; i < y; i++) { int r = tsn2_arr_elem_set_fails(a, i); if (r) return tsn2_arr_fail(r, i); }
    return false;
  case 'x': {
    uint32_t s = x, dc = y, ni = argc, after = len - s - dc;
    if (ni > dc && after) return tsn2_arr_fail(TSN2_AF_ADD, len + ni - dc - 1);
    if (ni < dc) {
      for (uint32_t k = s; k < len - dc; k++) {   // a[k+ni] = a[k+dc] or delete
        if (EX(k + dc)) { int r = tsn2_arr_elem_set_fails(a, k + ni); if (r) return tsn2_arr_fail(r, k + ni); }
        else if (S && EX(k + ni)) return tsn2_arr_fail(TSN2_AF_DEL, k + ni);
      }
      if (S) for (uint32_t k = len; k-- > len - dc + ni;) if (EX(k)) return tsn2_arr_fail(TSN2_AF_DEL, k);
    } else if (ni > dc) {
      for (uint32_t k = len - dc; k-- > s;) {   // a[k+ni-dc... moves from the end
        uint32_t to = k + ni;
        if (EX(k + dc)) { int r = tsn2_arr_elem_set_fails(a, to); if (r) return tsn2_arr_fail(r, to); }
      }
    }
    for (uint32_t i = 0; i < ni; i++) { int r = tsn2_arr_elem_set_fails(a, s + i); if (r) return tsn2_arr_fail(r, s + i); }
    if (F && ni == dc) return tsn2_arr_fail(TSN2_AF_LEN, 0);
    return false;
  }
  }
  #undef EX
  return false;
}
// true: a TypeError is pending (or a is NULL: the receiver was not an array and that error is pending)
static inline bool tsn2_arr_wcheck(TsnArr2 *a, char op, uint32_t x, uint32_t y, uint32_t argc) {
  if (!a) return true;
  return (a->hc->oflags & TSN2_HC_INTEG) && tsn2_arr_wcheck_slow(a, op, x, y, argc);
}

// why an ordinary [[Set]] of k on recv returned false (strict mode: the TypeError V8 reports)
TSN2_FN TSN2_RCOLD void tsn2_set_failed(TsnV recv, TsnStr2 *k) {
  if (!tsn2_isobj(recv)) { tsn2_unsup("a failed [[Set]] on a primitive receiver"); return; }
  TsnObj2 *r = tsn2_o(recv);
  if (r->hc->kind == TSN2_K_ARRAY) {
    int64_t i = tsn2_index_key(k); int e;
    if (i >= 0 && (e = tsn2_arr_elem_set_fails((TsnArr2 *)r, (uint32_t)i))) { tsn2_arr_fail(e, (uint32_t)i); return; }
    if (k == tsn2_k_length) { tsn2_arr_fail(TSN2_AF_LEN, 0); return; }
  }
  int j = tsn2_hc_find(r->hc, k);
  if (j < 0 && (r->hc->oflags & TSN2_HC_NOEXT)) { tsn2_throw_noext(k, false); return; }
  if (j >= 0 && (tsn2_hc_attr(r->hc, (uint32_t)j) & TSN2_A_ACC)) { tsn2_throw_getter_only(k, recv); return; }
  if (r->hc->kind == TSN2_K_FUNC) {
    tsn2_key_error(k, "Cannot assign to read only property '%s' of function");
    return;
  }
  tsn2_throw_ro_o(k, r);
}

// `{ __proto__: v }` in an object literal: [[SetPrototypeOf]] when v is an object or null (else ignored)
TSN2_FN TsnV tsn2_lit_proto(TsnV o, TsnV v) {
  if (tsn2_isobj(v) || v == TSN2_NULL) tsn2_setproto(o, v);
  return TSN2_UNDEF;
}
#endif
