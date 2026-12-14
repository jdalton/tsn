// tsn2_elem.h — element reads and `.length` at the program's sites: the common receiver (an ordinary array with an index in
// range, a string's or an array's length) inline in the generated code, one kind test and a load; everything else goes to the
// out-of-line paths as before (tsn2_get_elem, tsn2p_get_elemn's typed arrays, tsn2p_getlen). Included by tsn2_node.h after
// tsn2_bytes.h. (REPORT-v2rt §7)
#ifndef TSN2_ELEM_H
#define TSN2_ELEM_H

// element d of o when o is an ordinary array, d an index below its length and the element not a hole (the fast path of
// tsn2_get_elem, the same tests)
static inline __attribute__((always_inline)) bool tsn2p_get_elem_at(TsnV o, double d, TsnV *out) {
  if (!tsn2_isobj(o) || tsn2_o(o)->hc->kind != TSN2_K_ARRAY) return false;
  const TsnArr2 *a = (const TsnArr2 *)tsn2_o(o);
  if (!(d >= 0 && d < a->len)) return false;
  uint32_t i = (uint32_t)d;
  if (d != i) return false;
  TsnV v = tsn2_arr_get(a, i);
  if (v == TSN2_HOLE) return false;
  *out = v;
  return true;
}
// LOp::GetElemV, k a number (emit_c.rs)
static inline __attribute__((always_inline)) TsnV tsn2p_get_elema(TsnV o, TsnV k) {
  TsnV v;
  if (__builtin_expect(tsn2p_get_elem_at(o, tsn2_d(k), &v), 1)) return v;
  return tsn2p_get_elemn(o, k);
}
// LOp::GetElemV, k any value
static inline __attribute__((always_inline)) TsnV tsn2p_get_elemv(TsnV o, TsnV k) {
  TsnV v;
  if (__builtin_expect(tsn2_isnum(k) && tsn2p_get_elem_at(o, tsn2_d(k), &v), 1)) return v;
#if !defined(TSN2_MULTI) && !defined(TSN2_ACC)
  // Reuse the slot from a for-in step or an in check, as in tsn2_get_elem. Compare both
  // identities since either the key or the receiver's class can change between the two.
  if (tsn2_isstr(k) && tsn2_isobj(o)) {
    TsnObj2 *p = tsn2_o(o);
    if (tsn2_s(k) == tsn2_forin_last.k && p->hc == tsn2_forin_last.h && tsn2_forin_last.off)
      return *(TsnV *)(void *)((char *)p + tsn2_forin_last.off);
    if (tsn2_s(k) == tsn2_has_last.k && p->hc == tsn2_has_last.h && tsn2_has_last.off)
      return *(TsnV *)(void *)((char *)p + tsn2_has_last.off);
  }
#endif
  return tsn2_get_elem(o, k);
}
// The same two with a string receiver inline as well (`s[i]` where the solve does not know s: yaml's lexer reads
// `this.buffer[i]`, a string or an array): a one-byte string's unit i from the one-unit strings' table. In the blocks a
// loop runs and the functions a loop calls directly (src/emit_c_cold.rs: elsewhere the `_o` twin, the array-only read
// above); each is about 45 bytes longer than its twin. (docs/REPORT-v2num.md)
static inline __attribute__((always_inline)) bool tsn2p_str_elem_at(TsnV o, double d, TsnV *out) {
  if (!tsn2_isstr(o)) return false;
  TsnStr2 *s = tsn2_s(o);
  if (s->kind != TSN2_S1 || !(d >= 0 && d < s->len)) return false;
  uint32_t i = (uint32_t)d;
  if (d != i) return false;
  TsnStr2 *u = tsn2_unit_cache[tsn2_s1p(s)[i]];
  if (!u) return false;
  *out = tsn2_sv(u);
  return true;
}
static inline __attribute__((always_inline)) TsnV tsn2p_get_elema2(TsnV o, TsnV k) {
  TsnV v;
  if (tsn2p_get_elem_at(o, tsn2_d(k), &v) || tsn2p_str_elem_at(o, tsn2_d(k), &v)) return v;
  return tsn2p_get_elemn(o, k);
}
static inline __attribute__((always_inline)) TsnV tsn2p_get_elemv2(TsnV o, TsnV k) {
  TsnV v;
  if (tsn2_isnum(k) && (tsn2p_get_elem_at(o, tsn2_d(k), &v) || tsn2p_str_elem_at(o, tsn2_d(k), &v))) return v;
  return tsn2_get_elem(o, k);
}
static inline __attribute__((always_inline)) TsnV tsn2p_get_elema2_o(TsnV o, TsnV k) { return tsn2p_get_elema(o, k); }
static inline __attribute__((always_inline)) TsnV tsn2p_get_elemv2_o(TsnV o, TsnV k) { return tsn2p_get_elemv(o, k); }
// LOp::GetIC of "length" (a site without a method cache), the same way: a string's or an ordinary array's length inline
// where a loop runs the block, the call tsn2_getlen (the same tests first) elsewhere
static inline __attribute__((always_inline)) TsnV tsn2p_getlen2(TsnV o, TsnStr2 *k, TsnIC2 *ic) {
  if (tsn2_isstr(o)) return tsn2_num(tsn2_s(o)->len);
  if (tsn2_isobj(o) && tsn2_o(o)->hc->kind == TSN2_K_ARRAY) return tsn2_num(((const TsnArr2 *)tsn2_o(o))->len);
  return tsn2_getlen(o, k, ic);
}
static inline __attribute__((always_inline)) TsnV tsn2p_getlen2_o(TsnV o, TsnStr2 *k, TsnIC2 *ic) { return tsn2_getlen(o, k, ic); }
// LOp::GetElemV with a module variable's value as the key (src/emit_c.rs): a symbol key of an object through the site's
// cache, as o.name through tsn2p_getm; another value as tsn2p_get_elemv, here and not at the site (pi's .text: +60 kB with the
// array read inline at every such site; a module variable the solve knows to be a number is not a tagged value and never comes here). The cache is for one key, the site's last: a
// different symbol empties it. (The site's struct is in .bss, not the caches' section: the conservative scan of .data/.bss
// keeps that symbol alive, so no other symbol takes its address while the cache names it.) yaml's node[NODE_TYPE] tests
// (NODE_TYPE = Symbol.for(..)) took ~3 % in tsn2_get_elem and the program cache's hash (REPORT-v2bun round 4).
typedef struct TsnPICK2 { TsnPIC2 *pic; TsnStr2 *key; } TsnPICK2;
TSN2_FN __attribute__((noinline)) TsnV tsn2p_get_elem_s(TsnV o, TsnV k, TsnPICK2 *c) {
  if (__builtin_expect(tsn2_issym(k) && tsn2_isobj(o), 1)) {
    TsnStr2 *s = tsn2_sym(k);
    if (__builtin_expect(c->key != s, 0)) { if (c->pic) memset(c->pic, 0, sizeof *c->pic); c->key = s; }
    return tsn2p_getm_any(o, s, &c->pic);
  }
  return tsn2p_get_elemv(o, k);
}
// the same with entry 0 (an own data property) inline: one-file programs (emit_c.rs, TSN_V2_SYMPIC=0 off) — yaml's
// isScalar / isPair / isMap (`node[NODE_TYPE] === SCALAR`) in its duplicate-key scan (REPORT-v2bunrow 2.10)
static inline __attribute__((always_inline)) TsnV tsn2p_get_elem_si(TsnV o, TsnV k, TsnPICK2 *c) {
  TsnPIC2 *p = c->pic;
  if (__builtin_expect(p && tsn2_isobj(o) && tsn2_issym(k) && c->key == tsn2_sym(k), 1)) {
    TsnObj2 *q = tsn2_o(o);
    if (__builtin_expect(q->hc == p->e[0].hc, 1)) {
      int32_t off = p->e[0].off;
      if (off > 0) return *(TsnV *)(void *)((char *)q + off);
      if (off == 0 && p->e[0].ep == tsn2_proto_epoch) return *p->e[0].p;
    }
  }
  return tsn2p_get_elem_s(o, k, c);
}
// o[d] = v when o is an ordinary array, d an index below its length and the array not frozen / sealed (the fast path of
// tsn2_set_elem; tsn2_arr_put does the barrier)
static inline __attribute__((always_inline)) bool tsn2p_set_elem_at(TsnV o, double d, TsnV v) {
  if (!tsn2_isobj(o) || tsn2_o(o)->hc->kind != TSN2_K_ARRAY) return false;
  TsnArr2 *a = (TsnArr2 *)tsn2_o(o);
  if (!(d >= 0 && d < a->len) || (a->hc->oflags & TSN2_HC_INTEG)) return false;
  uint32_t i = (uint32_t)d;
  if (d != i) return false;
  tsn2_arr_put(a, i, v);
  return true;
}
// LOp::SetElemV, k a number: false when the out-of-line store must run
static inline __attribute__((always_inline)) bool tsn2p_set_elema(TsnV o, TsnV k, TsnV v) {
  return __builtin_expect(tsn2p_set_elem_at(o, tsn2_d(k), v), 1) || tsn2p_set_elemn(o, k, v);
}
// LOp::SetElemV, k any value
static inline __attribute__((always_inline)) bool tsn2p_set_elemv(TsnV o, TsnV k, TsnV v) {
  return __builtin_expect(tsn2_isnum(k) && tsn2p_set_elem_at(o, tsn2_d(k), v), 1);
}
// OOp::GetM of "length" (lir_opt.rs): a string's or an ordinary array's inline, the rest (typed arrays, objects) out of line
static inline __attribute__((always_inline)) TsnV tsn2p_get_len(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  if (tsn2_isstr(o)) return tsn2_num(tsn2_s(o)->len);
  if (tsn2_isobj(o) && tsn2_o(o)->hc->kind == TSN2_K_ARRAY) return tsn2_num(((const TsnArr2 *)tsn2_o(o))->len);
  return tsn2p_getlen(o, k, cp);
}
// OOp::GetM of "byteLength" (lir_opt.rs): typed array / DataView inline behind PIC + proto epoch
static inline __attribute__((always_inline)) TsnV tsn2p_get_bytelen(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  if (tsn2_isobj(o) && tsn2_o(o)->hc->kind == TSN2_K_BYTES && tsn2p_blen_hit(o, *cp))
    return tsn2_num((double)tsn2_ta_bytes(tsn2_ta(o)));
  return tsn2p_getbytelen(o, k, cp);
}
// out-of-line twins (tsn2_cold.h; src/emit_c_cold.rs GENERIC)
TSN2_FN __attribute__((noinline)) TsnV tsn2p_get_elemv_o(TsnV o, TsnV k) { return tsn2p_get_elemv(o, k); }
TSN2_FN __attribute__((noinline)) bool tsn2p_set_elemv_o(TsnV o, TsnV k, TsnV v) { return tsn2p_set_elemv(o, k, v); }
// (`.length` / `.byteLength`: functions no loop runs, emit_c_cold.rs ONCE)
TSN2_FN __attribute__((noinline)) TsnV tsn2p_get_len_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp) { return tsn2p_get_len(o, k, cp); }
TSN2_FN __attribute__((noinline)) TsnV tsn2p_get_bytelen_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp) { return tsn2p_get_bytelen(o, k, cp); }

// ---- per-site keyed write (`o[key] = v`) and `key in o` caches (REPORT-v2bunrow 2.13) ----
// Site caches allocated lazily from tsn2_pic_arena on first string-keyed use on a plain object, accessed through shared
// out-of-line helpers so generated code stays small. Each site starts with a 4-entry table (136 B, pointer tagged with
// bit 0) and promotes on its 5th distinct (hc, key) pair to a 2-way set-associative 64-set table (128 entries, 4 KB,
// 64-byte cache-line buckets), keeping memory negligible in programs with many cold/monomorphic sites (pi) while giving
// polymorphic hot loops (valibot, smol-toml) collision-free L1d lookups.
#define TSN2_KEYIC_SETS 64
typedef struct {
  const TsnHC2 *h;
  const TsnStr2 *k;
  // c == NULL: own writable plain data slot; c != NULL: add transition h -> (c & ~3), tag 0 = inline, 1 = already overflow, 2 = enter overflow
  TsnHC2 *c;
  union { uint64_t ep; struct { uint32_t off, i; }; };   // ep when c != NULL; inline offset (0: overflow) and slot i when c == NULL
} TsnSetKCE2;
typedef struct { TsnSetKCE2 e[2]; } TsnSetKCB2;
typedef struct TsnSetKC2 { TsnSetKCB2 b[TSN2_KEYIC_SETS]; } TsnSetKC2;
typedef struct { TsnSetKCE2 e[4]; uint32_t n; } TsnSetKCSm2;

typedef struct {
  const TsnHC2 *h;
  const TsnStr2 *k;
  uint64_t ep;             // ~0ULL for own property, else tsn2_proto_epoch
  uint32_t off;            // >0: inline byte offset of own plain data slot; 0: overflow (j = res - 2) or non-data
  int32_t res;             // 0: absent; 1: present (non-fast-data); >=2: own plain data slot j = res - 2
} TsnHasKCE2;
typedef struct { TsnHasKCE2 e[2]; } TsnHasKCB2;
typedef struct TsnHasKC2 { TsnHasKCB2 b[TSN2_KEYIC_SETS]; } TsnHasKC2;
typedef struct { TsnHasKCE2 e[4]; uint32_t n; } TsnHasKCSm2;

static inline uint32_t tsn2p_keyic_set(const TsnHC2 *h, const TsnStr2 *k) {
  uint32_t x = (uint32_t)((uintptr_t)h >> 3) ^ (uint32_t)((uintptr_t)k >> 4);
  return (x * 0x9E3779B1u) >> 26;
}
TSN2_FN __attribute__((noinline)) void *tsn2p_keyic_alloc(size_t sz) {
  sz = (sz + 7) & ~(size_t)7;
  if ((size_t)(tsn2_pic_arena.e - tsn2_pic_arena.p) < sz) {
    size_t n = 64 << 10;
    tsn2_pic_arena.p = (char *)calloc(1, n);
    if (!tsn2_pic_arena.p) tsn2_oom();
    tsn2_pic_arena.e = tsn2_pic_arena.p + n;
  }
  void *r = tsn2_pic_arena.p;
  tsn2_pic_arena.p += sz;
  return r;
}
static inline void tsn2p_setkc_ins(TsnSetKC2 *big, TsnSetKCE2 ne) {
  TsnSetKCB2 *b = &big->b[tsn2p_keyic_set(ne.h, ne.k)];
  if (b->e[0].h != ne.h || b->e[0].k != ne.k) b->e[1] = b->e[0];
  b->e[0] = ne;
}
TSN2_FN void tsn2p_setkc_put(TsnSetKC2 **cp, TsnSetKCE2 ne) {
  TsnSetKC2 *c = *cp;
  if (!c) {
    TsnSetKCSm2 *sm = (TsnSetKCSm2 *)tsn2p_keyic_alloc(sizeof(TsnSetKCSm2));
    sm->e[0] = ne; sm->n = 1;
    *cp = (TsnSetKC2 *)((uintptr_t)sm | 1);
    return;
  }
  if ((uintptr_t)c & 1) {
    TsnSetKCSm2 *sm = (TsnSetKCSm2 *)((uintptr_t)c - 1);
    for (uint32_t i = 0; i < sm->n; i++) if (sm->e[i].h == ne.h && sm->e[i].k == ne.k) { sm->e[i] = ne; return; }
    if (sm->n < 4) { sm->e[sm->n++] = ne; return; }
    TsnSetKC2 *big = (TsnSetKC2 *)tsn2p_keyic_alloc(sizeof(TsnSetKC2));
    for (uint32_t i = 0; i < 4; i++) tsn2p_setkc_ins(big, sm->e[i]);
    tsn2p_setkc_ins(big, ne);
    *cp = big;
    return;
  }
  tsn2p_setkc_ins(c, ne);
}
static inline void tsn2p_haskc_ins(TsnHasKC2 *big, TsnHasKCE2 ne) {
  TsnHasKCB2 *b = &big->b[tsn2p_keyic_set(ne.h, ne.k)];
  if (b->e[0].h != ne.h || b->e[0].k != ne.k) b->e[1] = b->e[0];
  b->e[0] = ne;
}
TSN2_FN void tsn2p_haskc_put(TsnHasKC2 **cp, TsnHasKCE2 ne) {
  TsnHasKC2 *c = *cp;
  if (!c) {
    TsnHasKCSm2 *sm = (TsnHasKCSm2 *)tsn2p_keyic_alloc(sizeof(TsnHasKCSm2));
    sm->e[0] = ne; sm->n = 1;
    *cp = (TsnHasKC2 *)((uintptr_t)sm | 1);
    return;
  }
  if ((uintptr_t)c & 1) {
    TsnHasKCSm2 *sm = (TsnHasKCSm2 *)((uintptr_t)c - 1);
    for (uint32_t i = 0; i < sm->n; i++) if (sm->e[i].h == ne.h && sm->e[i].k == ne.k) { sm->e[i] = ne; return; }
    if (sm->n < 4) { sm->e[sm->n++] = ne; return; }
    TsnHasKC2 *big = (TsnHasKC2 *)tsn2p_keyic_alloc(sizeof(TsnHasKC2));
    for (uint32_t i = 0; i < 4; i++) tsn2p_haskc_ins(big, sm->e[i]);
    tsn2p_haskc_ins(big, ne);
    *cp = big;
    return;
  }
  tsn2p_haskc_ins(c, ne);
}
static inline bool tsn2p_setkc_apply(TsnV o, TsnObj2 *p, const TsnHC2 *h, TsnV v, const TsnSetKCE2 *e) {
  uintptr_t rc = (uintptr_t)e->c;
  if (!rc) {
    TsnV *sl = __builtin_expect(e->off != 0, 1) ? (TsnV *)(void *)((char *)p + e->off) : tsn2_slot(p, e->i);
    *sl = v; tsn2_wb(sl); return true;
  }
  if (__builtin_expect(e->ep != tsn2_proto_epoch, 0)) return false;
  if (__builtin_expect(!(rc & 3), 1)) {
    TsnV *sl = &p->s[h->nkeys]; *sl = v; tsn2_wb(sl); p->hc = (TsnHC2 *)rc; return true;
  }
  if (__builtin_expect((rc & 1) != 0, 1)) {
    TsnHC2 *nh = (TsnHC2 *)(rc - 1);
    uint32_t cap = nh->cap, novf = nh->nkeys - (cap - 1);
    TsnV *ovf = (TsnV *)(uintptr_t)p->s[cap - 1];
    if (__builtin_expect(novf <= TSN2_HDR(ovf)->words, 1)) {
      ovf[novf - 1] = v; tsn2_wb(&ovf[novf - 1]); p->hc = nh; return true;
    }
    tsn2_obj_add_ovf(o, nh, v); return true;
  }
  tsn2_obj_add_ovf(o, (TsnHC2 *)(rc - 2), v); return true;
}
TSN2_FN __attribute__((noinline)) void tsn2p_set_elem_kc_slow(TsnV o, TsnV k, TsnV v, TsnSetKC2 **cp) {
  if (!tsn2_isstr(k) || !tsn2_isobj(o)) { tsn2_set_elem_wb(o, k, v); return; }
  TsnStr2 *s = tsn2_s(k);
  TsnStr2 *key = s->interned ? s : tsn2_intern_str(s);
  TsnObj2 *p = tsn2_o(o);
  TsnHC2 *h = p->hc;
  TsnSetKC2 *c = *cp;
  if (!s->interned && c) {
    if ((uintptr_t)c & 1) {
      TsnSetKCSm2 *sm = (TsnSetKCSm2 *)((uintptr_t)c - 1);
      for (uint32_t i = 0; i < sm->n; i++) if (sm->e[i].h == h && sm->e[i].k == key && tsn2p_setkc_apply(o, p, h, v, &sm->e[i])) return;
    } else {
      TsnSetKCB2 *b = &c->b[tsn2p_keyic_set(h, key)];
      if (b->e[0].h == h && b->e[0].k == key && tsn2p_setkc_apply(o, p, h, v, &b->e[0])) return;
      if (b->e[1].h == h && b->e[1].k == key && tsn2p_setkc_apply(o, p, h, v, &b->e[1])) return;
    }
  }
  if (h->kind != TSN2_K_PLAIN || (h->oflags & (TSN2_HC_DICT | TSN2_HC_SEALMASK)) || tsn2_key_private(key)) {
    tsn2_set_elem_wb(o, k, v); return;
  }
  int j = tsn2_hc_find(h, key);
  if (j >= 0) {
    uint8_t at = tsn2_hc_attr(h, (uint32_t)j);
    if ((at & (TSN2_A_ACC | TSN2_A_RO | TSN2_A_WATCH)) || tsn2_kind_slot(h, (uint32_t)j)) {
      TsnIC2 ic = {0}; tsn2_set_slow(o, key, v, &ic); return;
    }
    TsnV *sl = tsn2_slot(p, (uint32_t)j); *sl = v; tsn2_wb(sl);
    TsnSetKCE2 ne;
    ne.h = h; ne.k = key; ne.c = NULL;
    ne.off = (h->nkeys <= h->cap || (uint32_t)j < h->cap - 1) ? (uint32_t)(offsetof(TsnObj2, s) + sizeof(TsnV) * (uint32_t)j) : 0;
    ne.i = (uint32_t)j;
    tsn2p_setkc_put(cp, ne);
    return;
  }
  if (h->oflags & (TSN2_HC_NOEXT | TSN2_HC_PROTO)) {
    TsnIC2 ic = {0}; tsn2_set_slow(o, key, v, &ic); return;
  }
  for (TsnObj2 *q = h->proto; q; q = q->hc->proto) {
    if (q->hc->kind != TSN2_K_PLAIN || (q->hc->oflags & TSN2_HC_DICT) || !(q->hc->oflags & TSN2_HC_PROTO) || tsn2_hc_find(q->hc, key) >= 0) {
      TsnIC2 ic = {0}; tsn2_set_slow(o, key, v, &ic); return;
    }
  }
  tsn2_obj_addkey(o, key, v);
  TsnHC2 *nh = tsn2_o(o)->hc;
  if (!(nh->oflags & TSN2_HC_DICT)) {
    uintptr_t tag = nh->nkeys <= nh->cap ? 0u : (h->nkeys > h->cap ? 1u : 2u);
    TsnSetKCE2 ne;
    ne.h = h; ne.k = key; ne.c = (TsnHC2 *)((uintptr_t)nh | tag); ne.ep = tsn2_proto_epoch;
    tsn2p_setkc_put(cp, ne);
  }
}
TSN2_FN __attribute__((noinline)) void tsn2p_set_elem_kc(TsnV o, TsnV k, TsnV v, TsnSetKC2 **cp) {
  TsnSetKC2 *c = *cp;
  if (__builtin_expect(c != NULL && tsn2_isstr(k) && tsn2_isobj(o), 1)) {
    TsnStr2 *s = tsn2_intern_cached(tsn2_s(k));
    if (__builtin_expect(s != NULL, 1)) {
      TsnObj2 *p = tsn2_o(o);
      TsnHC2 *h = p->hc;
      if (__builtin_expect(((uintptr_t)c & 1) == 0, 1)) {
        TsnSetKCB2 *b = &c->b[tsn2p_keyic_set(h, s)];
        if (__builtin_expect(b->e[0].h == h && b->e[0].k == s, 1)) {
          if (__builtin_expect(tsn2p_setkc_apply(o, p, h, v, &b->e[0]), 1)) return;
        } else if (b->e[1].h == h && b->e[1].k == s) {
          if (__builtin_expect(tsn2p_setkc_apply(o, p, h, v, &b->e[1]), 1)) return;
        }
      } else {
        TsnSetKCSm2 *sm = (TsnSetKCSm2 *)((uintptr_t)c - 1);
        for (uint32_t i = 0; i < sm->n; i++)
          if (sm->e[i].h == h && sm->e[i].k == s) { if (tsn2p_setkc_apply(o, p, h, v, &sm->e[i])) return; break; }
      }
    }
  }
  tsn2p_set_elem_kc_slow(o, k, v, cp);
}
static inline __attribute__((always_inline)) void tsn2p_set_elemv_k(TsnV o, TsnV k, TsnV v, TsnSetKC2 **cp) {
  if (__builtin_expect(tsn2_isnum(k) && tsn2p_set_elem_at(o, tsn2_d(k), v), 1)) return;
  tsn2p_set_elem_kc(o, k, v, cp);
}
static inline bool tsn2p_haskc_hit(const TsnHC2 *h, const TsnStr2 *s, const TsnHasKCE2 *e) {
  if (e->res >= 2) { tsn2_has_last.k = s; tsn2_has_last.h = h; tsn2_has_last.off = e->off; tsn2_has_last.j = (uint32_t)(e->res - 2); }
  return e->res != 0;
}
// tsn2p_has_kc has already checked that kv is a string and o is an object.
TSN2_FN __attribute__((noinline)) bool tsn2p_has_kc_slow(TsnV o, TsnV kv, TsnHasKC2 **cp) {
  TsnStr2 *s = tsn2_s(kv);
  TsnStr2 *key = s->interned ? s : tsn2_intern_str(s);
  TsnObj2 *p = tsn2_o(o);
  TsnHC2 *h = p->hc;
  TsnHasKC2 *c = *cp;
  if (!s->interned && c) {
    if ((uintptr_t)c & 1) {
      TsnHasKCSm2 *sm = (TsnHasKCSm2 *)((uintptr_t)c - 1);
      for (uint32_t i = 0; i < sm->n; i++)
        if (sm->e[i].h == h && sm->e[i].k == key && (sm->e[i].ep == ~(uint64_t)0 || sm->e[i].ep == tsn2_proto_epoch))
          return tsn2p_haskc_hit(h, key, &sm->e[i]);
    } else {
      TsnHasKCB2 *b = &c->b[tsn2p_keyic_set(h, key)];
      if (b->e[0].h == h && b->e[0].k == key && (b->e[0].ep == ~(uint64_t)0 || b->e[0].ep == tsn2_proto_epoch)) return tsn2p_haskc_hit(h, key, &b->e[0]);
      if (b->e[1].h == h && b->e[1].k == key && (b->e[1].ep == ~(uint64_t)0 || b->e[1].ep == tsn2_proto_epoch)) return tsn2p_haskc_hit(h, key, &b->e[1]);
    }
  }
  if (h->kind != TSN2_K_PLAIN || (h->oflags & TSN2_HC_DICT) || tsn2_key_private(key)) return tsn2_has(o, kv);
  int j = tsn2_hc_find(h, key);
  if (j >= 0) {
    bool ok = !(tsn2_hc_attr(h, (uint32_t)j) & TSN2_A_ACC) && !tsn2_kind_slot(h, (uint32_t)j) && j < 0x7ffffffd;
    uint32_t off = ok && (h->nkeys <= h->cap || (uint32_t)j < h->cap - 1) ? (uint32_t)(offsetof(TsnObj2, s) + sizeof(TsnV) * (uint32_t)j) : 0;
    int32_t res = ok ? j + 2 : 1;
    tsn2p_haskc_put(cp, (TsnHasKCE2){ h, key, ~(uint64_t)0, off, res });
    if (ok) { tsn2_has_last.k = key; tsn2_has_last.h = h; tsn2_has_last.off = off; tsn2_has_last.j = (uint32_t)j; }
    return true;
  }
  int32_t found = 0;
  for (TsnObj2 *q = h->proto; q; q = q->hc->proto) {
    if (q->hc->kind != TSN2_K_PLAIN || (q->hc->oflags & TSN2_HC_DICT) || !(q->hc->oflags & TSN2_HC_PROTO)) return tsn2_has(o, kv);
    if (tsn2_hc_find(q->hc, key) >= 0) { found = 1; break; }
  }
  tsn2p_haskc_put(cp, (TsnHasKCE2){ h, key, tsn2_proto_epoch, 0, found });
  return found != 0;
}
TSN2_FN __attribute__((noinline)) bool tsn2p_has_kc(TsnV o, TsnV kv, TsnHasKC2 **cp) {
  // Only strings use the site cache. Send other keys straight to HasProperty.
  if (!tsn2_isstr(kv) || !tsn2_isobj(o)) return tsn2_has(o, kv);
  TsnHasKC2 *c = *cp;
  if (__builtin_expect(c != NULL, 1)) {
    TsnStr2 *s = tsn2_intern_cached(tsn2_s(kv));
    if (__builtin_expect(s != NULL, 1)) {
      TsnHC2 *h = tsn2_o(o)->hc;
      if (__builtin_expect(((uintptr_t)c & 1) == 0, 1)) {
        TsnHasKCB2 *b = &c->b[tsn2p_keyic_set(h, s)];
        if (__builtin_expect(b->e[0].h == h && b->e[0].k == s && (b->e[0].ep == ~(uint64_t)0 || b->e[0].ep == tsn2_proto_epoch), 1))
          return tsn2p_haskc_hit(h, s, &b->e[0]);
        if (b->e[1].h == h && b->e[1].k == s && (b->e[1].ep == ~(uint64_t)0 || b->e[1].ep == tsn2_proto_epoch))
          return tsn2p_haskc_hit(h, s, &b->e[1]);
      } else {
        TsnHasKCSm2 *sm = (TsnHasKCSm2 *)((uintptr_t)c - 1);
        for (uint32_t i = 0; i < sm->n; i++)
          if (sm->e[i].h == h && sm->e[i].k == s && (sm->e[i].ep == ~(uint64_t)0 || sm->e[i].ep == tsn2_proto_epoch))
            return tsn2p_haskc_hit(h, s, &sm->e[i]);
      }
    }
  }
  return tsn2p_has_kc_slow(o, kv, cp);
}
#endif
