// tsn2_arr.h — array element storage: the only code that touches TsnArr2.el (docs/REPORT-v2opt.md "Elements kinds").
// Included by tsn2_obj.h before the [[Get]] / [[Set]] paths.
//
// Every other runtime file reads and writes elements through these accessors; tools/v2-try.sh fails on a direct `->el`
// anywhere else in rt (the collector's visit of the buffer pointer in tsn2_gc_impl.h is the one exception):
//   tsn2_arr_get(a, i)    element i (i < a->len) as a value; TSN2_HOLE for a hole
//   tsn2_arr_put(a, i, v) store v (any value; TSN2_HOLE deletes) at i (i < a->len), barrier included. May change the
//                         elements kind; never allocates
//   tsn2_arr_els_v(a)     (read, or move the array's own elements: anything else stored must tsn2_arr_mark_nn)
//                         the elements as a TsnV buffer (a->len values, holes are TSN2_HOLE) for bulk operations (memcpy /
//                         memmove / argv); turns the array into the generic kind first. Valid until the next allocation
//   tsn2_arr_copy_out(a, from, n, dst)  copy elements [from, from + n) as values (holes as TSN2_HOLE); no kind change
//
// Elements kinds (compiled in with -DTSN2_EK, which the compiler defines under TSN_V2_OPT=ek; without it every array has the
// generic kind and this file is the plain TsnV buffer). Five kinds, a dimension of the hidden class (hc->ekind):
//   TSN2_AK_VH  tagged values, holes are TSN2_HOLE   (0: the generic kind; every class not made here has it)
//   TSN2_AK_VP  tagged values, no holes
//   TSN2_AK_DH  doubles, holes are TSN2_HOLE_F64
//   TSN2_AK_DP  doubles, no holes
//   TSN2_AK_I32 int32 (never -0), no holes
// Transitions only go I32 → DP → DH / VP → VH, DH → VH (one step at a time, in place). The double kinds store canonical
// doubles (a NaN in a TsnV is one of two: tsn2_numr), so a double element's bits are its TsnV; TSN2_HOLE_F64 is a
// signalling NaN no JS value has. Every buffer has 8 bytes per element of capacity, so I32 → DP widens in place and a
// transition never allocates (tsn2_arr_put never collects). The buffer's GC block kind follows the kind: TSN2_GK_RAW (not
// traced) for I32 / doubles, TSN2_GK_VALS for tagged values; a transition to a tagged kind rewrites the block header.
// Kinds are not observable: every read gives the value that was stored.
// The class of each kind: the same keys / prototype / integrity flags, reached through the class's kind transition table
// (hc->ektr, like the prototype transitions of tsn2_integ.h); the roots of the five kinds are tsn2_hc_arrroot_k.
// Debug modes: -DTSN2_EK_EAGER makes every array start as I32 and take every value through tsn2_arr_put (every transition
// path runs); without -DTSN2_EK every array is generic.
#ifndef TSN2_ARR_H
#define TSN2_ARR_H

#define TSN2_AK_VH 0
#define TSN2_AK_VP 1
#define TSN2_AK_DH 2
#define TSN2_AK_DP 3
#define TSN2_AK_I32 4
#define TSN2_HOLE_F64 0x7FF4000000000001ull

// a value that points into the heap (BigInt, string, object, symbol: tags 0xFFFA and up): the stores the card barrier is for
static inline bool tsn2_isheapv(TsnV v) { return v >= (0xFFFAull << 48); }
static inline uint32_t tsn2_arr_ek(const TsnArr2 *a) { return a->hc->ekind; }
// "Maybe not all numbers": bit 0 of the array block's header word `aux`, clear in a new empty array, set by every store of a
// hole or of anything but a number (here and in tsn2_arr_els_v's users: those may only move the array's own elements).
// Clear: every element 0 .. len-1 is a number, so a loop that checked it once (tsn2_arr_allnum) reads elements as doubles with
// no test. Never cleared by a store; tsn2_arr_allnum_slow rescans now and then (new Array(n) filled later): bits 1-15 count its
// calls, so that a scan costs at most 8 elements per call.
#define TSN2_ARR_NN 1u
// (tested first: a loop storing booleans would otherwise carry a read-modify-write of the header from store to store)
static inline void tsn2_arr_mark_nn(TsnArr2 *a) { if (__builtin_expect(!(TSN2_HDR(a)->aux & TSN2_ARR_NN), 0)) TSN2_HDR(a)->aux |= TSN2_ARR_NN; }
static inline int32_t *tsn2_arr_i32(const TsnArr2 *a) { return (int32_t *)(void *)a->el; }

#ifdef TSN2_EK
__attribute__((always_inline))   // with kinds gcc stops inlining it: a call per element read (tokens +23% under ek)
#endif
static inline TsnV tsn2_arr_get(const TsnArr2 *a, uint32_t i) {
#ifdef TSN2_EK
  uint32_t k = a->hc->ekind;
  if (__builtin_expect(k <= TSN2_AK_VP, 1)) return a->el[i];   // tagged values (a V hole is TSN2_HOLE)
  if (k == TSN2_AK_I32) { double d = (double)tsn2_arr_i32(a)[i]; TsnV v; memcpy(&v, &d, 8); return v; }   // never NaN
  TsnV v = a->el[i];
  return k == TSN2_AK_DH && v == TSN2_HOLE_F64 ? TSN2_HOLE : v;
#else
  return a->el[i];
#endif
}

// element i (i < a->len) when it is a number, as a double (I32 / DP: the elements kind is the test); false for anything
// else (a hole, a tagged non-number)
static inline bool tsn2_arr_num(const TsnArr2 *a, uint32_t i, double *d) {
#ifdef TSN2_EK
  uint32_t k = a->hc->ekind;
  if (k == TSN2_AK_I32) { *d = (double)tsn2_arr_i32(a)[i]; return true; }
  if (k == TSN2_AK_DP) { TsnV v = a->el[i]; memcpy(d, &v, 8); return true; }
#endif
  TsnV v = tsn2_arr_get(a, i);
  if (!tsn2_isnum(v)) return false;
  *d = tsn2_d(v);
  return true;
}

#ifdef TSN2_EK
TSN2_VAR TsnHC2 *tsn2_arr_roots[5];
// the root class of kind k (k = 0: the generic root every array had before kinds)
TSN2_FN TsnHC2 *tsn2_hc_arrroot_k(uint32_t k) {
  if (k == TSN2_AK_VH) return tsn2_hc_arrroot();
  if (!tsn2_arr_roots[k]) {
    TsnHC2 *r = tsn2_hc_arrroot(), *h = tsn2_hc_new();
    h->cap = r->cap; h->kind = r->kind; h->proto = r->proto; h->ekind = k;
    tsn2_arr_roots[k] = h;
  }
  return tsn2_arr_roots[k];
}
TSN2_FN TsnHC2 *tsn2_hc_base(TsnHC2 *h);
TSN2_FN TsnHC2 *tsn2_hc_flagged(TsnHC2 *h, uint32_t f);
TSN2_FN TsnHC2 *tsn2_hc_replay(TsnHC2 *h, const TsnHC2 *old, const uint8_t *attrs);
TSN2_FN TsnHC2 *tsn2_hc_proot_ek(uint32_t cap, uint32_t kind, TsnObj2 *p, uint32_t ek);
TSN2_FN TsnHC2 *tsn2_hc_private_root(uint32_t cap, uint32_t kind, TsnObj2 *p);
// the class with h's keys, attributes, prototype and integrity flags whose elements kind is k (cached in h->rare->ektr)
TSN2_FN TsnHC2 *tsn2_hc_with_ekind(TsnHC2 *h, uint32_t k) {
  if (h->ekind == k) return h;
  if (h->rare && h->rare->ektr[k]) return h->rare->ektr[k];
  TsnHC2 *b = tsn2_hc_base(h), *r;
  if (h->oflags & TSN2_HC_PROTO) { tsn2_proto_epoch++; r = tsn2_hc_private_root(b->cap, b->kind, b->proto); r->ekind = k; }
  else if (b == tsn2_hc_arrroot_k(h->ekind)) r = tsn2_hc_arrroot_k(k);
  else r = tsn2_hc_proot_ek(b->cap, b->kind, b->proto, k);
  TsnHC2 *c = tsn2_hc_flagged(tsn2_hc_replay(r, h, NULL), h->oflags & TSN2_HC_INTEG);
  tsn2_hc_rare(h)->ektr[k] = c;
  return c;
}
// the least kind above both (I32 < DP < DH < VH, DP < VP < VH)
static inline uint32_t tsn2_ek_join(uint32_t x, uint32_t y) {
  if (x == y || y == TSN2_AK_I32) return x;
  if (x == TSN2_AK_I32) return y;
  if (x == TSN2_AK_DP) return y;
  if (y == TSN2_AK_DP) return x;
  return TSN2_AK_VH;
}
// make a's kind at least `to`: one move of storage and class (I32 → DP / DH / VP / VH, DP → DH / VP / VH, DH → VH, VP → VH)
TSN2_FN __attribute__((noinline)) void tsn2_arr_to(TsnArr2 *a, uint32_t to) {
  uint32_t k = a->hc->ekind, n = a->len;
  to = tsn2_ek_join(k, to);
  if (k == to) return;
  if (a->el) {
    if (k == TSN2_AK_I32) {   // widen in place, from the end (element i's double covers int slots 2i, 2i+1 >= i)
      int32_t *ip = tsn2_arr_i32(a);
      double *dp = (double *)(void *)a->el;
      for (uint32_t i = n; i-- > 0;) { int32_t x = ip[i]; dp[i] = (double)x; }
    }
    if (to <= TSN2_AK_VP && k > TSN2_AK_VP) {   // numbers become tagged values: holes, then the block kind
      if (k == TSN2_AK_DH) for (uint32_t i = 0; i < n; i++) if (a->el[i] == TSN2_HOLE_F64) a->el[i] = TSN2_HOLE;
      TSN2_HDR(a->el)->kind = TSN2_GK_VALS;   // numbers only so far: no barrier needed, unless on a quarantined nursery page
      if (tsn2_gc_isnursery(a->el) && tsn2_gc.npage[(size_t)((const char *)a->el - tsn2_gc.nlo) >> TSN2_NPAGE_SHIFT] == 2)
        tsn2_gc_note_pinned_refs(a->el);
    }
  }
  a->hc = tsn2_hc_with_ekind(a->hc, to);
}
static inline bool tsn2_is_i32(double d) { return d >= -2147483648.0 && d <= 2147483647.0 && d == (double)(int32_t)d && (d != 0 || !signbit(d)); }
// the kind that can hold v (a value, or TSN2_HOLE)
static inline uint32_t tsn2_ek_of(TsnV v) {
  if (v == TSN2_HOLE) return TSN2_AK_DH;
  if (!tsn2_isnum(v)) return TSN2_AK_VP;
  return tsn2_is_i32(tsn2_d(v)) ? TSN2_AK_I32 : TSN2_AK_DP;
}
TSN2_FN void tsn2_arr_put_slow(TsnArr2 *a, uint32_t i, TsnV v) {
  if (!tsn2_isnum(v)) tsn2_arr_mark_nn(a);
  for (;;) {
    switch (a->hc->ekind) {
    case TSN2_AK_VH: a->el[i] = v; if (tsn2_isheapv(v)) tsn2_wb(&a->el[i]); return;
    case TSN2_AK_VP: if (v == TSN2_HOLE) break; a->el[i] = v; if (tsn2_isheapv(v)) tsn2_wb(&a->el[i]); return;
    case TSN2_AK_DP: if (!tsn2_isnum(v)) break; a->el[i] = v; return;
    case TSN2_AK_DH: if (v == TSN2_HOLE) { a->el[i] = TSN2_HOLE_F64; return; } if (!tsn2_isnum(v)) break; a->el[i] = v; return;
    case TSN2_AK_I32: if (!tsn2_isnum(v) || !tsn2_is_i32(tsn2_d(v))) break; tsn2_arr_i32(a)[i] = (int32_t)tsn2_d(v); return;
    }
    tsn2_arr_to(a, tsn2_ek_of(v));
  }
}
#endif

static inline __attribute__((always_inline)) void tsn2_arr_put(TsnArr2 *a, uint32_t i, TsnV v) {
#ifdef TSN2_EK
  uint32_t k = a->hc->ekind;
  if (__builtin_expect(k > TSN2_AK_VP || (k == TSN2_AK_VP && v == TSN2_HOLE), 0)) {   // stores that keep the kind inline; transitions out of line
    if (k != TSN2_AK_VP && tsn2_isnum(v)) {
      if (k != TSN2_AK_I32) { a->el[i] = v; return; }
      double d = tsn2_d(v);
      if (tsn2_is_i32(d)) { tsn2_arr_i32(a)[i] = (int32_t)d; return; }
    }
    tsn2_arr_put_slow(a, i, v);
    return;
  }
#endif
  a->el[i] = v;
  if (tsn2_isnum(v)) return;
  tsn2_arr_mark_nn(a);
  if (tsn2_isheapv(v)) tsn2_wb(&a->el[i]);   // numbers, booleans, undefined / null point nowhere: no card (folds for constants)
}
#if defined(__x86_64__) && defined(__GNUC__)
// tsn2_arr_append and the hole test by general registers only, for the functions that save no register (tsn2p_set_fast /
// tsn2p_get_fast, tsn2_opt.h: no xmm register may be touched there, so no double is converted — a number's bits are read).
#define TSN2_GR __attribute__((always_inline, target("general-regs-only")))
#else
#define TSN2_GR __attribute__((always_inline))
#endif
// v's bits are those of an int32 that is not -0: its value
static inline TSN2_GR bool tsn2_bits_i32(uint64_t b, int32_t *out) {
  if (!b) { *out = 0; return true; }
  uint32_t e = (uint32_t)(b >> 52) & 0x7FF;
  if (e < 1023 || e > 1023 + 30) return false;
  uint32_t sh = 1075 - e;
  uint64_t m = (b & 0x000FFFFFFFFFFFFFull) | (1ull << 52);
  if (m & ((1ull << sh) - 1)) return false;
  int32_t x = (int32_t)(m >> sh);
  *out = b >> 63 ? -x : x;
  return true;
}
// append v (a JS value) to a, which has room (a->len < a->cap): what tsn2_arr_append does, when the elements kind stays;
// false (nothing done): a store that changes the kind, or (heapv false: builds whose barrier does more) a heap value
static inline TSN2_GR bool tsn2_arr_append_gr(TsnArr2 *a, TsnV v, bool heapv) {
  uint32_t n = a->len, k = a->hc->ekind;
  bool num = v < (TSN2_SPECIAL << 48);
  if (k <= TSN2_AK_VP) {
    if (!num) {
      bool hv = v >= (0xFFFAull << 48);
      if (hv && !heapv) return false;
      if (!(TSN2_HDR(a)->aux & TSN2_ARR_NN)) TSN2_HDR(a)->aux |= TSN2_ARR_NN;
      if (hv) { uintptr_t d = (uintptr_t)&a->el[n] - (uintptr_t)tsn2_gc.lo; if (d < TSN2_HEAP_RESERVE) tsn2_gc.cards[d >> TSN2_CARD_SHIFT] = 1; }   // tsn2_wb
    }
    a->el[n] = v;
  } else {
    if (!num) return false;
    if (k == TSN2_AK_I32) { int32_t x; if (!tsn2_bits_i32(v, &x)) return false; ((int32_t *)(void *)a->el)[n] = x; }
    else a->el[n] = v;   // doubles (a number's bits are its element)
  }
  a->len = n + 1;
  return true;
}
// is element i (i < a->len) a hole?
static inline TSN2_GR bool tsn2_arr_hole_gr(const TsnArr2 *a, uint32_t i) {
  uint32_t k = a->hc->ekind;
  return k <= TSN2_AK_VP ? a->el[i] == TSN2_HOLE : k == TSN2_AK_DH && a->el[i] == TSN2_HOLE_F64;
}
// every element of a is a number (and, with elements kinds, the buffer holds tagged values): the fast loops' entry check
TSN2_FN __attribute__((noinline, cold)) bool tsn2_arr_allnum_slow(TsnArr2 *a) {
  TsnGcHdr2 *h = TSN2_HDR(a);
  uint32_t c = h->aux >> 1;
  if (c < 0x7fff && c < a->len / 8) { h->aux += 2; return false; }
  h->aux = TSN2_ARR_NN;
  for (uint32_t i = 0; i < a->len; i++) if (!tsn2_isnum(tsn2_arr_get(a, i))) return false;
  h->aux = 0;
  return true;
}
static inline bool tsn2_arr_tagged(const TsnArr2 *a) {
#ifdef TSN2_EK
  return a->hc->ekind <= TSN2_AK_VP;
#else
  (void)a; return true;
#endif
}
static inline bool tsn2_arr_allnum(TsnArr2 *a) { return __builtin_expect(!(TSN2_HDR(a)->aux & TSN2_ARR_NN), 1) || tsn2_arr_allnum_slow(a); }
// the element buffer of an array of tagged values (tsn2_arr_tagged): emit_c_fast.rs's fast loops keep it in a local while
// nothing that can grow the array runs
static inline TsnV *tsn2_arr_buf(const TsnArr2 *a) { return a->el; }
static inline TsnV *tsn2_arr_els_v(TsnArr2 *a) {
#ifdef TSN2_EK
  tsn2_arr_to(a, TSN2_AK_VH);
#endif
  return a->el;
}
static inline void tsn2_arr_copy_out(const TsnArr2 *a, uint32_t from, uint32_t n, TsnV *dst) {
#ifdef TSN2_EK
  if (a->hc->ekind != TSN2_AK_VH && a->hc->ekind != TSN2_AK_VP) { for (uint32_t i = 0; i < n; i++) dst[i] = tsn2_arr_get(a, from + i); return; }
#endif
  if (n) memcpy(dst, a->el + from, sizeof(TsnV) * n);
}

// make room for n elements in the array ao (its length does not change). May collect.
TSN2_FN void tsn2_arr_reserve(TsnV ao, uint32_t n) {
  TsnArr2 *a = (TsnArr2 *)tsn2_o(ao);
  if (n <= a->cap) return;
  uint32_t c = a->cap ? a->cap : 4; while (c < n) c *= 2;
  // a large buffer grows in place when the memory after it is free (no copy; the new words read as zero)
  if (a->cap && tsn2_gc_try_extend(a->el, c)) { a->cap = c; return; }
#ifdef TSN2_EK
  uint8_t bk = a->hc->ekind <= TSN2_AK_VP ? TSN2_GK_VALS : TSN2_GK_RAW;
#else
  uint8_t bk = TSN2_GK_VALS;
#endif
  TsnV *el = (TsnV *)tsn2_alloc_noinit(bk, sizeof(TsnV) * c);   // copied into, the tail zeroed: each word written once
  a = (TsnArr2 *)tsn2_o(ao);
  if (a->len) memcpy(el, a->el, sizeof(TsnV) * a->len);
  memset(el + a->len, 0, sizeof(TsnV) * (c - a->len));
  a->el = el; tsn2_wb(&a->el); a->cap = c;
}
// append v (any value or TSN2_HOLE) to a, which has room (a->len < a->cap). Never collects.
static inline void tsn2_arr_append(TsnArr2 *a, TsnV v) { a->len++; tsn2_arr_put(a, a->len - 1, v); }
// set the length of the array ao (new elements are holes). May collect.
TSN2_FN void tsn2_arr_setlen(TsnV ao, uint32_t n) {
  TsnArr2 *a = (TsnArr2 *)tsn2_o(ao);
  // (a[3405691582] = v on a short array: V8 keeps such an array as a dictionary; here every element is a word, which ended in "out of memory", cytoscape's propCache[hash])
  if (__builtin_expect(n > a->len && n - a->len > (1u << 27), 0)) tsn2_unsupported("an array element past a hole of more than 134 million elements (a sparse array, which V8 keeps as a dictionary)");
  if (n > a->len) tsn2_arr_mark_nn(a);   // holes
#ifdef TSN2_EK
  if (n > a->len) tsn2_arr_to(a, TSN2_AK_DH);   // holes
#endif
  if (n > a->cap) {tsn2_arr_reserve(ao, n); a = (TsnArr2 *)tsn2_o(ao); }
#ifdef TSN2_EK
  if (a->hc->ekind == TSN2_AK_DH) { for (uint32_t i = a->len; i < n; i++) a->el[i] = TSN2_HOLE_F64; a->len = n; return; }
#endif
  for (uint32_t i = a->len; i < n; i++) a->el[i] = TSN2_HOLE;  // new elements do not exist until set (holes)
  a->len = n;
}
// a new empty array of elements kind ek (ignored without TSN2_EK) with room for exactly c >= 1 elements, all zero words: the
// array and its element block bumped together when the hole has room for both (tsn2_alloc2_noinit: two ordinary blocks,
// one bump; both young, so no barrier), else one by one. Growing past c moves the elements to a new block as always
// (tsn2_arr_reserve). May collect.
TSN2_FN __attribute__((noinline)) TsnV tsn2_arr_alloc_slow(TsnHC2 *h, uint8_t bk, uint32_t c) {
  TsnArr2 *a = (TsnArr2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof(TsnArr2));
  a->hc = h;
  TsnV r = tsn2_ov((TsnObj2 *)a);
  TsnV *el = (TsnV *)tsn2_alloc(bk, sizeof(TsnV) * c);
  a = (TsnArr2 *)tsn2_o(r);
  a->el = el; tsn2_wb(&a->el); a->cap = c;   // (the collection at the buffer's allocation may have made a old)
  return r;
}
static inline TsnV tsn2_arr_alloc(uint32_t ek, uint32_t c) {
#ifdef TSN2_EK
  uint8_t bk = ek <= TSN2_AK_VP ? TSN2_GK_VALS : TSN2_GK_RAW;
  TsnHC2 *h = tsn2_hc_arrroot_k(ek);
#else
  (void)ek;
  uint8_t bk = TSN2_GK_VALS;
  TsnHC2 *h = tsn2_hc_arrroot();
#endif
  TsnArr2 *a = (TsnArr2 *)tsn2_alloc2_noinit(TSN2_GK_OBJ, sizeof(TsnArr2) / 8, bk, c);
  if (__builtin_expect(a == NULL, 0)) return tsn2_arr_alloc_slow(h, bk, c);
  TsnV *el = (TsnV *)(void *)((char *)a + sizeof(TsnArr2) + 8);
  a->hc = h; a->s0 = 0; a->len = 0; a->cap = c; a->el = el;
  if (c == 4) { el[0] = 0; el[1] = 0; el[2] = 0; el[3] = 0; }   // (the usual size: four stores, no libc call)
  else memset(el, 0, sizeof(TsnV) * c);
  return tsn2_ov((TsnObj2 *)a);
}
// a new empty array pre-sized for 4 elements (single pair-bump via tsn2_arr_alloc): used for local `[]` that the
// same function pushes to, avoiding the first push's slow-path trampoline + reserve (smol-toml parseKey; REPORT-v2v1 2.9).
TSN2_FN TsnV tsn2_new_arr4(void) { return tsn2_arr_alloc(TSN2_AK_I32, 4); }
// the capacity of a new array of n >= 1 elements: n (exact; a match result of 20 captures is not given 32 slots), at least 4
static inline uint32_t tsn2_arr_cap0(uint32_t n) { return n < 4 ? 4 : n; }
// a new array with the values v[0..n) (a rooted array; TSN2_HOLE: a hole). May collect. Two plain allocations, not
// tsn2_arr_alloc: this body is inlined at the literals of a constant length (everything folds; noble-hashes builds [a, b,
// c, d] in its hash rounds), and with the pair bump it was not, 6 % slower.
TSN2_FN TsnV tsn2_new_arr(uint32_t n, const TsnV *v) {
  TsnArr2 *a = (TsnArr2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof(TsnArr2));
#ifdef TSN2_EK
  // the kind that holds every value (TSN2_EK_EAGER: I32, then every value through tsn2_arr_put)
  uint32_t k = TSN2_AK_I32;
#ifndef TSN2_EK_EAGER
  bool holes = false, nonnum = false, dbl = false;
  for (uint32_t i = 0; i < n; i++) {
    if (v[i] == TSN2_HOLE) holes = true;
    else if (!tsn2_isnum(v[i])) nonnum = true;
    else if (!tsn2_is_i32(tsn2_d(v[i]))) dbl = true;
  }
  k = nonnum ? (holes ? TSN2_AK_VH : TSN2_AK_VP) : holes ? TSN2_AK_DH : dbl ? TSN2_AK_DP : TSN2_AK_I32;
#endif
  a->hc = tsn2_hc_arrroot_k(k);
#else
  a->hc = tsn2_hc_arrroot();
#endif
  TsnV r = tsn2_ov((TsnObj2 *)a);
  if (n) {
#ifdef TSN2_EK
    // allocate without making the elements holes, then store every value
    uint32_t c = tsn2_arr_cap0(n);
    TsnV *el = (TsnV *)tsn2_alloc(k <= TSN2_AK_VP ? TSN2_GK_VALS : TSN2_GK_RAW, sizeof(TsnV) * c);
    a = (TsnArr2 *)tsn2_o(r);
    a->el = el; tsn2_wb(&a->el); a->cap = c; a->len = n;   // (the collection at the buffer's allocation may have made a old)
    if (k <= TSN2_AK_VP || k == TSN2_AK_DP) memcpy(el, v, sizeof(TsnV) * n);
    else if (k == TSN2_AK_DH) for (uint32_t i = 0; i < n; i++) el[i] = v[i] == TSN2_HOLE ? TSN2_HOLE_F64 : v[i];
    else {
#ifdef TSN2_EK_EAGER
      for (uint32_t i = 0; i < n; i++) tsn2_arr_i32(a)[i] = 0;
      for (uint32_t i = 0; i < n; i++) tsn2_arr_put(a, i, v[i]);
#else
      for (uint32_t i = 0; i < n; i++) tsn2_arr_i32(a)[i] = (int32_t)tsn2_d(v[i]);
#endif
    }
#else
    uint32_t c = tsn2_arr_cap0(n);
    TsnV *el;
    if (c == 4) {   // (the size a constant: a few stores)
      el = (TsnV *)tsn2_alloc(TSN2_GK_VALS, sizeof(TsnV) * 4);
      for (uint32_t i = 0; i < n; i++) el[i] = v[i];
    } else {
      el = (TsnV *)tsn2_alloc_noinit(TSN2_GK_VALS, sizeof(TsnV) * c);
      memcpy(el, v, sizeof(TsnV) * n);
      memset(el + n, 0, sizeof(TsnV) * (c - n));
    }
      a->el = el;
#if defined(TSN2_VERIFY) || defined(TSN2_ESC)
      tsn2_wb(&a->el);
#else
      if (__builtin_expect(TSN2_HDR(a)->mark != 0, 0)) tsn2_wb(&a->el);   // (only when the buffer's allocation collected and aged a)
#endif
      a->cap = c; a->len = n;
#endif
    uint32_t nn = 0; while (nn < n && tsn2_isnum(v[nn])) nn++;
    TSN2_HDR(tsn2_o(r))->aux = nn < n ? TSN2_ARR_NN : 0;
  }
  return r;
}
TSN2_FN TsnV tsn2_new_arr0(void) {
  TsnArr2 *a = (TsnArr2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof(TsnArr2));
#ifdef TSN2_EK
  a->hc = tsn2_hc_arrroot_k(TSN2_AK_I32);
#else
  a->hc = __builtin_expect(tsn2_arr_root != NULL, 1) ? tsn2_arr_root : tsn2_hc_arrroot();
#endif
  return tsn2_ov((TsnObj2 *)a);
}
TSN2_FN TsnV tsn2_new_arr1(TsnV x) {
#ifdef TSN2_EK
  return tsn2_new_arr(1, &x);
#else
  TsnHC2 *h = __builtin_expect(tsn2_arr_root != NULL, 1) ? tsn2_arr_root : tsn2_hc_arrroot();
  TsnArr2 *a = (TsnArr2 *)tsn2_alloc2_noinit(TSN2_GK_OBJ, sizeof(TsnArr2) / 8, TSN2_GK_VALS, 4);
  if (__builtin_expect(a == NULL, 0)) return tsn2_new_arr(1, &x);
  TsnV *el = (TsnV *)(void *)((char *)a + sizeof(TsnArr2) + 8);
  a->hc = h; a->s0 = 0; a->len = 1; a->cap = 4; a->el = el;
  el[0] = x; el[1] = 0; el[2] = 0; el[3] = 0;
  if (!tsn2_isnum(x)) TSN2_HDR(a)->aux = TSN2_ARR_NN;
#ifdef TSN2_VERIFY
  tsn2_stk_wbchk(&el[0]);
#endif
  return tsn2_ov((TsnObj2 *)a);
#endif
}
TSN2_FN TsnV tsn2_new_arr2(TsnV x, TsnV y) {
#ifdef TSN2_EK
  TsnV v[2] = { x, y };
  return tsn2_new_arr(2, v);
#else
  TsnHC2 *h = __builtin_expect(tsn2_arr_root != NULL, 1) ? tsn2_arr_root : tsn2_hc_arrroot();
  TsnArr2 *a = (TsnArr2 *)tsn2_alloc2_noinit(TSN2_GK_OBJ, sizeof(TsnArr2) / 8, TSN2_GK_VALS, 4);
  if (__builtin_expect(a == NULL, 0)) { TsnV v[2] = { x, y }; return tsn2_new_arr(2, v); }
  TsnV *el = (TsnV *)(void *)((char *)a + sizeof(TsnArr2) + 8);
  a->hc = h; a->s0 = 0; a->len = 2; a->cap = 4; a->el = el;
  el[0] = x; el[1] = y; el[2] = 0; el[3] = 0;
  if (!tsn2_isnum(x) || !tsn2_isnum(y)) TSN2_HDR(a)->aux = TSN2_ARR_NN;
#ifdef TSN2_VERIFY
  tsn2_stk_wbchk(&el[0]); tsn2_stk_wbchk(&el[1]);
#endif
  return tsn2_ov((TsnObj2 *)a);
#endif
}
// a new array of length n, every element a hole (ArrayCreate(n): new Array(n), map / Array.from's target). May collect.
TSN2_FN TsnV tsn2_new_arr_holes(uint32_t n) {
  if (!n) return tsn2_new_arr(0, NULL);
#ifdef TSN2_EK
  TsnV r = tsn2_arr_alloc(TSN2_AK_DH, tsn2_arr_cap0(n));
  TsnArr2 *a = (TsnArr2 *)tsn2_o(r);
  for (uint32_t i = 0; i < n; i++) a->el[i] = TSN2_HOLE_F64;
#else
  TsnV r = tsn2_arr_alloc(0, tsn2_arr_cap0(n));
  TsnArr2 *a = (TsnArr2 *)tsn2_o(r);
  for (uint32_t i = 0; i < n; i++) a->el[i] = TSN2_HOLE;
#endif
  a->len = n;
  TSN2_HDR(a)->aux = TSN2_ARR_NN;
  return r;
}
#ifdef TSN2_EK
// Specialized code (tsn2_opt.h) on arrays proven to have a double kind (DP / DH): element i < a->len as a value (TSN2_HOLE for
// a hole); store / append a double; a new DP array of n doubles (a literal).
static inline TsnV tsn2_arr_f64_get(const TsnArr2 *a, uint32_t i) { TsnV v = a->el[i]; return v == TSN2_HOLE_F64 ? TSN2_HOLE : v; }
static inline bool tsn2_arr_f64_num(const TsnArr2 *a, uint32_t i, double *d) { TsnV v = a->el[i]; if (v == TSN2_HOLE_F64) return false; memcpy(d, &v, 8); return true; }
static inline void tsn2_arr_f64_put(TsnArr2 *a, uint32_t i, double d) { a->el[i] = tsn2_numr(d); }
static inline void tsn2_arr_f64_append(TsnArr2 *a, double d) { a->el[a->len++] = tsn2_numr(d); }
TSN2_FN TsnV tsn2_new_arr_f64(uint32_t n, const double *d) {
  if (!n) { TsnArr2 *a = (TsnArr2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof(TsnArr2)); a->hc = tsn2_hc_arrroot_k(TSN2_AK_DP); return tsn2_ov((TsnObj2 *)a); }
  TsnV r = tsn2_arr_alloc(TSN2_AK_DP, tsn2_arr_cap0(n));
  TsnArr2 *a = (TsnArr2 *)tsn2_o(r);
  for (uint32_t i = 0; i < n; i++) a->el[i] = tsn2_numr(d[i]);
  a->len = n;
  return r;
}
#endif
// a new array with the elements [from, from + n) of the array s (holes stay holes; s may be a temporary array: the heap does
// not move and the stack is scanned). May collect.
#ifndef TSN2_EK
// (without element kinds every element is a tagged word) the elements [from, from + n) of s become a's elements [at, at + n)
// (a's room reserved, n > 0, at == a->len): one copy, the non-number mark and the cards of the run once, not per element —
// mitt's emit copies its handler list, `list.slice()`, on every event (tsn2_arr_slice_new, tsn2_append_spread).
// One file: inlined into both (the table's programs: .text smaller, superstruct / path-to-regexp 2-4% slower with a call);
// the runtime unit of a multi-unit program: one copy (pi .text equal; inlined twice it was +192 B, notes/v2v1/pi-sym*.log).
#ifdef TSN2_MULTI
#define TSN2_PUTRUN_INL __attribute__((noinline))
#else
#define TSN2_PUTRUN_INL __attribute__((always_inline)) inline
#endif
TSN2_FN TSN2_PUTRUN_INL void tsn2_arr_put_run(TsnArr2 *a, uint32_t at, const TsnArr2 *s, uint32_t from, uint32_t n) {
  memcpy(a->el + at, s->el + from, sizeof(TsnV) * n);
  a->len = at + n;
  if (TSN2_HDR(s)->aux & TSN2_ARR_NN) { tsn2_arr_mark_nn(a); tsn2_wb_range(a->el + at, n); }
}
#endif
TSN2_FN TsnV tsn2_arr_slice_new(const TsnArr2 *s, uint32_t from, uint32_t n) {
  TsnV r = n ? tsn2_arr_alloc(TSN2_AK_I32, n) : tsn2_new_arr(0, NULL);
  TsnArr2 *a = (TsnArr2 *)tsn2_o(r);
#ifndef TSN2_EK
  if (n) tsn2_arr_put_run(a, 0, s, from, n);
#else
  for (uint32_t i = 0; i < n; i++) tsn2_arr_append(a, tsn2_arr_get(s, from + i));
#endif
  return r;
}
// an array literal [v0, .. vn-1] in buffer k: the array (4 words) and an inline element block of c words, each after its GC
// header (the element block's kind follows the elements kind, as on the heap). Growing past c moves the elements to the
// heap (tsn2_arr_reserve: a new block, the array stays here). Mirrors tsn2_new_arr above (src/mir_escape.rs, rt/tsn2_stk.h).
TSN2_FN TsnV tsn2_new_arr_stk(uint64_t *k, uint32_t c, uint32_t n, const TsnV *v) {
  k[1] = 4u | ((uint64_t)TSN2_GK_OBJ << 32);
  TsnArr2 *a = (TsnArr2 *)(void *)(k + 2);
  TsnV *el = (TsnV *)(void *)(k + 7);
  a->s0 = 0; a->len = n; a->cap = c; a->el = el;
#ifdef TSN2_EK
  uint32_t ek = TSN2_AK_I32;
#ifndef TSN2_EK_EAGER
  bool holes = false, nonnum = false, dbl = false;
  for (uint32_t i = 0; i < n; i++) {
    if (v[i] == TSN2_HOLE) holes = true;
    else if (!tsn2_isnum(v[i])) nonnum = true;
    else if (!tsn2_is_i32(tsn2_d(v[i]))) dbl = true;
  }
  ek = nonnum ? (holes ? TSN2_AK_VH : TSN2_AK_VP) : holes ? TSN2_AK_DH : dbl ? TSN2_AK_DP : TSN2_AK_I32;
#endif
  a->hc = tsn2_hc_arrroot_k(ek);
  k[6] = c | ((uint64_t)(ek <= TSN2_AK_VP ? TSN2_GK_VALS : TSN2_GK_RAW) << 32);
  memset(el, 0, sizeof(TsnV) * c);
  if (ek <= TSN2_AK_VP || ek == TSN2_AK_DP) { if (n) memcpy(el, v, sizeof(TsnV) * n); }
  else if (ek == TSN2_AK_DH) for (uint32_t i = 0; i < n; i++) el[i] = v[i] == TSN2_HOLE ? TSN2_HOLE_F64 : v[i];
  else {
#ifdef TSN2_EK_EAGER
    for (uint32_t i = 0; i < n; i++) tsn2_arr_put(a, i, v[i]);
#else
    for (uint32_t i = 0; i < n; i++) tsn2_arr_i32(a)[i] = (int32_t)tsn2_d(v[i]);
#endif
  }
#else
  a->hc = tsn2_hc_arrroot();
  k[6] = c | ((uint64_t)TSN2_GK_VALS << 32);
  if (n) memcpy(el, v, sizeof(TsnV) * n);
  memset(el + n, 0, sizeof(TsnV) * (c - n));
#endif
  uint32_t nn = 0; while (nn < n && tsn2_isnum(v[nn])) nn++;
  if (nn < n) TSN2_HDR(a)->aux = TSN2_ARR_NN;
  return tsn2_ov((TsnObj2 *)a);
}
#endif
