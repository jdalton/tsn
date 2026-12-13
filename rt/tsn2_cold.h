// tsn2_cold.h — out-of-line twins of the runtime's larger inline fast paths (src/emit_c_cold.rs): what generated code
// calls outside loops, one copy in the program.
#ifndef TSN2_COLD_H
#define TSN2_COLD_H
#define TSN2_TWIN __attribute__((noinline))
#define TSN2_TWIN1 TSN2_TWIN   // (in functions no loop runs only)
TSN2_FN TSN2_TWIN1 bool tsn2_truthy_o(TsnV v) { return tsn2_truthy(v); }
// outside loops, in functions a loop may run: objects, strings, true / false / undefined / null inline
static inline bool tsn2_truthy_m(TsnV v) {
  uint64_t top = TSN2_TOP(v);
  if (top > TSN2_STR) return true;
  if (top == TSN2_STR) return tsn2_s(v)->len != 0;
  if (top == TSN2_SPECIAL) return (uint32_t)v == (uint32_t)TSN2_TRUE;
  return tsn2_truthy_o(v);
}
TSN2_FN TSN2_TWIN1 TsnV tsn2_add_o(TsnV a, TsnV b) { return tsn2_add(a, b); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_get_o(TsnV o, TsnStr2 *k, TsnIC2 *ic) { return tsn2_get(o, k, ic); }
TSN2_FN TSN2_TWIN1 void tsn2_set_o(TsnV o, TsnStr2 *k, TsnV v, TsnIC2 *ic) { tsn2_set(o, k, v, ic); }
TSN2_FN TSN2_TWIN1 void tsn2_set_wb_o(TsnV o, TsnStr2 *k, TsnV v, TsnIC2 *ic) { tsn2_set_wb(o, k, v, ic); }
TSN2_FN TSN2_TWIN TsnV tsn2_new_obj0_o(TsnHC2 **site) { return tsn2_new_obj0(site); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_new_obj_o(TsnHC2 **site, int n, TsnStr2 *const *keys, const TsnV *vals) { return tsn2_new_obj(site, n, keys, vals); }
TSN2_FN TSN2_TWIN1 TsnObj2 *tsn2_alloc_obj_noinit_o(TsnHC2 *h, uint32_t cap) { return tsn2_alloc_obj_noinit(h, cap); }
TSN2_FN TSN2_TWIN1 TsnObj2 *tsn2p_lit_alloc_o(TsnHC2 *h, uint32_t cap) { return tsn2p_lit_alloc(h, cap); }
TSN2_FN TSN2_TWIN1 bool tsn2_lt_o(TsnV a, TsnV b) { return tsn2_lt(a, b); }
TSN2_FN TSN2_TWIN1 bool tsn2_le_o(TsnV a, TsnV b) { return tsn2_le(a, b); }
TSN2_FN TSN2_TWIN1 double tsn2_tonum_o(TsnV v) { return tsn2_tonum(v); }
TSN2_FN TSN2_TWIN1 double tsn2_tonum_mix_o(TsnV v) { return tsn2_tonum_mix(v); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_sub_v_o(TsnV a, TsnV b) { return tsn2_sub_v(a, b); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_mul_v_o(TsnV a, TsnV b) { return tsn2_mul_v(a, b); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_band_v_o(TsnV a, TsnV b) { return tsn2_band_v(a, b); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_bor_v_o(TsnV a, TsnV b) { return tsn2_bor_v(a, b); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_bxor_v_o(TsnV a, TsnV b) { return tsn2_bxor_v(a, b); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_shl_v_o(TsnV a, TsnV b) { return tsn2_shl_v(a, b); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_shr_v_o(TsnV a, TsnV b) { return tsn2_shr_v(a, b); }
TSN2_FN TSN2_TWIN1 bool tsn2_looseeq_o(TsnV a, TsnV b) { return tsn2_looseeq(a, b); }
TSN2_FN TSN2_TWIN1 TsnV tsn2_bitnot_v_o(TsnV v) { return tsn2_bitnot_v(v); }
// IPred::StrMaybe / DateMaybe (lir_opt.rs CallNativeS): the native `f` when the receiver passes the class test, else the
// method call through the site's cache; inline in loops (f a constant: a direct call), a shared call elsewhere
#define TSN2_NSHELP(name, test) \
  static inline __attribute__((always_inline)) TsnV name(TsnCode2 f, TsnV o, TsnStr2 *k, TsnPIC2 **cp, int argc, const TsnV *argv) { \
    return test(o) ? f(NULL, o, argc, argv) : tsn2p_callm(o, k, cp, argc, argv); } \
  TSN2_FN TSN2_TWIN TsnV name##_o(TsnCode2 f, TsnV o, TsnStr2 *k, TsnPIC2 **cp, int argc, const TsnV *argv) { return name(f, o, k, cp, argc, argv); }
TSN2_NSHELP(tsn2p_ns_str, tsn2_isstr)
TSN2_NSHELP(tsn2p_ns_arr, tsn2_isarr0)
TSN2_NSHELP(tsn2p_ns_num, tsn2_isnum)
// OOp::CallNativeS of Array.prototype.push(x) / pop() on a receiver that may be an array (pinned):
// inline the common plain-array fast path (no indirect call, no stack argv array, no tsn2_arr_reserve call).
static inline __attribute__((always_inline)) TsnV tsn2p_push1_maybe(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnV v) {
  if (__builtin_expect(tsn2_isobj(o), 1)) {
    TsnArr2 *a = (TsnArr2 *)tsn2_o(o);
    if (__builtin_expect(a->hc == tsn2_arr_root && a->len < a->cap, 1)) {
      tsn2_arr_append(a, v);
      return tsn2_num(a->len);
    }
  }
  const TsnV a1[1] = { v };
  return tsn2p_ns_arr_o(tsn2_arr_push, o, k, cp, 1, a1);
}
static inline __attribute__((always_inline)) TsnV tsn2p_pop0_maybe(TsnV o, TsnStr2 *k, TsnPIC2 **cp) {
  if (__builtin_expect(tsn2_isobj(o), 1)) {
    TsnArr2 *a = (TsnArr2 *)tsn2_o(o);
    if (__builtin_expect(a->hc == tsn2_arr_root && a->len > 0, 1)) {
      TsnV v = tsn2_arr_get(a, --a->len);
      return __builtin_expect(v != TSN2_HOLE, 1) ? v : TSN2_UNDEF;
    }
  }
  return tsn2p_ns_arr_o(tsn2_arr_pop, o, k, cp, 0, NULL);
}
#ifdef TSN2_HAVE_REGEX
TSN2_NSHELP(tsn2p_ns_regexp, tsn2_isregexp0)
// A site whose regular expression the compiler predicted (src/re_pred.rs; x: its matcher, f8 that one's function for
// one-byte subjects, both the program's own: lir_opt.rs `+x`): when the object is a RegExp as made with that matcher and the
// subject a flat one-byte string, the call is the matcher's; the general call otherwise. Where the pattern is neither global
// nor sticky a number in lastIndex means nothing of the object is read or written (as TSN2_RE_LEAN / _STATELESS); a
// global one's replace writes lastIndex 0 and reads none. Under TSN2_VERIFY every such match is compared with the engine's, as tsn2_re_run does.
typedef int (*TsnRxF8)(const uint8_t *, int, int, int *);
// the subject: a flat one-byte string; out of line a rope or a substring node of one-byte units (flattened as the general
// path would). Its units at *b; returns the string the offsets refer to (tsn2_flat_or_part), NULL when it is not such a string
static inline __attribute__((always_inline)) TsnStr2 *tsn2p_rxd_subj(TsnV a, const uint8_t **b) {
  if (!tsn2_isstr(a)) return NULL;
  TsnStr2 *s = tsn2_s(a);
  if (__builtin_expect(s->kind == TSN2_S1, 1)) { *b = tsn2_s1p(s); return s; }
  return tsn2_rxd_subj_slow(s, b);
}
static inline __attribute__((always_inline)) bool tsn2p_rxd_run(TsnV re, TsnStr2 *f, const uint8_t *b, TsnRxF8 f8, int *caps) {
  int r = f8(b, 0, (int)f->len, caps);
#ifdef TSN2_VERIFY
  tsn2_rxd_check(re, f, r, caps);
#else
  (void)re;
#endif
  TSN2_REL_SAVE(r, f, caps, tsn2_re(re)->code->rx->ncap);
  return r != 0;
}
static inline __attribute__((always_inline)) bool tsn2p_rxd_is(TsnV o, const TsnRx2 *x) { return tsn2_isobj(o) && tsn2_re_std(o) && tsn2_re(o)->code->rx == x; }
static inline __attribute__((always_inline)) TsnV tsn2p_rxd_test(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnV a, const TsnRx2 *x, TsnRxF8 f8) {
  TsnStr2 *f; const uint8_t *b;
  if (__builtin_expect(tsn2p_rxd_is(o, x) && tsn2_isnum(tsn2_re(o)->s0) && (f = tsn2p_rxd_subj(a, &b)), 1)) {
    int caps[32]; return tsn2_bool(tsn2p_rxd_run(o, f, b, f8, caps));
  }
  return tsn2p_ns_regexp_o(tsn2_rep_test0, o, k, cp, 1, (const TsnV[]){ a });
}
static inline __attribute__((always_inline)) TsnV tsn2p_rxd_exec(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnV a, const TsnRx2 *x, TsnRxF8 f8) {
  TsnStr2 *f; const uint8_t *b;
  if (__builtin_expect(tsn2p_rxd_is(o, x) && tsn2_isnum(tsn2_re(o)->s0) && (f = tsn2p_rxd_subj(a, &b)), 1)) {
    int caps[32]; return tsn2p_rxd_run(o, f, b, f8, caps) ? tsn2_re_result_first(o, f, caps) : TSN2_NULL;
  }
  return tsn2p_ns_regexp_o(tsn2_rep_exec, o, k, cp, 1, (const TsnV[]){ a });
}
// s.match(re), re not global; str: s is a proven string (no method call to fall back to)
static inline __attribute__((always_inline)) TsnV tsn2p_rxd_match(TsnV s, TsnStr2 *k, TsnPIC2 **cp, TsnV re, const TsnRx2 *x, TsnRxF8 f8, int u, int str) {
  TsnStr2 *f; const uint8_t *b;
  if (__builtin_expect(tsn2p_rxd_is(re, x) && tsn2_isnum(tsn2_re(re)->s0) && (f = tsn2p_rxd_subj(s, &b)), 1)) {
    int caps[32]; return tsn2p_rxd_run(re, f, b, f8, caps) ? tsn2_re_result_first(re, f, caps) : TSN2_NULL;
  }
  return str ? tsn2_strp_match(NULL, s, 1, (const TsnV[]){ re }) : u ? tsn2p_ns_stru_o(tsn2_strp_match, s, k, cp, 1, (const TsnV[]){ re }) : tsn2p_ns_str_o(tsn2_strp_match, s, k, cp, 1, (const TsnV[]){ re });
}
// s.replace(re, r) / s.replaceAll(re, r) (nat: the native; g: the pattern is global): no match, the usual end, is s itself
static inline __attribute__((always_inline)) TsnV tsn2p_rxd_replace(TsnCode2 nat, TsnV s, TsnStr2 *k, TsnPIC2 **cp, TsnV re, TsnV r, const TsnRx2 *x, TsnRxF8 f8, int g, int u, int str) {
  TsnStr2 *f; const uint8_t *b;
  if (__builtin_expect(tsn2p_rxd_is(re, x) && (g || tsn2_isnum(tsn2_re(re)->s0)) && tsn2_isstr(r) && (f = tsn2p_rxd_subj(s, &b)), 1)) {
    int caps[32];
    if (!tsn2p_rxd_run(re, f, b, f8, caps)) { if (g) tsn2_re(re)->s0 = tsn2_num(0); return s; }
    return tsn2_re_replace_first(f, re, r, caps);
  }
  return str ? nat(NULL, s, 2, (const TsnV[]){ re, r }) : u ? tsn2p_ns_stru_o(nat, s, k, cp, 2, (const TsnV[]){ re, r }) : tsn2p_ns_str_o(nat, s, k, cp, 2, (const TsnV[]){ re, r });
}
// the same with no result array (lir_opt.rs State::rx_caps: the result is only tested for null and read at constant
// indices below the pattern's capture count, or for groups / index): the marker tsn2_rxc_v for a match, its offsets left in
// tsn2_rxc_caps for the tsn2p_rxc_* calls right behind (what the code reads, made from the offsets); the general call's
// array otherwise (tsn2p_rxc_get / _getk read that)
static inline __attribute__((always_inline)) TsnV tsn2p_rxd_exec_c(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnV a, const TsnRx2 *x, TsnRxF8 f8) {
  TsnStr2 *f; const uint8_t *b;
  if (__builtin_expect(tsn2p_rxd_is(o, x) && tsn2_isnum(tsn2_re(o)->s0) && (f = tsn2p_rxd_subj(a, &b)), 1)) return tsn2p_rxd_run(o, f, b, f8, tsn2_rxc_caps) ? tsn2_rxc_v : TSN2_NULL;
  return tsn2p_ns_regexp_o(tsn2_rep_exec, o, k, cp, 1, (const TsnV[]){ a });
}
static inline __attribute__((always_inline)) TsnV tsn2p_rxd_match_c(TsnV s, TsnStr2 *k, TsnPIC2 **cp, TsnV re, const TsnRx2 *x, TsnRxF8 f8, int u, int str) {
  TsnStr2 *f; const uint8_t *b;
  if (__builtin_expect(tsn2p_rxd_is(re, x) && tsn2_isnum(tsn2_re(re)->s0) && (f = tsn2p_rxd_subj(s, &b)), 1)) return tsn2p_rxd_run(re, f, b, f8, tsn2_rxc_caps) ? tsn2_rxc_v : TSN2_NULL;
  return str ? tsn2_strp_match(NULL, s, 1, (const TsnV[]){ re }) : u ? tsn2p_ns_stru_o(tsn2_strp_match, s, k, cp, 1, (const TsnV[]){ re }) : tsn2p_ns_str_o(tsn2_strp_match, s, k, cp, 1, (const TsnV[]){ re });
}
static inline __attribute__((always_inline)) TsnV tsn2p_rxc_cap(TsnV m, TsnV s, int k) { return m == tsn2_rxc_v ? tsn2_rxc_capv(s, k) : TSN2_UNDEF; }
static inline __attribute__((always_inline)) TsnV tsn2p_rxc_groups(TsnV m, TsnV re, TsnV s) { return m == tsn2_rxc_v ? tsn2_rxc_groupsv(re, s) : TSN2_UNDEF; }
static inline __attribute__((always_inline)) TsnV tsn2p_rxc_index(TsnV m) { return m == tsn2_rxc_v ? tsn2_num(tsn2_rxc_caps[0]) : TSN2_UNDEF; }
static inline __attribute__((always_inline)) TsnV tsn2p_rxc_getk(TsnV m, TsnV c, TsnStr2 *k) { return __builtin_expect(m == tsn2_rxc_v, 1) ? c : tsn2_getk(m, k); }
static inline __attribute__((always_inline)) TsnV tsn2p_rxc_get(TsnV m, TsnV c, int k) { return __builtin_expect(m == tsn2_rxc_v, 1) ? c : tsn2_get_elem(m, tsn2_num(k)); }
// (the units of a one-file program see the matchers; split programs have no such site: src/re_pred.rs `on`)
#define tsn2p_rx_test(o, k, cp, a, x, f8) tsn2p_rxd_test(o, k, cp, a, &x, f8)
#define tsn2p_rx_exec(o, k, cp, a, x, f8) tsn2p_rxd_exec(o, k, cp, a, &x, f8)
#define tsn2p_rx_exec_c(o, k, cp, a, x, f8) tsn2p_rxd_exec_c(o, k, cp, a, &x, f8)
#define tsn2p_rx_match(s, k, cp, re, x, f8, u) tsn2p_rxd_match(s, k, cp, re, &x, f8, u, 0)
#define tsn2p_rx_match_c(s, k, cp, re, x, f8, u) tsn2p_rxd_match_c(s, k, cp, re, &x, f8, u, 0)
#define tsn2p_rx_replace(nat, s, k, cp, re, r, x, f8, g, u) tsn2p_rxd_replace(nat, s, k, cp, re, r, &x, f8, g, u, 0)
#define tsn2p_rxs_match(s, re, x, f8) tsn2p_rxd_match(s, NULL, NULL, re, &x, f8, 0, 1)
#define tsn2p_rxs_match_c(s, re, x, f8) tsn2p_rxd_match_c(s, NULL, NULL, re, &x, f8, 0, 1)
#define tsn2p_rxs_replace(nat, s, re, r, x, f8, g) tsn2p_rxd_replace(nat, s, NULL, NULL, re, r, &x, f8, g, 0, 1)
// (outside loops: the general calls, as before)
#define tsn2p_rx_test_o(o, k, cp, a, x, f8) tsn2p_ns_regexp_o(tsn2_rep_test0, o, k, cp, 1, (const TsnV[]){ a })
#define tsn2p_rx_exec_o(o, k, cp, a, x, f8) tsn2p_ns_regexp_o(tsn2_rep_exec, o, k, cp, 1, (const TsnV[]){ a })
#define tsn2p_rx_match_o(s, k, cp, re, x, f8, u) ((u) ? tsn2p_ns_stru_o(tsn2_strp_match, s, k, cp, 1, (const TsnV[]){ re }) : tsn2p_ns_str_o(tsn2_strp_match, s, k, cp, 1, (const TsnV[]){ re }))
#define tsn2p_rx_replace_o(nat, s, k, cp, re, r, x, f8, g, u) ((u) ? tsn2p_ns_stru_o(nat, s, k, cp, 2, (const TsnV[]){ re, r }) : tsn2p_ns_str_o(nat, s, k, cp, 2, (const TsnV[]){ re, r }))
#define tsn2p_rxs_match_o(s, re, x, f8) tsn2_strp_match(NULL, s, 1, (const TsnV[]){ re })
#define tsn2p_rx_exec_c_o tsn2p_rx_exec_o
#define tsn2p_rx_match_c_o tsn2p_rx_match_o
#define tsn2p_rxs_match_c_o tsn2p_rxs_match_o
#define tsn2p_rxs_replace_o(nat, s, re, r, x, f8, g) nat(NULL, s, 2, (const TsnV[]){ re, r })
#endif
#if __has_include("tsn2_date.h")
TSN2_NSHELP(tsn2p_ns_date, tsn2_isdate0)
#endif
// (rt/tsn2_collfn.h)
TSN2_FN TSN2_TWIN TsnV tsn2p_cm_get_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnV x) { return tsn2p_cm_get(o, k, cp, x); }
TSN2_FN TSN2_TWIN TsnV tsn2p_cm_has_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnV x) { return tsn2p_cm_has(o, k, cp, x); }
TSN2_FN TSN2_TWIN TsnV tsn2p_cm_del_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnV x) { return tsn2p_cm_del(o, k, cp, x); }
TSN2_FN TSN2_TWIN TsnV tsn2p_cm_sadd_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnV x) { return tsn2p_cm_sadd(o, k, cp, x); }
TSN2_FN TSN2_TWIN TsnV tsn2p_cm_set_o(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnV x, TsnV v) { return tsn2p_cm_set(o, k, cp, x, v); }
// a receiver-contract function's generic body (src/emit_c_cold.rs GENERIC: the body after a failed check, every fast path
// out of line) and, outside cycles, the functions no loop runs (ONCE)
TSN2_FN TSN2_TWIN TsnV tsn2p_priv_get_o(TsnV o, TsnV name, TsnPIC2 **cp) { return tsn2p_priv_get(o, name, cp); }
TSN2_FN TSN2_TWIN TsnV tsn2p_priv_set_o(TsnV o, TsnV name, TsnV v, TsnPIC2 **cp) { return tsn2p_priv_set(o, name, v, cp); }
TSN2_FN TSN2_TWIN bool tsn2_stricteq_o(TsnV a, TsnV b) { return tsn2_stricteq(a, b); }
// the card mark of a store the generated code makes itself (a slot, a cell), functions no loop runs (ONCE)
TSN2_FN TSN2_TWIN void tsn2_wb_o(const void *slot) { tsn2_wb(slot); }
#endif
