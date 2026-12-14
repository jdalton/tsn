// tsn2_opt.h — runtime support of prediction-driven specializations (src/lir_opt.rs). Included by tsn2.h. Own names
// are prefixed tsn2p_ / TSN2_P* so they never collide with the runtime lanes.
// Every unchecked operation here is justified by a proof in src/predict.rs; compile with -DTSN2_VERIFY to check each one
// at run time (a violated prediction aborts with "v2: prediction violated").
#ifndef TSN2_OPT_H
#define TSN2_OPT_H
// the class of a value that is no object, in a guard chain (lir_opt.rs GetGuard / SetGuard): never equal to a class pointer,
// nor to the null a literal's class pointer holds before the literal first ran
#define TSN2_NO_HC ((TsnHC2 *)(uintptr_t)1)
#include "tsn2_site.h"

TSN2_FN void tsn2p_pred_fail(const char *what) {
  tsn2_flush();
  fprintf(stderr, "v2: prediction violated: %s\n", what);
  abort();
}
TSN2_FN __attribute__((cold, noinline)) void tsn2_bad_nan(TsnV v) {   // tsn2_numr (tsn2.h) under TSN2_VERIFY
  if (tsn2_pend) return;   // an unspecified value of the operation that threw (below)
  fprintf(stderr, "v2: NaN %016llx boxed\n", (unsigned long long)v); tsn2p_pred_fail("canonical NaN");
}
#ifdef TSN2_VERIFY
// With an exception pending, the operation that threw left an unspecified value that the rest of its expansion may still
// convert before the pending check: no prediction is made about it (and the dummy blocks keep the reads harmless).
TSN2_VAR TsnV tsn2p_dummy[1 + 64];
static inline double tsn2p_unbox_f64_chk(TsnV v) { if (!tsn2_isnum(v)) { if (tsn2_pend) return 0; tsn2p_pred_fail("number"); } return tsn2_d(v); }
static inline bool tsn2p_unbox_bool_chk(TsnV v) { if (v != TSN2_TRUE && v != TSN2_FALSE) { if (tsn2_pend) return false; tsn2p_pred_fail("boolean"); } return v == TSN2_TRUE; }
// (literal slack: an object made before its literal's class grew has the class it grew from: the same slots)
static inline TsnObj2 *tsn2p_shape_chk(TsnV v, TsnHC2 *h) { if (!tsn2_isobj(v) || (tsn2_o(v)->hc != h && tsn2_lit_now(tsn2_o(v)->hc) != h)) { if (tsn2_pend) return (TsnObj2 *)(void *)tsn2p_dummy; tsn2p_pred_fail("shape"); } return tsn2_o(v); }
static inline TsnArr2 *tsn2p_arr_chk(TsnV v) { if (!tsn2_isarr(v)) { if (tsn2_pend) return (TsnArr2 *)(void *)tsn2p_dummy; tsn2p_pred_fail("array"); } return (TsnArr2 *)tsn2_o(v); }
#define TSN2_UNBOX_F64(v) tsn2p_unbox_f64_chk(v)
#define TSN2_UNBOX_BOOL(v) tsn2p_unbox_bool_chk(v)
#define TSN2_LOAD_SLOT(v, i, h) (tsn2p_shape_chk((v), (h))->s[i])
// (the barrier only for heap pointers: a boxed number / boolean / undefined never needs it; a statically boxed
// non-pointer folds the test away)
#define TSN2_STORE_SLOT(v, i, h, x) do { TsnV *s_ = &tsn2p_shape_chk((v), (h))->s[i]; TsnV x_ = (x); *s_ = x_; if (tsn2_isheapv(x_)) tsn2_wb(s_); } while (0)
#define TSN2_STORE_SLOT_NOWB(v, i, h, x) do { TsnV *s_ = &tsn2p_shape_chk((v), (h))->s[i]; TsnV x_ = (x); if (tsn2_isheapv(x_) && tsn2_gc_isheap((void *)(uintptr_t)(x_ & TSN2_PTRMASK)) && !(tsn2_isstr(x_) && tsn2_s(x_)->interned == 2) && !tsn2_pend) tsn2p_pred_fail("nowb"); *s_ = x_; } while (0)
#define TSN2_PARR(v) tsn2p_arr_chk(v)
static inline int64_t tsn2p_strlen_chk(TsnV v) { if (!tsn2_isstr(v)) { if (tsn2_pend) return 0; tsn2p_pred_fail("string"); } return tsn2_s(v)->len; }
#define TSN2_PSTRLEN(v) tsn2p_strlen_chk(v)
static inline TsnV tsn2p_str_chk(TsnV v) { if (!tsn2_isstr(v) && !tsn2_pend) tsn2p_pred_fail("string"); return v; }
#define TSN2_PSTRN(v) tsn2p_str_chk(v)
// proof rule (a) (predict_class.rs inst_layout_proven): an instance whose slot i holds key k as an own writable data property
// (what the access needs, as a contract's entry check asks it, tsn2_contract.h tsn2_ctr_why: a data property, writable for
// a write; rd: a read, where a read-only key passes — a frozen instance; non-enumerable / non-configurable never matter)
static inline TsnObj2 *tsn2p_inst_chk(TsnV v, uint32_t i, TsnStr2 *k, bool rd) {
  if (!tsn2_isobj(v)) { if (tsn2_pend) return (TsnObj2 *)(void *)tsn2p_dummy; tsn2p_pred_fail("proof: instance slot (not an object)"); }
  const TsnHC2 *h = tsn2_o(v)->hc;
  const uint32_t inl = h->nkeys > h->cap ? h->cap - 1 : h->cap;
  if (!k) {   // a private name
    if (i >= h->nkeys || i >= inl || h->keys[i]->pad != 2) tsn2p_pred_fail("proof: instance slot of a private name");
    return tsn2_o(v);
  }
  if (i >= h->nkeys || i >= inl || h->keys[i] != k || (tsn2_hc_attr(h, i) & (rd ? TSN2_A_ACC | TSN2_A_WATCH : TSN2_A_ACC | TSN2_A_WATCH | TSN2_A_RO)) != 0) {
    char m[160];
    snprintf(m, sizeof m, "proof: instance slot %u should hold '%s' (class: %u keys, %u inline, slot holds '%s')", i, k->kind == TSN2_S1 ? k->b : "?", h->nkeys, inl,
             i < h->nkeys && h->keys[i]->kind == TSN2_S1 ? h->keys[i]->b : "-");
    tsn2p_pred_fail(m);
  }
  return tsn2_o(v);
}
#define TSN2_PINST(what, v, i, k) tsn2p_inst_chk((v), (i), (k), false)
#define TSN2_PINSTR(what, v, i, k) tsn2p_inst_chk((v), (i), (k), true)
// proof rule (b): the elided method load of a direct call gives the target's function
#define TSN2_PMETHOD(o, k, e) do { TsnIC2 ic_ = {0}; TsnV m_ = tsn2_get((o), (k), &ic_); \
    if (!tsn2_pend && (!tsn2_isobj(m_) || tsn2_o(m_)->hc->kind != TSN2_K_FUNC || ((TsnFn2 *)tsn2_o(m_))->code != (TsnCode2)(e))) tsn2p_pred_fail("proof: method target"); } while (0)
#else
#define TSN2_UNBOX_F64(v) tsn2_d(v)
#define TSN2_UNBOX_BOOL(v) ((v) == TSN2_TRUE)
#define TSN2_LOAD_SLOT(v, i, h) (tsn2_o(v)->s[i])
#define TSN2_STORE_SLOT(v, i, h, x) do { TsnV *s_ = &tsn2_o(v)->s[i]; TsnV x_ = (x); *s_ = x_; if (tsn2_isheapv(x_)) tsn2_wb(s_); } while (0)
#define TSN2_STORE_SLOT_NOWB(v, i, h, x) (tsn2_o(v)->s[i] = (x))
#define TSN2_PARR(v) ((TsnArr2 *)tsn2_o(v))
#define TSN2_PSTRLEN(v) ((int64_t)tsn2_s(v)->len)
#define TSN2_PSTRN(v) (v)
#define TSN2_PINST(what, v, i, k) tsn2_o(v)
#define TSN2_PINSTR(what, v, i, k) tsn2_o(v)
#define TSN2_PMETHOD(o, k, e) ((void)0)
#endif
// OOp::MethodChkN: the method load of a direct call whose receiver may be undefined / null: those throw as the load does
// (TSN2_VERIFY: the others give the target's function)
#define TSN2_PMETHODN(o, k, e) do { TsnV on_ = (o); if (__builtin_expect(tsn2_nullish(on_), 0)) (void)tsn2_getk(on_, (k)); else TSN2_PMETHOD(on_, (k), (e)); } while (0)

// OOp::StrCharCode (IPred::StrCharCode): String.prototype.charCodeAt of a proven string, the index ToIntegerOrInfinity'd.
// Truncation toward zero via cvttsd2siq maps (-1, len) to [0, len - 1] (including -0.5 -> 0) and <= -1, >= len, +-Inf, NaN
// outside [0, len) (NaN -> INT64_MIN; s->len < 2^29).
#if defined(__x86_64__) && defined(__SSE2__)
#include <emmintrin.h>
static inline __attribute__((always_inline)) int64_t tsn2p_trunc_idx(double k) { return _mm_cvttsd_si64(_mm_set_sd(k)); }
#else
static inline __attribute__((always_inline)) int64_t tsn2p_trunc_idx(double k) { return k > -1.0 && k < 4294967296.0 ? (int64_t)k : -1; }
#endif
TSN2_FN __attribute__((noinline)) double tsn2p_charcode_rope(TsnStr2 *s, double p) {
  if (p != p) p = 0;
  if (!(p > -1 && p < (double)s->len)) return NAN;
  uint32_t i = (uint32_t)(int64_t)p;
  if (s->len >= TSN2_CATPART_MIN && s->pad2 < 128) {
    // The caller has ruled out slices and already flattened ropes. An unflattened concatenation
    // has a spare pad2. Count sparse reads there so a repeated scan eventually flattens once.
    // Bound the traversal before falling back to flattening on a deep path.
    s->pad2++;
    TsnStr2 *x = s;
    uint32_t j = i;
    for (unsigned depth = 0; depth < 16; depth++) {
      if (x->kind != TSN2_SROPE) return tsn2_cu(x, j);
      TsnStr2 *l = tsn2_ropep(x)[0], *r = tsn2_ropep(x)[1];
      if (!r) return tsn2_cu(l, j);
      if (x->pad == TSN2_SLICE) return tsn2_cu(l, x->pad2 + j);
      if (j < l->len) x = l;
      else { x = r; j -= l->len; }
    }
  }
  return (double)tsn2_cua(s, i);
}
static inline __attribute__((always_inline)) double tsn2p_charcode(TsnV o, double p) {
  TsnStr2 *s = tsn2_s(o);
  uint32_t off = 0, len = s->len;
  if (__builtin_expect(s->kind == TSN2_SROPE, 0)) {
    if (!tsn2_ropep(s)[1]) { s = tsn2_ropep(s)[0]; }
    else if (s->pad == TSN2_SLICE) { off = s->pad2; s = tsn2_ropep(s)[0]; }
    else return tsn2p_charcode_rope(s, p);
  }
  int64_t j = tsn2p_trunc_idx(p);
  if (__builtin_expect((uint64_t)j < len, 1)) return (double)tsn2_cu(s, off + (uint32_t)j);
  return __builtin_expect(p != p, 0) && len ? (double)tsn2_cu(s, off) : NAN;   // ToIntegerOrInfinity(NaN) == 0
}

// the string an inline char-code read indexes (src/emit_c_fast.rs): a rope already flattened is its flat string. A text
// built by `s += part` in a loop is a rope; the first read flattens it, and it stays a rope node over the flat string, so
// every inline read after (`kind != TSN2_S1`) took the generic one (smol-toml: 10 % of its time in tsn2p_charcode).
static inline __attribute__((always_inline)) TsnStr2 *tsn2p_s1v(TsnV o) {
  TsnStr2 *s = tsn2_s(o);
  if (__builtin_expect(s->kind == TSN2_SROPE, 0) && !tsn2_ropep(s)[1]) s = tsn2_ropep(s)[0];
  return s;
}
// IPred::StrCharCodeI32: ToInt32 of charCodeAt (0 out of range: ToInt32(NaN))
static inline __attribute__((always_inline)) int32_t tsn2p_charcode_i32(TsnV o, double p) {
  double c = tsn2p_charcode(o, p);
  return c == c ? (int32_t)c : 0;
}

// OOp::Trap: code the solve proved never runs (src/predict_reach.rs) was reached — an internal error, loud, never UB
TSN2_FN __attribute__((noreturn, cold, noinline)) void tsn2p_unreachable(const char *at) {
  tsn2_flush();
  fprintf(stderr, "v2: internal error: reached code the solver proved unreachable (%s)\n", at);
  abort();
}
// TSN_V2_CHECK_PROOFS: the same report, the original code continues (the first 20 places)
TSN2_VAR int tsn2p_unreach_hits;
TSN2_FN __attribute__((cold, noinline)) void tsn2p_unreach_hit(const char *at) {
  if (tsn2p_unreach_hits++ < 20) fprintf(stderr, "v2: proof check: reached code the solver proved unreachable (%s)\n", at);
}

// `a % b` on doubles (JS: the sign of the dividend, fmod semantics). gcc expands fmod into an x87 fprem loop; integral
// operands take the integer remainder instead: a dividend below 2^63 (every integral double there is an int64 exactly:
// `(x * 1103515245 + 12345) % 2^31` goes past 2^53), a divisor below 2^53; a power of two is a mask. r == 0 keeps the
// dividend's sign (-6 % 3 and -0 % 5 are -0).
static inline double tsn2p_fmod(double a, double b) {
  if (fabs(a) < 9223372036854775808.0 && fabs(b) < 9007199254740992.0 && b != 0) {
    int64_t x = (int64_t)a, y = (int64_t)b;
    if ((double)x == a && (double)y == b) {
      uint64_t m = y < 0 ? -(uint64_t)y : (uint64_t)y, ax = x < 0 ? -(uint64_t)x : (uint64_t)x;
      uint64_t r = (m & (m - 1)) == 0 ? ax & (m - 1) : (ax | m) >> 32 ? ax % m : (uint32_t)ax % (uint32_t)m;
      return r == 0 ? copysign(0.0, a) : x < 0 ? -(double)r : (double)r;
    }
  }
  // `x % 1` (|b| == 1: schema validators' `!(x % 1)`, and every fractional modulo): the fractional part, without libm. For
  // |a| < 2^52 both the truncation and the subtraction are exact (a's integer part is a double of the same scale); larger a
  // is integral, and the integer path above has it. A zero result takes the dividend's sign (-1 % 1 is -0, -0 % 1 is -0).
  if (__builtin_expect(fabs(b) == 1.0, 0) && fabs(a) < 4503599627370496.0) {
    double r = a - (double)(int64_t)a;
    return r == 0 ? copysign(0.0, a) : r;
  }
  return tsn2_canon(fmod(a, b));
}

// OOp::MathFn2 (src/predict_natives.rs MATH_DIRECT2): Math.min / max of two numbers (NaN if either is; -0 < +0), Math.imul
static inline __attribute__((always_inline)) double tsn2p_fmin(double a, double b) {
  if (a < b) return a;
  if (b < a) return b;
  return a != a || b != b ? NAN : signbit(a) ? a : b;
}
static inline __attribute__((always_inline)) double tsn2p_fmax(double a, double b) {
  if (a > b) return a;
  if (b > a) return b;
  return a != a || b != b ? NAN : signbit(a) ? b : a;
}
static inline __attribute__((always_inline)) double tsn2p_imul(double a, double b) { return (double)(int32_t)((uint32_t)tsn2_toi32(a) * (uint32_t)tsn2_toi32(b)); }

// OOp::StrictEqNum: v === x for a double x (tsn2_stricteq with one number operand)
static inline __attribute__((always_inline)) bool tsn2p_eqnum(TsnV v, double x) {
  if (__builtin_constant_p(x)) {
    if (x == 0.0) return (v << 1) == 0;
    if (x == x) return v == tsn2_num(x);
    return false;
  }
  return tsn2_isnum(v) && tsn2_d(v) == x;
}
/* a number value that is an int32 (not -0): the entry test of an int32-specialized clone (src/predict_pspec.rs) */
static inline __attribute__((always_inline)) bool tsn2p_is_i32(double d) { return d >= -2147483648.0 && d <= 2147483647.0 && d == (double)(int32_t)d && (d != 0 || !signbit(d)); }

// OOp::NewInst: an instance of the base class `ctor` with the n keys of its constructor's init prefix already in place, in
// order (predict_class.rs new_inst: nothing can observe the instance before the constructor has added them, so the
// constructor's stores find them). The hidden class is cached per site, valid while it is the one OrdinaryCreate gives this
// class object (the same constructor code can belong to several class objects: each has its own prototype). The slots
// hold +0 until the constructor stores them; a class whose keys overflow the inline slots always takes the generic way.
// ks (NULL: none): the slot kind of each key (tsn2_kind.h): the instances get the kinded copy of the class, kinded slots +0
TSN2_FN __attribute__((noinline)) TsnV tsn2p_new_inst_slow(TsnV ctor, TsnHC2 **cache, int n, TsnStr2 *const *keys, const uint8_t *ks) {
  TsnV o = tsn2_ordinary_create(ctor);
  if (tsn2_pend) return TSN2_UNDEF;
  for (int i = 0; i < n; i++) tsn2_obj_addkey_a(o, keys[i], TSN2_UNDEF, 0);
  TsnObj2 *p = tsn2_o(o);
  TsnHC2 *h = p->hc;
  if (ks && h->nkeys == (uint32_t)n && h->nkeys <= h->cap) {
    TsnHC2 *k = tsn2_hc_kind(h, ks);
    if (k != h) {
      for (int i = 0; i < n; i++) if (ks[i] == TSN2_SK_NUM) p->s[i] = tsn2_num(0);
      p->hc = h = k;
    }
  }
  if (ks && !tsn2_hc_kinded(h)) return o;   // (the site's reads trust the kinds behind a test of this class: never a plain one)
  if (h->nkeys <= h->cap && h->proto == ((TsnFn2 *)tsn2_o(ctor))->inst_hc->proto) *cache = h;
  return o;
}
// an object of class h: the capacity as a C constant for the small ones (tsn2_alloc zeroes a constant size with a few stores;
// a variable size above four words is a libc memset call)
TSN2_FN TsnObj2 *tsn2p_alloc_hc(TsnHC2 *h) {
  switch (h->cap) {
  case 1: return tsn2_alloc_obj(h, 1);
  case 2: return tsn2_alloc_obj(h, 2);
  case 3: return tsn2_alloc_obj(h, 3);
  case 4: return tsn2_alloc_obj(h, 4);
  case 5: return tsn2_alloc_obj(h, 5);
  case 6: return tsn2_alloc_obj(h, 6);
  case 7: return tsn2_alloc_obj(h, 7);
  case 8: return tsn2_alloc_obj(h, 8);
  default: return tsn2_alloc_obj(h, h->cap);
  }
}
static inline __attribute__((always_inline)) TsnV tsn2p_new_inst(TsnV ctor, TsnHC2 **cache, int n, TsnStr2 *const *keys, const uint8_t *ks) {
  TsnHC2 *h = *cache, *r = ((TsnFn2 *)tsn2_o(ctor))->inst_hc;
  if (__builtin_expect(h && r && h->proto == r->proto, 1)) return tsn2_ov(tsn2p_alloc_hc(h));
  return tsn2p_new_inst_slow(ctor, cache, n, keys, ks);
}
// OOp::NewInst with guard (IPred::NewInstG, predict_class.rs new_inst_g): the class or its prototype escaped, so unknown code
// may have given a prototype of the chain an accessor or a read-only key that a `this.k = v` of the init prefix would meet.
// The keys are put in place only when no object of the chain has any of them (each a plain object with a PROTO class, whose
// changes raise tsn2_proto_epoch), and the class is cached with that epoch; otherwise the instance is OrdinaryCreate's alone,
// as the generic construct's (the constructor's stores add the keys).
TSN2_FN __attribute__((noinline)) TsnV tsn2p_new_inst_g_slow(TsnV ctor, TsnHC2 **cache, uint64_t *ep, int n, TsnStr2 *const *keys) {
  TsnV o = tsn2_ordinary_create(ctor);
  if (tsn2_pend) return TSN2_UNDEF;
  for (TsnObj2 *q = tsn2_o(o)->hc->proto; q; q = q->hc->proto) {
    TsnHC2 *qh = q->hc;
    if (!(qh->oflags & TSN2_HC_PROTO) || qh->kind != TSN2_K_PLAIN) return o;
    for (int i = 0; i < n; i++) if (tsn2_hc_find(qh, keys[i]) >= 0) return o;
  }
  for (int i = 0; i < n; i++) if (tsn2_index_key(keys[i]) >= 0) return o;
  for (int i = 0; i < n; i++) tsn2_obj_addkey_a(o, keys[i], TSN2_UNDEF, 0);
  TsnHC2 *h = tsn2_o(o)->hc;
  if (h->nkeys <= h->cap && h->proto == ((TsnFn2 *)tsn2_o(ctor))->inst_hc->proto) { *cache = h; *ep = tsn2_proto_epoch; }
  return o;
}
static inline __attribute__((always_inline)) TsnV tsn2p_new_inst_g(TsnV ctor, TsnHC2 **cache, uint64_t *ep, int n, TsnStr2 *const *keys, const uint8_t *ks) {
  (void)ks;
  TsnHC2 *h = *cache, *r = ((TsnFn2 *)tsn2_o(ctor))->inst_hc;
  if (__builtin_expect(h && r && h->proto == r->proto && *ep == tsn2_proto_epoch, 1)) return tsn2_ov(tsn2p_alloc_hc(h));
  return tsn2p_new_inst_g_slow(ctor, cache, ep, n, keys);
}
// a kinded slot's value behind the test of its class (OOp::InstGet of a kinded slot): a number; TSN2_VERIFY checks it
#ifdef TSN2_VERIFY
static inline TsnV tsn2p_knum(TsnV v) { if (!tsn2_isnum(v) && !tsn2_pend) tsn2p_pred_fail("slot kind: a kinded number slot holds another value (a write path without its check)"); return v; }
#else
static inline TsnV tsn2p_knum(TsnV v) { if (!tsn2_isnum(v)) __builtin_unreachable(); return v; }
#endif

// OOp::TypeofIs: the results of typeof that are no test of the tag alone
static inline bool tsn2p_isundef(TsnV v) { return v == TSN2_UNDEF; }
// (inline: the kind decides but for a proxy, whose callability is a call; out of line they were 6 % of yaml, REPORT-v2mega)
static inline __attribute__((always_inline)) bool tsn2p_tyfn(TsnV v) {
  if (!tsn2_isobj(v)) return false;
  uint16_t k = tsn2_o(v)->hc->kind;
  return k == TSN2_K_FUNC || (k == TSN2_K_PROXY && tsn2_iscallable(v));
}
static inline __attribute__((always_inline)) bool tsn2p_tyobj(TsnV v) {
  if (!tsn2_isobj(v)) return v == TSN2_NULL;
  uint16_t k = tsn2_o(v)->hc->kind;
  return k != TSN2_K_FUNC && (k != TSN2_K_PROXY || !tsn2_iscallable(v));
}
// OOp::GetM: [[Get]] of a named key through a prototype-chain inline cache (a superset of TsnIC2's own-property cache).
// The cache holds the receiver's hidden class and either
//  - p == NULL: an own data property at key position j (filled exactly where tsn2_get_slow fills a TsnIC2), valid while the
//    receiver's class matches (classes are immutable: every change to an object's keys or attributes is a transition), or
//  - p != NULL: the address of the holder's slot (a prototype further up the chain) and the tsn2_proto_epoch it was filled
//    at. The receiver's class fixes its own keys and its [[Prototype]]; every object on the walked chain has a PROTO class,
//    and adding / deleting / reconfiguring a key of one, changing its prototype or its integrity level bumps the epoch
//    (tsn2_integ.h), so while the epoch matches the key is still found at the same holder and slot (slots never move; an
//    overflow array only grows by adding a key). A value written to the slot is read fresh. Hidden classes are never
//    collected and keep their prototypes alive; the heap does not move.
// Cached on the chain: receivers whose class alone decides that the key is not their own (tsn2p_chain_only), holders that
// are not proxies, data properties, absent keys (p = &tsn2p_absent); and strings and numbers (the entry's class is a mark of
// the type). Getters go through the program's cache (tsn2_getcache.h) every time, everything else (functions' lazy
// `prototype` / `name` / `length`, proxies, module namespaces) takes tsn2_get_slow, as the IC would.
// TSN2_PIC_N entries (4: receivers of up to four classes through one site — schema objects, AST node kinds; REPORT-v2mega):
// a miss shifts the entries down and fills entry 0, so entry 0 is the class that missed last; an entry whose class missed
// only on the epoch is refilled in place. A megamorphic site keeps refilling: its receivers come in runs of one class (one
// language's matchers in highlight.js), and a damped site (-DTSN2_PIC_MEGA=64: after 64 misses with every entry full, one
// miss in 64 refills) was 14 % slower there (REPORT-v2mega).
// A site's static state is one pointer (`static TsnPIC2 *pic<site>`, NULL until the site's first miss allocates its cache
// from a bump arena): most sites of a large program never run, and 64 bytes of .bss each were ~10 MB of pi
// (REPORT-v2pi §23). The caches hold no pointer the collector owns (as before, in section tsn2_ic).
// off, own properties: > 0 the slot's place in the object; < 0 word ep of the overflow array, which slot -off - 1 points to.
// 0: p (a prototype's slot, or tsn2p_absent) while the epoch is ep. Without TSN2_GETM_PROTO we inline an own property in the object at entry 0
// (tsn2p_getm: property reads) or a prototype's at entry 0 (tsn2p_getmp: method calls); the rest is tsn2p_getm_o.
typedef struct TsnPICE2 { TsnHC2 *hc; TsnV *p; uint64_t ep; int32_t off; } TsnPICE2;
#ifndef TSN2_PIC_N
#define TSN2_PIC_N 4
#endif
// A site that has met more classes than TSN2_PIC_N gets a second row x of TSN2_PIC_XN entries (from the same arena, on the
// miss that first drops a filled entry), indexed by the class (tsn2p_pic_xi): the entry a miss drops from e goes to its
// place there, and a class not in e is looked up there with one comparison. Sites with 5-8 classes in turn (valibot: the
// schemas of an object, the actions of a pipe) otherwise missed on every access and rewrote their cache from the program's
// cache each time; a site with many more classes pays one store per miss (REPORT-v2mega round 3). -DTSN2_PIC_XN=0: none.
// xs is the row's credit: +2 for a class found there, -1 for one that is not, and at 0 the site gives the row up for good
// (xs = TSN2_PIC_XDEAD): a site with many more classes than both rows hold (highlight.js: the modes of every grammar) only
// paid the extra line there, 3-4 % of the whole run.
#ifndef TSN2_PIC_XN
#define TSN2_PIC_XN 8
#endif
typedef struct TsnPIC2 { TsnPICE2 e[TSN2_PIC_N]; uint32_t miss, xs; TsnPICE2 *x; } TsnPIC2;
#define TSN2_PIC_XDEAD 0xffffffffu
#ifndef TSN2_PIC_XUP
#define TSN2_PIC_XUP 2
#endif
#ifndef TSN2_PIC_XS0
#define TSN2_PIC_XS0 32
#endif
TSN2_VAR struct { char *p, *e; size_t n; } tsn2_pic_arena;
TSN2_FN __attribute__((noinline)) TsnPIC2 *tsn2p_pic_new(TsnPIC2 **cp) {
  if ((size_t)(tsn2_pic_arena.e - tsn2_pic_arena.p) < sizeof(TsnPIC2)) {
    size_t n = 64 << 10;
    tsn2_pic_arena.p = (char *)calloc(1, n);
    if (!tsn2_pic_arena.p) tsn2_oom();
    tsn2_pic_arena.e = tsn2_pic_arena.p + n;
  }
  TsnPIC2 *c = (TsnPIC2 *)tsn2_pic_arena.p;
  tsn2_pic_arena.p += sizeof(TsnPIC2); tsn2_pic_arena.n++;
  *cp = c;
  return c;
}
#if TSN2_PIC_XN > 0
static inline unsigned tsn2p_pic_xi(const TsnHC2 *h) { return (unsigned)(((uintptr_t)h >> 4) ^ ((uintptr_t)h >> 9)) & (TSN2_PIC_XN - 1); }
TSN2_FN __attribute__((noinline)) TsnPICE2 *tsn2p_pic_xnew(void) {
  size_t sz = sizeof(TsnPICE2) * TSN2_PIC_XN;
  if ((size_t)(tsn2_pic_arena.e - tsn2_pic_arena.p) < sz) {
    size_t n = 64 << 10;
    tsn2_pic_arena.p = (char *)calloc(1, n);
    if (!tsn2_pic_arena.p) tsn2_oom();
    tsn2_pic_arena.e = tsn2_pic_arena.p + n;
  }
  TsnPICE2 *x = (TsnPICE2 *)(void *)tsn2_pic_arena.p;
  tsn2_pic_arena.p += sz;
  return x;
}
#endif
static inline void tsn2p_pic_own(TsnPICE2 *e, const TsnHC2 *h, uint32_t j) {   // key position j of class h (tsn2_slot)
  if (h->nkeys > h->cap && j >= h->cap - 1) { e->off = -(int32_t)h->cap; e->ep = j - (h->cap - 1); }
  else e->off = (int32_t)(offsetof(TsnObj2, s) + sizeof(TsnV) * j);
}
static inline TsnV *tsn2p_pic_slot(TsnObj2 *p, const TsnPICE2 *e) {
  return __builtin_expect(e->off > 0, 1) ? (TsnV *)(void *)((char *)p + e->off) : &((TsnV *)(uintptr_t)p->s[-e->off - 1])[e->ep];
}
TSN2_VAR TsnV tsn2p_absent TSN2_I(= TSN2_UNDEF);   // what an entry for an absent key points to
static inline TsnV tsn2p_getm_slow0(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  if (!tsn2_isobj(o) && *cp) {   // a string / a number: the site's entry (its class is a mark of the type)
    TsnHC2 *h = tsn2_isstr(o) ? TSN2_GETC_STR : tsn2_isnum(o) ? TSN2_GETC_NUM : NULL;
    for (int n = 0; h && n < TSN2_PIC_N; n++) { TsnPICE2 *e = &(*cp)->e[n]; if (e->hc == h && e->ep == tsn2_proto_epoch) return *e->p; }
  }
  TsnGetE2 *g = tsn2_getc_find(o, k);   // the program's cache (tsn2_getcache.h), then the site's entry from it
  if (!g) { TsnIC2 ic = {0}; return tsn2_get_slow(o, k, &ic); }
  if ((g->what == TSN2_GC_OWN || g->what == TSN2_GC_PROTO || g->what == TSN2_GC_ABSENT)) {
    TsnPIC2 *c = *cp ? *cp : tsn2p_pic_new(cp);
    int m = 0; while (m < TSN2_PIC_N - 1 && c->e[m].hc != g->h) m++;   // the class's stale entry, or the last
#ifdef TSN2_PIC_MEGA
    if (c->e[m].hc && c->e[m].hc != g->h && ++c->miss > TSN2_PIC_MEGA && (c->miss & (TSN2_PIC_MEGA - 1))) return tsn2_getc_val(g, o);
#endif
#if TSN2_PIC_XN > 0
    if (c->e[m].hc && c->e[m].hc != g->h) {   // a filled entry of another class leaves e: to its place in x
      if (!c->x && c->xs != TSN2_PIC_XDEAD && TSN2_PIC_XS0) { c->x = tsn2p_pic_xnew(); c->xs = TSN2_PIC_XS0; }
      if (c->x) c->x[tsn2p_pic_xi(c->e[m].hc)] = c->e[m];
    }
    if (c->x && c->x[tsn2p_pic_xi(g->h)].hc == g->h) c->x[tsn2p_pic_xi(g->h)].hc = NULL;   // (stale: the class is in e now)
#endif
    for (int n = m; n > 0; n--) c->e[n] = c->e[n - 1];
    TsnPICE2 *e = &c->e[0];
    e->hc = (TsnHC2 *)g->h; e->ep = g->ep; e->off = 0;
    if (g->what == TSN2_GC_OWN) tsn2p_pic_own(e, g->h, g->j);
    e->p = g->what == TSN2_GC_OWN ? NULL : g->what == TSN2_GC_PROTO ? g->p : &tsn2p_absent;
  }
  return tsn2_getc_val(g, o);
}
TSN2_FN __attribute__((noinline)) TsnV tsn2p_getm_slow(TsnV o, TsnStr2 *k, TsnPIC2 **cp) { TsnV v = tsn2p_getm_slow0(o, k, cp); TSN2_RAISED_AT(cp); return v; }
// The caller has already checked the tag, the cache and the first entries of the row.
static inline __attribute__((always_inline)) TsnV tsn2p_getm_tail(TsnV o, TsnStr2 *k, TsnPIC2 **cp, int first) {
  TsnPIC2 *c = *cp;
  TsnObj2 *p = tsn2_o(o);
  TsnHC2 *h = p->hc;
  for (int n = first; n < TSN2_PIC_N; n++) {
    TsnPICE2 *e = &c->e[n];
    if (h == e->hc) {
      int32_t off = e->off;
      if (__builtin_expect(off > 0, 1)) return *(TsnV *)(void *)((char *)p + off);
      if (off < 0) return ((TsnV *)(uintptr_t)p->s[-off - 1])[e->ep];
      if (__builtin_expect(e->ep == tsn2_proto_epoch, 1)) return *e->p;
      return tsn2p_getm_slow(o, k, cp);
    }
  }
#if TSN2_PIC_XN > 0
  if (c->x) {
    TsnPICE2 *e = &c->x[tsn2p_pic_xi(h)];
    if (h == e->hc) {
      int32_t off = e->off;
      if (off > 0) { if (c->xs < 64) c->xs += TSN2_PIC_XUP; return *(TsnV *)(void *)((char *)p + off); }
      if (off < 0) { if (c->xs < 64) c->xs += TSN2_PIC_XUP; return ((TsnV *)(uintptr_t)p->s[-off - 1])[e->ep]; }
      if (e->ep == tsn2_proto_epoch) { if (c->xs < 64) c->xs += TSN2_PIC_XUP; return *e->p; }
    }
    if (!--c->xs) { c->x = NULL; c->xs = TSN2_PIC_XDEAD; }
  }
#endif
  return tsn2p_getm_slow(o, k, cp);
}
static inline __attribute__((always_inline)) TsnV tsn2p_getm_any(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  TsnPIC2 *c = *cp;
  if (__builtin_expect(c && tsn2_isobj(o), 1)) {
    TsnObj2 *p = tsn2_o(o);
    TsnHC2 *h = p->hc;
    if (__builtin_expect(h == c->e[0].hc, 1)) {
      int32_t off = c->e[0].off;
      if (__builtin_expect(off > 0, 1)) return *(TsnV *)(void *)((char *)p + off);
      if (off < 0) return ((TsnV *)(uintptr_t)p->s[-off - 1])[c->e[0].ep];
      if (__builtin_expect(c->e[0].ep == tsn2_proto_epoch, 1)) return *c->e[0].p;
      return tsn2p_getm_slow(o, k, cp);
    }
    return tsn2p_getm_tail(o, k, cp, 1);
  }
  return tsn2p_getm_slow(o, k, cp);
}
#if defined(TSN2_GETM_PROTO) && !defined(TSN2_PIC_STATS)
TSN2_FN __attribute__((noinline)) TsnV tsn2p_getm_rest(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  return tsn2p_getm_tail(o, k, cp, TSN2_PIC_N >= 4 ? 4 : 2);
}
#endif
#ifdef TSN2_PIC_STATS
// Measurement only (-DTSN2_PIC_STATS; notes/v2re/tools/picstat.sh): why a read site's inline test (tsn2p_getm / getmp) let the
// read through to tsn2p_getm_o, per site (the PIC pointer's address; nm names it), dumped at exit to $TSN2_PIC_OUT:
// 0 entry 0 own in the object, 1 entry 0 own in the overflow array, 2 entry 0 on a prototype / absent, 3 entry 1-3,
// 4 the second row, 5 a miss (filled or not), 6 not an object / no cache yet; and the distinct classes seen (up to 16).
typedef struct { TsnPIC2 **cp; const char *k; uint64_t n[7]; const TsnHC2 *hc[16]; uint32_t nhc; } TsnPicSt2;
TSN2_VAR TsnPicSt2 *tsn2_picst; TSN2_VAR size_t tsn2_picst_n;
TSN2_FN void tsn2_picst_dump(void) {
  const char *fn = getenv("TSN2_PIC_OUT"); FILE *f = fn ? fopen(fn, "w") : NULL; if (!f) return;
  for (size_t i = 0; i < 65536; i++) { TsnPicSt2 *s = &tsn2_picst[i]; if (!s->cp) continue;
    fprintf(f, "%p %s %u", (void *)s->cp, s->k, s->nhc); for (int j = 0; j < 7; j++) fprintf(f, " %llu", (unsigned long long)s->n[j]); fputc('\n', f); }
  fclose(f);
}
TSN2_FN void tsn2_picst_hit(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  if (!tsn2_picst) { tsn2_picst = (TsnPicSt2 *)calloc(65536, sizeof(TsnPicSt2)); atexit(tsn2_picst_dump); }
  size_t h = ((uintptr_t)cp >> 3) & 65535; while (tsn2_picst[h].cp && tsn2_picst[h].cp != cp) h = (h + 1) & 65535;
  TsnPicSt2 *s = &tsn2_picst[h];
  if (!s->cp) { s->cp = cp; s->k = tsn2_str_cstr(k); }
  TsnPIC2 *c = *cp; int why = 6;
  if (c && tsn2_isobj(o)) {
    const TsnHC2 *hc = tsn2_o(o)->hc; why = 5;
    uint32_t j = 0; while (j < s->nhc && s->hc[j] != hc) j++; if (j == s->nhc && j < 16) s->hc[s->nhc++] = hc;
    for (int n = 0; n < TSN2_PIC_N; n++) if (c->e[n].hc == hc) { why = n ? 3 : c->e[0].off > 0 ? 0 : c->e[0].off < 0 ? 1 : 2; break; }
#if TSN2_PIC_XN > 0
    if (why == 5 && c->x && c->x[tsn2p_pic_xi(hc)].hc == hc) why = 4;
#endif
  }
  s->n[why]++;
}
TSN2_FN __attribute__((noinline)) TsnV tsn2p_getm_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp) { tsn2_picst_hit(o, k, cp); return tsn2p_getm_any(o, k, cp); }
#else
TSN2_FN __attribute__((noinline)) TsnV tsn2p_getm_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp) { return tsn2p_getm_any(o, k, cp); }
#endif
#define tsn2p_getmp_o tsn2p_getm_o
// TSN2_GETM_PROTO (one-file programs; lir_opt.rs prelude, TSN_V2_GETMP=0: off): select among the
// first four entries before the shared slot load and epoch check. On a miss continue with the
// remaining entries and the second row. The measuring build keeps its usual out-of-line counters.
static inline __attribute__((always_inline)) TsnV tsn2p_getm(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  TsnPIC2 *c = *cp;
  if (__builtin_expect(c && tsn2_isobj(o), 1)) {
    TsnObj2 *p = tsn2_o(o);
#ifdef TSN2_GETM_PROTO
    const TsnPICE2 *e = c->e;
#if TSN2_PIC_N > 1
    if (p->hc != e->hc) {
      e++;
#if TSN2_PIC_N >= 4
      if (p->hc != e->hc) e += 1 + (p->hc != e[1].hc);   // entry 2 or 3, checked below
#endif
    }
#endif
    if (__builtin_expect(p->hc == e->hc, 1)) {
      int32_t off = e->off;
      if (__builtin_expect(off > 0, 1)) return *(TsnV *)(void *)((char *)p + off);
      if (off < 0) return ((TsnV *)(uintptr_t)p->s[-off - 1])[e->ep];
      if (e->ep == tsn2_proto_epoch) return *e->p;
#ifndef TSN2_PIC_STATS
      return tsn2p_getm_slow(o, k, cp);   // stale prototype, no second-row probe
#endif
    }
#ifndef TSN2_PIC_STATS
    return tsn2p_getm_rest(o, k, cp);
#endif
#else
    if (__builtin_expect(p->hc == c->e[0].hc && c->e[0].off > 0, 1)) return *(TsnV *)(void *)((char *)p + c->e[0].off);
#endif
  }
#if defined(TSN2_GETM_PROTO) && !defined(TSN2_PIC_STATS)
  return tsn2p_getm_slow(o, k, cp);
#else
  return tsn2p_getm_o(o, k, cp);
#endif
}
static inline __attribute__((always_inline)) TsnV tsn2p_getmp(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  TsnPIC2 *c = *cp;
  if (__builtin_expect(c && tsn2_isobj(o), 1)) {
    if (__builtin_expect(tsn2_o(o)->hc == c->e[0].hc && !c->e[0].off && c->e[0].ep == tsn2_proto_epoch, 1)) return *c->e[0].p;
  }
  return tsn2p_getm_o(o, k, cp);
}
// OOp::LoadM: the method of a call whose arguments run code (JS gets the method before it evaluates them)
TSN2_FN __attribute__((noinline)) TsnV tsn2p_loadm(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  TsnPIC2 *c = *cp;
  if (tsn2_isstr(o) && c && c->e[0].hc == TSN2_GETC_STR && c->e[0].ep == tsn2_proto_epoch) return *c->e[0].p;   // a method of a string
  return tsn2p_getm_any(o, k, cp);
}
// OOp::CallM: a method call `o.k(args)` through the same cache (tsn2_call_method's semantics: the load may run a getter;
// a non-function is a TypeError naming the key)
static inline __attribute__((always_inline)) TsnV tsn2p_callm_any(TsnV o, TsnStr2 *k, TsnPIC2 **cp, int argc, const TsnV *argv) {
  TsnV f;
  TsnPIC2 *c = *cp;
  if (__builtin_expect(c && tsn2_isobj(o), 1)) {
    TsnObj2 *p = tsn2_o(o);
    TsnHC2 *h = p->hc;
    if (__builtin_expect(h == c->e[0].hc, 1)) {
      int32_t off = c->e[0].off;
      if (__builtin_expect(off > 0, 1)) { f = *(TsnV *)(void *)((char *)p + off); goto have_f; }
      if (off < 0) { f = ((TsnV *)(uintptr_t)p->s[-off - 1])[c->e[0].ep]; goto have_f; }
      if (__builtin_expect(c->e[0].ep == tsn2_proto_epoch, 1)) { f = *c->e[0].p; goto have_f; }
      goto slow_f;
    }
    for (int n = 1; n < TSN2_PIC_N; n++) {
      TsnPICE2 *e = &c->e[n];
      if (h == e->hc) {
        int32_t off = e->off;
        if (__builtin_expect(off > 0, 1)) { f = *(TsnV *)(void *)((char *)p + off); goto have_f; }
        if (off < 0) { f = ((TsnV *)(uintptr_t)p->s[-off - 1])[e->ep]; goto have_f; }
        if (__builtin_expect(e->ep == tsn2_proto_epoch, 1)) { f = *e->p; goto have_f; }
        break;
      }
    }
#if TSN2_PIC_XN > 0
    if (c->x) {
      TsnPICE2 *e = &c->x[tsn2p_pic_xi(h)];
      if (h == e->hc) {
        int32_t off = e->off;
        if (off > 0) { if (c->xs < 64) c->xs += TSN2_PIC_XUP; f = *(TsnV *)(void *)((char *)p + off); goto have_f; }
        if (off < 0) { if (c->xs < 64) c->xs += TSN2_PIC_XUP; f = ((TsnV *)(uintptr_t)p->s[-off - 1])[e->ep]; goto have_f; }
        if (e->ep == tsn2_proto_epoch) { if (c->xs < 64) c->xs += TSN2_PIC_XUP; f = *e->p; goto have_f; }
      }
      if (!--c->xs) { c->x = NULL; c->xs = TSN2_PIC_XDEAD; }
    }
#endif
  } else if (tsn2_isstr(o) && c && c->e[0].hc == TSN2_GETC_STR && c->e[0].ep == tsn2_proto_epoch) {
    f = *c->e[0].p;
    goto have_f;
  }
slow_f:
  f = tsn2p_getm_slow(o, k, cp);
  if (tsn2_pend) return TSN2_UNDEF;
have_f:
  if (__builtin_expect(!tsn2_isfn(f), 0)) return tsn2_call_nonfn(f, o, k, argc, argv);
  return ((TsnFn2 *)tsn2_o(f))->code((TsnFn2 *)tsn2_o(f), o, argc, argv);
}
TSN2_FN TsnV tsn2p_callm(TsnV o, TsnStr2 *k, TsnPIC2 **cp, int argc, const TsnV *argv) { return tsn2p_callm_any(o, k, cp, argc, argv); }
// its result not used (src/emit_c.rs unused_variant; tsn2_call_method_u)
TSN2_FN TsnV tsn2p_callm_u(TsnV o, TsnStr2 *k, TsnPIC2 **cp, int argc, const TsnV *argv) {
  TsnV f = tsn2p_getm_any(o, k, cp);
  if (tsn2_pend) return TSN2_UNDEF;
  if (!tsn2_isfn(f)) return tsn2_call_nonfn(f, o, k, argc, argv);
  return tsn2_call_unused(f, o, argc, argv);
}
// outside loops: records the place of an error itself (tsn2_site.h)
#ifdef TSN2_SITELOC
TSN2_FN TsnV tsn2p_callm_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp, int argc, const TsnV *argv) { TsnV v = tsn2p_callm_any(o, k, cp, argc, argv); TSN2_RAISED_AT(cp); return v; }
#else
#define tsn2p_callm_o tsn2p_callm
#endif
// OOp::CallMD: is f the function object of the generated entry `code`; the call of the method f loaded from o.k when it is not
static inline __attribute__((always_inline)) bool tsn2p_isfnc(TsnV f, TsnCode2 code) { return __builtin_expect(tsn2_isfn(f) && ((TsnFn2 *)tsn2_o(f))->code == code, 1); }
// These helpers belong to the generated functions. Keep them local to the
// caller's translation unit, including in builds with a shared runtime.
#ifndef TSN2_RT_IMPL
// Single-site prediction for a prototype getter returning this.field. Both classes are
// immutable, non-dictionary and immortal. The receiver class fixes its direct prototype.
// Check that object's current class too, so no slot pointer or epoch assumption is needed.
typedef struct { const TsnHC2 *recv, *holder; uint32_t acc, data; bool disabled; } TsnGetter2;
static inline __attribute__((cold)) bool tsn2p_field_fill(TsnHC2 *h, TsnStr2 *k, TsnStr2 *field, TsnGetter2 *c) {
  if (h->kind != TSN2_K_PLAIN || (h->oflags & TSN2_HC_DICT) || !h->proto || h->nkeys > h->cap) return false;
  TsnHC2 *q = h->proto->hc;
  if (q->kind != TSN2_K_PLAIN || (q->oflags & TSN2_HC_DICT) || tsn2_hc_find(h, k) >= 0) return false;
  int i = tsn2_hc_find(q, k), j = tsn2_hc_find(h, field);
  if (i < 0 || j < 0 || !(tsn2_hc_attr(q, (uint32_t)i) & TSN2_A_ACC)
      || (tsn2_hc_attr(h, (uint32_t)j) & (TSN2_A_ACC | TSN2_A_WATCH))) return false;
  *c = (TsnGetter2){ h, q, (uint32_t)i, (uint32_t)j, false };
  return true;
}
static inline __attribute__((always_inline)) TsnV tsn2p_get_field(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnCode2 code, TsnStr2 *field, TsnGetter2 *c) {
  // Try a single layout. Stop on the first mismatch, including before re-entering JS.
  if (__builtin_expect(!c->disabled, 1)) {
    if (!tsn2_isobj(o)) goto miss;
    TsnHC2 *h = tsn2_o(o)->hc;
    if (__builtin_expect(h != c->recv, 0)) {
      if (c->recv || !tsn2p_field_fill(h, k, field, c)) goto miss;
    } else if (h->proto->hc != c->holder) goto miss;
    // defineProperty can replace the getter while leaving both classes unchanged.
    TsnV get = tsn2_acc(*tsn2_slot(h->proto, c->acc))->get;
    if (tsn2p_isfnc(get, code)) {
      TsnV value = tsn2_o(o)->s[c->data];
      if (__builtin_expect(tsn2_isnum(value), 1)) {
        TSN2V_RO_CHK(o);
        return value;
      }
    }
miss:
    c->disabled = true;
  }
  return tsn2p_getm(o, k, cp);
}
#endif
TSN2_FN __attribute__((noinline)) TsnV tsn2p_callmf(TsnV f, TsnV o, TsnStr2 *k, int argc, const TsnV *argv) {
  if (tsn2_pend) return TSN2_UNDEF;
  if (!tsn2_isfn(f)) return tsn2_call_nonfn(f, o, k, argc, argv);
  return ((TsnFn2 *)tsn2_o(f))->code((TsnFn2 *)tsn2_o(f), o, argc, argv);
}

// the hidden class of every object literal with these keys and this inline capacity (same transition path as tsn2_lit_hc)
TSN2_FN TsnHC2 *tsn2p_shape_hc(uint32_t cap, int n, TsnStr2 *const *keys) {
  TsnHC2 *h = tsn2_hc_root(cap);
  return tsn2_hc_lit(h, n, keys);
}
// the same into the generated code's class variable *var, registered for literal slack (tsn2_obj.h tsn2_lit_grow): the
// class it holds now (a variable made after a growth starts with the grown class)
TSN2_FN TsnHC2 *tsn2p_shape_hcv(TsnHC2 **var, uint32_t cap, int n, TsnStr2 *const *keys) {
  TsnHC2 *h = tsn2_hc_lit(tsn2_hc_root(cap), n, keys);
  if (tsn2_lith.ngrown) h = tsn2_lit_now(h);
  *var = h;
  tsn2_lit_reg(var);
  return h;
}
// Static descriptor for a literal shape (src/emit_c_consts.rs; docs/REPORT-v2size.md §11 Option 3): replaces per-unit
// mhcl_* cold maker functions and moves the null-check + cap argument out of line for literals outside loops.
typedef struct TsnShapeDesc2 { TsnHC2 **var; TsnStr2 *const *keys; uint32_t cap, n; } TsnShapeDesc2;
TSN2_FN __attribute__((noinline, cold)) TsnHC2 *tsn2p_shape_hcd(const TsnShapeDesc2 *d) {
  return tsn2p_shape_hcv(d->var, d->cap, (int)d->n, d->keys);
}
// OOp::NewLit: an object of the literal's class h, whose capacity is the literal's key count cap unless the class grew
// (literal slack): then zeroed, the caller stores the first cap slots
TSN2_FN __attribute__((noinline)) TsnObj2 *tsn2p_lit_alloc_g(TsnHC2 *h) { return tsn2_alloc_obj(h, h->cap); }
static inline __attribute__((always_inline)) TsnObj2 *tsn2p_lit_alloc(TsnHC2 *h, uint32_t cap) {
  if (__builtin_expect(h->cap == cap, 1)) return tsn2_alloc_obj_noinit(h, cap);
#ifndef TSN2_MULTI
  if (cap <= 32 - TSN2_LIT_SLACK && __builtin_expect(h->cap == cap + TSN2_LIT_SLACK, 1)) {
    TsnObj2 *o = tsn2_alloc_obj_noinit(h, cap + TSN2_LIT_SLACK);
    for (uint32_t i = 0; i < TSN2_LIT_SLACK; i++) o->s[cap + i] = 0;
    return o;
  }
#endif
  return tsn2p_lit_alloc_g(h);
}
// (out of line: a literal outside every loop, src/lir_opt.rs)
TSN2_FN __attribute__((noinline)) TsnObj2 *tsn2p_lit_alloc_n(TsnHC2 *h, uint32_t cap) { return tsn2p_lit_alloc(h, cap); }
TSN2_FN __attribute__((noinline)) TsnObj2 *tsn2p_lit_alloc_sd(const TsnShapeDesc2 *d) {
  TsnHC2 *h = *d->var;
  if (__builtin_expect(!h, 0)) h = tsn2p_shape_hcv(d->var, d->cap, (int)d->n, d->keys);
  return tsn2p_lit_alloc(h, d->cap);
}
// the same on the C stack (a buffer of cap slots): the class the literal had before it grew
static inline TsnHC2 *tsn2p_lit_stk(TsnHC2 *h, uint32_t cap) { return __builtin_expect(h->cap == cap, 1) ? h : tsn2_lit_orig(h); }

// The generic paths of the specialized element accesses, out of line and cold. A cold call is not enough for the loop
// around the access: x86-64 has no callee-saved xmm registers, so gcc keeps every double the loop carries across the
// call (an accumulator) in memory for the whole loop, a store-to-load chain per iteration. On x86-64 (no AVX: the upper
// ymm halves are not saved) the slow paths are entered through tsn2p_pcall_tramp instead, which saves every
// caller-saved register (rcx rdx rsi rdi r8-r10, xmm0-15) around the C call: to the register allocator the inline asm
// clobbers only rax and r11, and the doubles stay in registers. The slow paths take and return raw 64-bit words.
TSN2_FN __attribute__((cold, noinline, used)) uint64_t tsn2p_get_elem_slow_u(uint64_t o, uint64_t k, uint64_t u) { (void)u; double d; memcpy(&d, &k, 8); return tsn2_get_elem(o, tsn2_num(d)); }
TSN2_FN __attribute__((cold, noinline, used)) uint64_t tsn2p_set_elem_slow_u(uint64_t o, uint64_t k, uint64_t v) { double d; memcpy(&d, &k, 8); tsn2_set_elem_wb(o, tsn2_num(d), v); return 0; }
// ToNumber of a value proven a primitive that is not a string / BigInt (OOp::ToNumPrim), the non-number case out of line
TSN2_FN __attribute__((cold, noinline, used)) uint64_t tsn2p_tonum_slow_u(uint64_t v, uint64_t u, uint64_t w) { (void)u; (void)w; double d = tsn2_tonum_slow(v); uint64_t r; memcpy(&r, &d, 8); return r; }
TSN2_FN __attribute__((cold, noinline, used)) uint64_t tsn2p_getn_slow_u(uint64_t o, uint64_t k, uint64_t u) { (void)u; double d; memcpy(&d, &k, 8); d = tsn2_tonum(tsn2_get_elem(o, tsn2_num(d))); uint64_t r; memcpy(&r, &d, 8); return r; }
#if defined(__x86_64__) && defined(__GNUC__) && !defined(__APPLE__) && !defined(__AVX__) && !defined(TSN2_NO_PCALL)
// rdi rsi rdx: the arguments, r11: the function; the frame is realigned to 16 for the C call
#if TSN2_RT_UNIT   // (one copy: the units' asm names it)
#ifdef TSN2_MULTI
#define TSN2P_TRAMP
#else
#define TSN2P_TRAMP static
#endif
TSN2P_TRAMP void tsn2p_pcall_tramp(void) __asm__("tsn2p_pcall_tramp");
// (no_profile_instrument_function: -fprofile-generate would put its entry calls before the saves, in a naked function)
TSN2P_TRAMP __attribute__((naked, noinline, used, no_profile_instrument_function)) void tsn2p_pcall_tramp(void) {
  __asm__(
    "push %rbp\n\tmov %rsp, %rbp\n\tand $-16, %rsp\n\tsub $320, %rsp\n\t"
    "movdqa %xmm0, 0(%rsp)\n\tmovdqa %xmm1, 16(%rsp)\n\tmovdqa %xmm2, 32(%rsp)\n\tmovdqa %xmm3, 48(%rsp)\n\t"
    "movdqa %xmm4, 64(%rsp)\n\tmovdqa %xmm5, 80(%rsp)\n\tmovdqa %xmm6, 96(%rsp)\n\tmovdqa %xmm7, 112(%rsp)\n\t"
    "movdqa %xmm8, 128(%rsp)\n\tmovdqa %xmm9, 144(%rsp)\n\tmovdqa %xmm10, 160(%rsp)\n\tmovdqa %xmm11, 176(%rsp)\n\t"
    "movdqa %xmm12, 192(%rsp)\n\tmovdqa %xmm13, 208(%rsp)\n\tmovdqa %xmm14, 224(%rsp)\n\tmovdqa %xmm15, 240(%rsp)\n\t"
    "mov %rcx, 256(%rsp)\n\tmov %rdx, 264(%rsp)\n\tmov %rsi, 272(%rsp)\n\tmov %rdi, 280(%rsp)\n\t"
    "mov %r8, 288(%rsp)\n\tmov %r9, 296(%rsp)\n\tmov %r10, 304(%rsp)\n\t"
    "call *%r11\n\t"
    "movdqa 0(%rsp), %xmm0\n\tmovdqa 16(%rsp), %xmm1\n\tmovdqa 32(%rsp), %xmm2\n\tmovdqa 48(%rsp), %xmm3\n\t"
    "movdqa 64(%rsp), %xmm4\n\tmovdqa 80(%rsp), %xmm5\n\tmovdqa 96(%rsp), %xmm6\n\tmovdqa 112(%rsp), %xmm7\n\t"
    "movdqa 128(%rsp), %xmm8\n\tmovdqa 144(%rsp), %xmm9\n\tmovdqa 160(%rsp), %xmm10\n\tmovdqa 176(%rsp), %xmm11\n\t"
    "movdqa 192(%rsp), %xmm12\n\tmovdqa 208(%rsp), %xmm13\n\tmovdqa 224(%rsp), %xmm14\n\tmovdqa 240(%rsp), %xmm15\n\t"
    "mov 256(%rsp), %rcx\n\tmov 264(%rsp), %rdx\n\tmov 272(%rsp), %rsi\n\tmov 280(%rsp), %rdi\n\t"
    "mov 288(%rsp), %r8\n\tmov 296(%rsp), %r9\n\tmov 304(%rsp), %r10\n\t"
    "mov %rbp, %rsp\n\tpop %rbp\n\tret\n");
}
// The two cases of the element "slow" paths that are not rare, before the trampoline and its 23 saves and reloads
// (REPORT-v2slow §4): `a[a.length] = v` with room in the buffer (an array filled by index: rrule's repeat spent 45 % of
// its time between the site and the store), and a hole / an index past the end read as undefined (mnemonist's
// FibonacciHeap reads a `new Array(size)`). Functions that save every register they use themselves
// (no_caller_saved_registers) and use general registers only, so the site's doubles stay in their xmm registers as
// with the trampoline; anything else goes on to the trampoline and the same slow function as before. Entered like the
// trampoline (rdi rsi rdx; the stack is realigned).
#define TSN2P_NOSAVE __attribute__((no_caller_saved_registers, target("general-regs-only"), force_align_arg_pointer, noinline, used, no_profile_instrument_function))
#define TSN2P_TRAMP_CALL(fn, a, b, c, r) do { \
  register uint64_t a_ __asm__("rdi") = (a), b_ __asm__("rsi") = (b), c_ __asm__("rdx") = (c); register void *f_ __asm__("r11") = (void *)(fn); \
  __asm__ volatile("lea -128(%%rsp), %%rsp\n\tcall tsn2p_pcall_tramp\n\tlea 128(%%rsp), %%rsp" : "=a"(r), "+r"(f_) : "r"(a_), "r"(b_), "r"(c_) : "memory", "cc"); } while (0)
#if defined(TSN2_VERIFY) || defined(TSN2_ESC)
#define TSN2P_FAST_HEAPV false   // (the barrier of these builds does more: heap values take the slow function)
#else
#define TSN2P_FAST_HEAPV true
#endif
TSN2P_TRAMP TSN2P_NOSAVE uint64_t tsn2p_set_fast(uint64_t o, uint64_t kb, uint64_t v) __asm__("tsn2p_set_fast");
TSN2P_TRAMP TSN2P_NOSAVE uint64_t tsn2p_set_fast(uint64_t o, uint64_t kb, uint64_t v) {
  if (o >> 48 == TSN2_OBJ) {
    TsnArr2 *a = (TsnArr2 *)(uintptr_t)(o & 0x0000FFFFFFFFFFFFull);
    const TsnHC2 *h = a->hc; uint32_t n = a->len;
    if (h->kind == TSN2_K_ARRAY && !(h->oflags & TSN2_HC_INTEG) && n < a->cap) {
      uint64_t nb = 0;   // the bits of (double)n
      if (n) { int lz = __builtin_clz(n); nb = (uint64_t)(1023 + 31 - lz) << 52 | (((uint64_t)n << (21 + lz)) & 0x000FFFFFFFFFFFFFull); }
      if (kb == nb && v != TSN2_HOLE && tsn2_arr_append_gr(a, v, TSN2P_FAST_HEAPV)) return 0;
    }
  }
  uint64_t r; TSN2P_TRAMP_CALL(tsn2p_set_elem_slow_u, o, kb, v, r);
  return r;
}
TSN2P_TRAMP TSN2P_NOSAVE uint64_t tsn2p_get_fast(uint64_t o, uint64_t kb, uint64_t u) __asm__("tsn2p_get_fast");
TSN2P_TRAMP TSN2P_NOSAVE uint64_t tsn2p_get_fast(uint64_t o, uint64_t kb, uint64_t u) {
  if (o >> 48 == TSN2_OBJ) {
    const TsnArr2 *a = (const TsnArr2 *)(uintptr_t)(o & 0x0000FFFFFFFFFFFFull);
    const TsnHC2 *h = a->hc;
    uint32_t e = (uint32_t)(kb >> 52);   // (sign and exponent: an index is 0 or has 1023 .. 1054 here)
    if (h->kind == TSN2_K_ARRAY && (!kb || e - 1023 < 32)) {
      uint64_t j = 0;
      bool idx = true;
      if (kb) { uint32_t sh = 1075 - e; uint64_t m = (kb & 0x000FFFFFFFFFFFFFull) | (1ull << 52); idx = !(m & ((1ull << sh) - 1)); j = m >> sh; }
      if (idx && j < 4294967295u && (j >= a->len || tsn2_arr_hole_gr(a, (uint32_t)j))) {
        // no element: undefined when the chain is the remembered one without index keys (tsn2_chain_noindex_c, tsn2_obj.h)
        const TsnObj2 *q = h->proto;
        if (q && q == tsn2_noindex_p && q->hc == tsn2_noindex_h1 && q->hc->proto->hc == tsn2_noindex_h2) return TSN2_UNDEF;
      }
    }
  }
  uint64_t r; TSN2P_TRAMP_CALL(tsn2p_get_elem_slow_u, o, kb, u, r);
  return r;
}
#endif
// (below the red zone: the caller may be a leaf that keeps locals there)
// the element paths' entry: tsn2p_get_fast / tsn2p_set_fast (which go on to the trampoline themselves)
#define TSN2P_FCALL(name) \
static inline __attribute__((always_inline)) uint64_t tsn2p_fcall_##name(uint64_t a, uint64_t b, uint64_t c) { \
  register uint64_t a_ __asm__("rdi") = a, b_ __asm__("rsi") = b, c_ __asm__("rdx") = c; \
  uint64_t r; \
  __asm__ volatile("lea -128(%%rsp), %%rsp\n\tcall tsn2p_" #name "_fast\n\tlea 128(%%rsp), %%rsp" : "=a"(r) : "r"(a_), "r"(b_), "r"(c_) : "memory", "cc"); \
  return r; \
}
TSN2P_FCALL(get)
TSN2P_FCALL(set)
#define TSN2P_HAVE_FCALL 1
static inline __attribute__((always_inline)) uint64_t tsn2p_pcall3(uint64_t (*fn)(uint64_t, uint64_t, uint64_t), uint64_t a, uint64_t b, uint64_t c) {
  register uint64_t a_ __asm__("rdi") = a, b_ __asm__("rsi") = b, c_ __asm__("rdx") = c;
  register void *f_ __asm__("r11") = (void *)fn;
  uint64_t r;
  __asm__ volatile("lea -128(%%rsp), %%rsp\n\tcall tsn2p_pcall_tramp\n\tlea 128(%%rsp), %%rsp"
                   : "=a"(r), "+r"(f_) : "r"(a_), "r"(b_), "r"(c_) : "memory", "cc");
  return r;
}
#else
static inline __attribute__((always_inline)) uint64_t tsn2p_pcall3(uint64_t (*fn)(uint64_t, uint64_t, uint64_t), uint64_t a, uint64_t b, uint64_t c) { return fn(a, b, c); }
#endif
static inline __attribute__((always_inline)) uint64_t tsn2p_dbits(double d) { uint64_t r; memcpy(&r, &d, 8); return r; }
static inline __attribute__((always_inline)) double tsn2p_bitsd(uint64_t r) { double d; memcpy(&d, &r, 8); return d; }
#ifdef TSN2P_HAVE_FCALL
static inline __attribute__((always_inline)) TsnV tsn2p_get_elem_slow(TsnV o, double k) { return tsn2p_fcall_get(o, tsn2p_dbits(k), 0); }
static inline __attribute__((always_inline)) void tsn2p_set_elem_slow(TsnV o, double k, TsnV v) { tsn2p_fcall_set(o, tsn2p_dbits(k), v); }
#else
static inline __attribute__((always_inline)) TsnV tsn2p_get_elem_slow(TsnV o, double k) { return tsn2p_pcall3(tsn2p_get_elem_slow_u, o, tsn2p_dbits(k), 0); }
static inline __attribute__((always_inline)) void tsn2p_set_elem_slow(TsnV o, double k, TsnV v) { tsn2p_pcall3(tsn2p_set_elem_slow_u, o, tsn2p_dbits(k), v); }
#endif
static inline __attribute__((always_inline)) double tsn2p_tonum_slow(TsnV v) { return tsn2p_bitsd(tsn2p_pcall3(tsn2p_tonum_slow_u, v, 0, 0)); }
static inline __attribute__((always_inline)) double tsn2p_tonum(TsnV v) { return __builtin_expect(tsn2_isnum(v), 1) ? tsn2_d(v) : tsn2p_tonum_slow(v); }
static inline __attribute__((always_inline)) double tsn2p_getn_slow(TsnV o, double k) { return tsn2p_bitsd(tsn2p_pcall3(tsn2p_getn_slow_u, o, tsn2p_dbits(k), 0)); }
// element access on a proven array by an integer index; out of range: the generic path. The specialized accesses are
// always inlined: in a large function (a module init with the program's loops) gcc stops inlining them, and the call that
// is left in the loop body makes every double the loop carries live in memory
static inline __attribute__((always_inline)) TsnV tsn2p_arr_geti(TsnV o, int64_t i) {
  TsnArr2 *a = TSN2_PARR(o);
  if (__builtin_expect((uint64_t)i < a->len, 1)) { TsnV v = tsn2_arr_get(a, i); if (__builtin_expect(v != TSN2_HOLE, 1)) return v; }  // a hole reads the prototype chain
  return tsn2p_get_elem_slow(o, (double)i);
}
static inline __attribute__((always_inline)) void tsn2p_arr_seti(TsnV o, int64_t i, TsnV v) {
  TsnArr2 *a = TSN2_PARR(o);
  if (__builtin_expect((uint64_t)i < a->len, 1)) { tsn2_arr_put(a, i, v); return; }
  tsn2p_set_elem_slow(o, (double)i, v);
}
// element access by a double key not proven an integer: on a proven array (IPred::Arr) an index takes the integer path;
// anything else (1.5, -1, NaN, 2^32 - 1 and up: named properties) the generic one. The `c` variants are for receivers that
// are an array or undefined / null (IPred::ArrMaybe): a non-array takes the generic path (TypeError for undefined / null).
// The index test is one conversion: k converted to an integer j (x86-64: cvttsd2si, which gives INT64_MIN for NaN and out of
// range values: no C undefined behavior), j's double equal to k (integral; -0 is index 0), and j < length (an array's length
// is at most 2^32 - 1, so j is an index). The portable form checks the range first.
#if defined(__x86_64__) && defined(__SSE2__)
#include <emmintrin.h>
static inline __attribute__((always_inline)) bool tsn2p_index_of(double k, int64_t *j) { *j = _mm_cvttsd_si64(_mm_set_sd(k)); return (double)*j == k; }
// x is the int32 *k (a switch on numbers, src/emit_c_switch.rs). The bits of a tagged value that is not a number are a NaN: false
static inline __attribute__((always_inline)) bool tsn2p_int32_of(double x, int32_t *k) { *k = _mm_cvttsd_si32(_mm_set_sd(x)); return (double)*k == x; }
#else
static inline __attribute__((always_inline)) bool tsn2p_int32_of(double x, int32_t *k) {
  *k = x >= -2147483648.0 && x <= 2147483647.0 ? (int32_t)x : 0;
  return (double)*k == x;
}
static inline __attribute__((always_inline)) bool tsn2p_index_of(double k, int64_t *j) {
  if (k > -9007199254740992.0 && k < 9007199254740992.0) { *j = (int64_t)k; return (double)*j == k; }
  *j = -1; return false;
}
#endif
// k is the integer *j, not -0: an integer shadow (src/emit_c_fast.rs) starts from it
static inline __attribute__((always_inline)) bool tsn2p_shadow_of(double k, int64_t *j) {
#if defined(__x86_64__) && defined(__SSE2__)
  // Compare the round trip bitwise. This rejects -0 along with fractions and
  // non-finite inputs in one test. Only the integer result is known NaN-free.
  *j = _mm_cvttsd_si64(_mm_set_sd(k));
  uint64_t bits; memcpy(&bits, &k, 8);
  return bits == tsn2_numr((double)*j);
#else
  return tsn2p_index_of(k, j) && (*j != 0 || !signbit(k));
#endif
}
// a == b converts an object to a primitive (may run code)
static inline __attribute__((always_inline)) bool tsn2p_eq_converts(TsnV a, TsnV b) {
  bool oa = TSN2_TOP(a) > TSN2_STR && !tsn2_issym(a), ob = TSN2_TOP(b) > TSN2_STR && !tsn2_issym(b);
  return oa != ob && !tsn2_nullish(oa ? b : a);
}
// an integer shadow (src/emit_c_fast.rs) outside |j| < 2^51
static inline __attribute__((always_inline)) bool tsn2p_jbig(int64_t j) { return ((uint64_t)j + (1ull << 51)) >> 52; }
static inline __attribute__((always_inline)) TsnV tsn2p_arr_getd(TsnV o, double k) {
  int64_t j; TsnArr2 *a = TSN2_PARR(o);
  if (__builtin_expect(tsn2p_index_of(k, &j) && (uint64_t)j < a->len, 1)) { TsnV v = tsn2_arr_get(a, (uint32_t)j); if (__builtin_expect(v != TSN2_HOLE, 1)) return v; }
  return tsn2p_get_elem_slow(o, k);   // a hole, out of range, not an index
}
static inline __attribute__((always_inline)) void tsn2p_arr_setd(TsnV o, double k, TsnV v) {
  int64_t j; TsnArr2 *a = TSN2_PARR(o);
  if (__builtin_expect(tsn2p_index_of(k, &j) && (uint64_t)j < a->len, 1)) { tsn2_arr_put(a, (uint32_t)j, v); return; }
  tsn2p_set_elem_slow(o, k, v);
}
// a[n] = v in a fast loop (src/emit_c_fast.rs), n the length its locals hold: an append when a has room (no new buffer here); keeps
// the elements kind; false (nothing done) otherwise, and the store takes the slow path (rrule's `repeat` fills a fresh `[]`
// by index: each turn went out of the loop and through tsn2_set_elem). As tsn2p_set_fast's append and tsn2_arr_set_past,
// it does not look for index keys on the prototypes (an accessor there is not called for an array: rt as it is).
// Never collects.
TSN2_FN __attribute__((noinline)) bool tsn2p_arr_app(TsnV o, TsnV v) {   // (out of line: one call per site, pi's .text)
  TsnArr2 *a = TSN2_PARR(o);
#if defined(TSN2_VERIFY) || defined(TSN2_ESC)
  return a->len < a->cap && !(a->hc->oflags & TSN2_HC_INTEG) && tsn2_arr_append_gr(a, v, false);
#else
  return a->len < a->cap && !(a->hc->oflags & TSN2_HC_INTEG) && tsn2_arr_append_gr(a, v, true);
#endif
}
// ToNumber of an element read by a double key (OOp::ArrGetDN: every use of the element is a ToNumber of a primitive that is
// not a string / BigInt, IPred::NumPrim): the elements kind is tested once; I32 / DP elements are the number itself
static inline __attribute__((always_inline)) double tsn2p_arr_getdn(TsnV o, double k) {
  int64_t j; TsnArr2 *a = TSN2_PARR(o);
  if (tsn2p_index_of(k, &j) && (uint64_t)j < a->len) {
    double d;
    if (tsn2_arr_num(a, (uint32_t)j, &d)) return d;
    TsnV v = tsn2_arr_get(a, (uint32_t)j);
    if (v != TSN2_HOLE) return tsn2p_tonum(v);
  }
  return tsn2p_getn_slow(o, k);   // a hole, out of range, not an index (a pending exception: checked after)
}
// the same by an integer index (OOp::ArrGetIN)
static inline __attribute__((always_inline)) double tsn2p_arr_getin(TsnV o, int64_t i) {
  TsnArr2 *a = TSN2_PARR(o);
  if (__builtin_expect((uint64_t)i < a->len, 1)) {
    double d;
    if (tsn2_arr_num(a, (uint32_t)i, &d)) return d;
    TsnV v = tsn2_arr_get(a, (uint32_t)i);
    if (v != TSN2_HOLE) return tsn2p_tonum(v);
  }
  return tsn2p_getn_slow(o, (double)i);
}
// (not an array: undefined / null, a TypeError — called directly, not through tsn2p_pcall3: an Error created under the
// trampoline crashes Error.stack's unwinder, docs/bugs.md "pcall trampoline has no CFI")
TSN2_FN __attribute__((cold, noinline)) double tsn2p_getn_cold(TsnV o, int64_t i) { return tsn2_tonum(tsn2_get_elem(o, tsn2_num((double)i))); }
TSN2_FN __attribute__((cold, noinline)) TsnV tsn2p_geti_cold(TsnV o, int64_t i) { return tsn2_get_elem(o, tsn2_num((double)i)); }
TSN2_FN __attribute__((cold, noinline)) void tsn2p_seti_cold(TsnV o, int64_t i, TsnV v) { tsn2_set_elem_wb(o, tsn2_num((double)i), v); }
static inline __attribute__((always_inline)) double tsn2p_arr_getinc(TsnV o, int64_t i) { return __builtin_expect(tsn2_isarr(o), 1) ? tsn2p_arr_getin(o, i) : tsn2p_getn_cold(o, i); }
static inline __attribute__((always_inline)) TsnV tsn2p_arr_getic(TsnV o, int64_t i) { return __builtin_expect(tsn2_isarr(o), 1) ? tsn2p_arr_geti(o, i) : tsn2p_geti_cold(o, i); }
static inline __attribute__((always_inline)) void tsn2p_arr_setic(TsnV o, int64_t i, TsnV v) { if (__builtin_expect(tsn2_isarr(o), 1)) tsn2p_arr_seti(o, i, v); else tsn2p_seti_cold(o, i, v); }
static inline __attribute__((always_inline)) double tsn2p_arr_getdnc(TsnV o, double k) { return __builtin_expect(tsn2_isarr(o), 1) ? tsn2p_arr_getdn(o, k) : tsn2p_getn_slow(o, k); }
static inline __attribute__((always_inline)) TsnV tsn2p_arr_getdc(TsnV o, double k) { return tsn2_isarr(o) ? tsn2p_arr_getd(o, k) : tsn2_get_elem(o, tsn2_num(k)); }
static inline __attribute__((always_inline)) void tsn2p_arr_setdc(TsnV o, double k, TsnV v) { if (tsn2_isarr(o)) tsn2p_arr_setd(o, k, v); else tsn2_set_elem(o, tsn2_num(k), v); }
// `[x0, ..., xn-1][k]` whose array nothing else sees (lir_opt.rs lit_pick_plan): an index below n is that element, no array is
// made; any other key makes the array then and reads it, as the program would (a getter on a prototype sees the same array)
TSN2_FN __attribute__((cold, noinline)) TsnV tsn2p_lit_pick_slow(uint32_t n, const TsnV *a, TsnV k) { return tsn2_get_elem(tsn2_new_arr(n, a), k); }
#define tsn2p_lit_pickd(k, ...) ({ const TsnV pa_[] = { __VA_ARGS__ }; double pk_ = (k); int64_t pj_; \
  (tsn2p_index_of(pk_, &pj_) && (uint64_t)pj_ < sizeof pa_ / sizeof pa_[0]) ? pa_[pj_] : tsn2p_lit_pick_slow(sizeof pa_ / sizeof pa_[0], pa_, tsn2_num(pk_)); })
#define tsn2p_lit_pick(k, ...) ({ TsnV pv_ = (k); __builtin_expect(tsn2_isnum(pv_), 1) ? tsn2p_lit_pickd(tsn2_d(pv_), __VA_ARGS__) \
  : ({ const TsnV pb_[] = { __VA_ARGS__ }; tsn2p_lit_pick_slow(sizeof pb_ / sizeof pb_[0], pb_, pv_); }); })
// an element read of a site's one array of constants (lir_opt.rs arr_shared_plan): nothing stores into it, so an index below
// the length is that element; any other key reads a fresh copy, as a fresh literal would be (a getter of a prototype can see
// the receiver, and keep it)
// (static inline: a copy only in the units that read such an array — no runtime-unit code for programs without one)
static inline __attribute__((cold, noinline)) TsnV tsn2p_shr_slow(TsnV o, TsnV k) {
  const TsnArr2 *a = TSN2_PARR(o); TsnV t[16]; uint32_t n = a->len;
  for (uint32_t i = 0; i < n; i++) t[i] = tsn2_arr_get(a, i);
  return tsn2_get_elem(tsn2_new_arr(n, t), k);
}
static inline __attribute__((always_inline)) TsnV tsn2p_shr_getd(TsnV o, double k) {
  int64_t j; const TsnArr2 *a = TSN2_PARR(o);
  if (__builtin_expect(tsn2p_index_of(k, &j) && (uint64_t)j < a->len, 1)) return tsn2_arr_get(a, (uint32_t)j);
  return tsn2p_shr_slow(o, tsn2_num(k));
}
static inline __attribute__((always_inline)) TsnV tsn2p_shr_get(TsnV o, TsnV k) { return __builtin_expect(tsn2_isnum(k), 1) ? tsn2p_shr_getd(o, tsn2_d(k)) : tsn2p_shr_slow(o, k); }
// OOp::ArrGetV / ArrSetV: a tagged key — a number takes the double-key path, anything else the generic [[Get]] / [[Set]]
static inline __attribute__((always_inline)) TsnV tsn2p_arr_getv(TsnV o, TsnV k) { return __builtin_expect(tsn2_isnum(k), 1) ? tsn2p_arr_getd(o, tsn2_d(k)) : tsn2_get_elem(o, k); }
static inline __attribute__((always_inline)) TsnV tsn2p_arr_getvc(TsnV o, TsnV k) { return __builtin_expect(tsn2_isnum(k), 1) ? tsn2p_arr_getdc(o, tsn2_d(k)) : tsn2_get_elem(o, k); }
static inline __attribute__((always_inline)) void tsn2p_arr_setv(TsnV o, TsnV k, TsnV v) { if (__builtin_expect(tsn2_isnum(k), 1)) tsn2p_arr_setd(o, tsn2_d(k), v); else tsn2_set_elem_wb(o, k, v); }
static inline __attribute__((always_inline)) void tsn2p_arr_setvc(TsnV o, TsnV k, TsnV v) { if (__builtin_expect(tsn2_isnum(k), 1)) tsn2p_arr_setdc(o, tsn2_d(k), v); else tsn2_set_elem_wb(o, k, v); }
// the growth path of push: growing may collect (the argument array is on the stack, scanned); the new length comes back
TSN2_FN __attribute__((cold, noinline, used)) uint64_t tsn2p_push_slow_u(uint64_t o, uint64_t v, uint64_t u) {
  (void)u; TsnV av_[1] = { v };
  return (uint64_t)(int64_t)tsn2_d(tsn2_arr_push(NULL, o, 1, av_));
}
static inline __attribute__((always_inline)) int64_t tsn2p_arr_push1(TsnV o, TsnV v) {
  TsnArr2 *a = TSN2_PARR(o);
  if (__builtin_expect(a->len < a->cap, 1)) { tsn2_arr_append(a, v); return a->len; }
  return (int64_t)tsn2p_pcall3(tsn2p_push_slow_u, o, v, 0);
}
#ifdef TSN2_EK
// elements kinds: arrays proven (predict.rs f64_site) to store doubles; TSN2_VERIFY checks the kind
static inline TsnArr2 *tsn2p_arrf(TsnV o) {
  TsnArr2 *a = TSN2_PARR(o);
#ifdef TSN2_VERIFY
  if (!tsn2_pend && tsn2_arr_ek(a) != TSN2_AK_DP && tsn2_arr_ek(a) != TSN2_AK_DH) tsn2p_pred_fail("double elements");
#endif
  return a;
}
// (the generic paths through the register-preserving trampoline, like the other element accesses)
static inline __attribute__((always_inline)) TsnV tsn2p_arr_getf(TsnV o, int64_t i) {
  TsnArr2 *a = tsn2p_arrf(o);
  if (__builtin_expect((uint64_t)i < a->len, 1)) { TsnV v = tsn2_arr_f64_get(a, (uint32_t)i); if (__builtin_expect(v != TSN2_HOLE, 1)) return v; }
  return tsn2p_get_elem_slow(o, (double)i);
}
// OOp::ArrGetFN: element i of a double-kind array as its number (a hole or out of range: the generic path, ToNumber'd)
static inline __attribute__((always_inline)) double tsn2p_arr_getfn(TsnV o, int64_t i) {
  TsnArr2 *a = tsn2p_arrf(o);
  if (__builtin_expect((uint64_t)i < a->len, 1)) { double d; if (__builtin_expect(tsn2_arr_f64_num(a, (uint32_t)i, &d), 1)) return d; }
  return tsn2p_getn_slow(o, (double)i);
}
static inline __attribute__((always_inline)) void tsn2p_arr_setf(TsnV o, int64_t i, double d) {
  TsnArr2 *a = tsn2p_arrf(o);
  if (__builtin_expect((uint64_t)i < a->len, 1)) { tsn2_arr_f64_put(a, (uint32_t)i, d); return; }
  tsn2p_set_elem_slow(o, (double)i, tsn2_numr(d));
}
static inline __attribute__((always_inline)) int64_t tsn2p_arr_pushf(TsnV o, double d) {
  TsnArr2 *a = tsn2p_arrf(o);
  if (__builtin_expect(a->len < a->cap, 1)) { tsn2_arr_f64_append(a, d); return a->len; }
  return (int64_t)tsn2p_pcall3(tsn2p_push_slow_u, o, tsn2_numr(d), 0);
}
static inline TsnV tsn2p_new_arr_f64(uint32_t n, const double *d) { return tsn2_new_arr_f64(n, d); }
#endif
#endif
