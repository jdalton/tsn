// tsn2_big.h — BigInt (docs/design-v2-ir.md §1.1: NaN-box tag 0xFFFA, a pointer to an immutable leaf TsnBig2).
// Sign-magnitude, 32-bit limbs, least significant first, normalized (no leading zero limbs; 0n has n = 0, neg = 0).
// The generic operators of tsn2.h call in here when an operand is a BigInt; mixing a BigInt with a Number throws.
//
// GC (rules in tsn2_gc.h): a BigInt value is a leaf heap block (TSN2_GK_RAW, no pointers inside) or, for literals, a
// malloc'd block outside the heap (like interned strings: never collected, ignored by the tracer). Every computation works
// on malloc'd scratch numbers (tsn2_big_alloc) and reads its operands before the one heap allocation at its end
// (tsn2_big_fin), so no operand pointer is used after a collection could have moved it. Comparisons, equality, ToNumber
// and formatting into a malloc'd buffer never allocate on the heap.

// Scratch memory: malloc'd blocks, and a small cache of freed ones by usable size in 16-byte classes (noble-curves spent
// 12 % of its time in malloc / free: three or four scratch numbers per operator). Any malloc'd block may be released into
// it; a block in class c has at least 16 c usable bytes, so it serves every request of up to 16 c bytes.
#ifdef __APPLE__
#include <malloc/malloc.h>
#else
#include <malloc.h>
#endif
#ifdef TSN2_BIG_STATS
// op x width class of a x width class of b (0: not a BigInt, 1: 0n, 2: <= 32 bits, 3: <= 64, 4: <= 128, 5: <= 256, 6: <= 512, 7: more)
TSN2_VAR uint64_t tsn2_bigstat_n[128][8][8], tsn2_bigstat_allocs, tsn2_bigstat_bytes, tsn2_bigstat_on;
static inline int tsn2_bigstat_w(TsnV v) {
  if (!tsn2_isbig(v)) return 0;
  uint32_t n = tsn2_b(v)->n; if (!n) return 1;
  uint32_t bits = 32 * n - (uint32_t)__builtin_clz(tsn2_b(v)->l[n - 1]);
  return bits <= 32 ? 2 : bits <= 64 ? 3 : bits <= 128 ? 4 : bits <= 256 ? 5 : bits <= 512 ? 6 : 7;
}
TSN2_FN void tsn2_bigstat_dump(void) {
  static const char *W[8] = { "num", "0", "32", "64", "128", "256", "512", "big" };
  static const char *L[4] = { "+-*/%e", "<>&|^~ni", "LEQ", "BNU" };
  for (int l = 0; l < 4; l++) {
    fprintf(stderr, "gc: big %s:", l == 0 ? "arith" : l == 1 ? "bits" : l == 2 ? "cmp" : "conv");
    for (const char *o = L[l]; *o; o++) {
      uint64_t t = 0; for (int i = 0; i < 8; i++) for (int j = 0; j < 8; j++) t += tsn2_bigstat_n[(int)*o][i][j];
      if (!t) continue;
      fprintf(stderr, " [%c %llu:", *o, (unsigned long long)t);
      for (int i = 0; i < 8; i++) for (int j = 0; j < 8; j++) if (tsn2_bigstat_n[(int)*o][i][j]) fprintf(stderr, " %sx%s=%llu", W[i], W[j], (unsigned long long)tsn2_bigstat_n[(int)*o][i][j]);
      fputs("]", stderr);
    }
    if (l == 3) { fputs(" ticks", stderr); for (int o = 0; o < 128; o++) if (tsn2_bigstat_tsc[o]) fprintf(stderr, " %c=%lluM", o, (unsigned long long)(tsn2_bigstat_tsc[o] >> 20)); }
    if (l == 3) fprintf(stderr, " results allocated %llu, %llu bytes", (unsigned long long)tsn2_bigstat_allocs, (unsigned long long)tsn2_bigstat_bytes);
    fputs("\n", stderr);
  }
}
TSN2_FN void tsn2_bigstat(int op, TsnV a, TsnV b) {
  int i = tsn2_bigstat_w(a), j = tsn2_bigstat_w(b);
  if (!i && !j && op != 'B') return;
  if (!tsn2_bigstat_on) { tsn2_bigstat_on = 1; atexit(tsn2_bigstat_dump); }
  tsn2_bigstat_n[op & 127][i][j]++;
}
#define TSN2_BIGSTAT_ALLOC(bytes) (tsn2_bigstat_allocs++, tsn2_bigstat_bytes += (bytes))
#else
#define TSN2_BIGSTAT_ALLOC(bytes) ((void)0)
#endif
#define TSN2_BIGC 33
TSN2_VAR void *tsn2_bigc[TSN2_BIGC];
TSN2_VAR uint8_t tsn2_bigc_n[TSN2_BIGC];
static inline void *tsn2_big_raw(size_t bytes) {   // not initialised
  size_t c = (bytes + 15) >> 4;
  if (c < TSN2_BIGC && tsn2_bigc[c]) { void *p = tsn2_bigc[c]; tsn2_bigc[c] = *(void **)p; tsn2_bigc_n[c]--; return p; }
  void *p = malloc(c < TSN2_BIGC ? c << 4 : bytes);
  if (!p) { fputs("tsn: out of memory\n", stderr); exit(134); }
  return p;
}
TSN2_FN void tsn2_big_release(void *p) {
  if (!p) return;
#ifdef __APPLE__
  size_t c = malloc_size(p) >> 4;
#else
  size_t c = malloc_usable_size(p) >> 4;
#endif
  if (c < TSN2_BIGC && tsn2_bigc_n[c] < 32) { *(void **)p = tsn2_bigc[c]; tsn2_bigc[c] = p; tsn2_bigc_n[c]++; return; }
  free(p);
}
// a scratch number of n zero limbs (freed by tsn2_big_fin / tsn2_big_free)
TSN2_FN TsnBig2 *tsn2_big_alloc(uint32_t n) {
  TsnBig2 *b = (TsnBig2 *)tsn2_big_raw(sizeof(TsnBig2) + sizeof(uint32_t) * (n ? n : 1));
  b->n = n; b->neg = 0;
  if (n) memset(b->l, 0, sizeof(uint32_t) * n);
  return b;
}
TSN2_FN void tsn2_big_free(TsnBig2 *b) { tsn2_big_release(b); }
static inline __attribute__((always_inline)) TsnBig2 *tsn2_big_norm(TsnBig2 *b) {
  while (b->n && !b->l[b->n - 1]) b->n--;
  if (!b->n) b->neg = 0;
  return b;
}
// the value of a scratch number: normalized, copied into a heap block (may collect), scratch freed
TSN2_FN TsnV tsn2_big_fin(TsnBig2 *b) {
  tsn2_big_norm(b);
  size_t bytes = sizeof(TsnBig2) + sizeof(uint32_t) * b->n;
  TsnBig2 *h = (TsnBig2 *)tsn2_alloc(TSN2_GK_RAW, bytes);
  TSN2_BIGSTAT_ALLOC(bytes);
  memcpy(h, b, bytes);
  tsn2_big_release(b);
  return tsn2_bv(h);
}
// a scratch copy of a number (operand pointers stay valid: no heap allocation here)
TSN2_FN TsnBig2 *tsn2_big_dup(const TsnBig2 *a) {
  TsnBig2 *r = tsn2_big_alloc(a->n); memcpy(r->l, a->l, sizeof(uint32_t) * a->n); r->neg = a->neg; return r;
}
// a RangeError through the pending-exception flag (tsn2_exc.h); the caller returns at once
TSN2_FN void tsn2_throw_range(const char *msg) { tsn2_raise(2 /* TSN2_E_RANGE */, msg); }
TSN2_FN void tsn2_big_mix(void) { tsn2_throw_type_r("%s", "Cannot mix BigInt and other types, use explicit conversions"); }

// ---- magnitudes ----
TSN2_FN int tsn2_mag_cmp(const uint32_t *a, uint32_t an, const uint32_t *b, uint32_t bn) {
  if (an != bn) return an < bn ? -1 : 1;
  for (uint32_t i = an; i-- > 0;) if (a[i] != b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}
// ---- 64-bit kernels: the 32-bit limbs read as 64-bit words (little endian), schoolbook / Knuth D on words ----
#define TSN2_BIGSW 72  // words of an operand of the stack paths on values (4608 bits; larger ones take the 32-bit loops)
#define TSN2_BIGW 72   // words of the stack buffers (operands up to 4608 bits; larger ones take the 32-bit loops)
static inline void tsn2_w_load(uint64_t *w, const uint32_t *a, uint32_t an) {   // ceil(an / 2) words (a loop: short copies)
  uint32_t k = an >> 1;
  for (uint32_t i = 0; i < k; i++) w[i] = (uint64_t)a[2 * i] | (uint64_t)a[2 * i + 1] << 32;
  if (an & 1) w[k] = a[an - 1];
}
static inline void tsn2_w_store(uint32_t *r, const uint64_t *w, uint32_t rn) {   // the low rn limbs of words
  uint32_t k = rn >> 1;
  for (uint32_t i = 0; i < k; i++) { r[2 * i] = (uint32_t)w[i]; r[2 * i + 1] = (uint32_t)(w[i] >> 32); }
  if (rn & 1) r[rn - 1] = (uint32_t)w[k];
}
static inline uint64_t tsn2_w_div(uint64_t hi, uint64_t lo, uint64_t d, uint64_t *r) {   // (hi:lo) / d, hi < d
  uint64_t q, rr;
#if defined(__x86_64__)
  __asm__("divq %4" : "=a"(q), "=d"(rr) : "a"(lo), "d"(hi), "rm"(d));
#else
  unsigned __int128 n = ((unsigned __int128)hi << 64) | lo; q = (uint64_t)(n / d); rr = (uint64_t)(n % d);
#endif
  *r = rr; return q;
}
// r[0 .. an + bn) = a * b (r zeroed by the caller); false when the operands are too large for the word buffers
TSN2_FN __attribute__((noinline)) bool tsn2_w_mul(const uint32_t *a, uint32_t an, const uint32_t *b, uint32_t bn, uint32_t *r) {
  uint32_t A = (an + 1) >> 1, B = (bn + 1) >> 1;
  if (A + B > 2 * TSN2_BIGW) return false;
  uint64_t x[TSN2_BIGW * 2], y[TSN2_BIGW * 2], z[TSN2_BIGW * 2];
  if (A > TSN2_BIGW * 2 || B > TSN2_BIGW * 2) return false;
  tsn2_w_load(x, a, an); tsn2_w_load(y, b, bn);
  for (uint32_t i = 0; i < A; i++) {
    unsigned __int128 c = 0; uint64_t xi = x[i];
    if (i == 0) { for (uint32_t j = 0; j < B; j++) { c += (unsigned __int128)xi * y[j]; z[j] = (uint64_t)c; c >>= 64; } }
    else for (uint32_t j = 0; j < B; j++) { c += (unsigned __int128)xi * y[j] + z[i + j]; z[i + j] = (uint64_t)c; c >>= 64; }
    z[i + B] = (uint64_t)c;
  }
  tsn2_w_store(r, z, an + bn);   // the product fits in an + bn limbs: the rest of z is zero
  return true;
}
// a + b / a - b (|a| >= |b|) of magnitudes into r (an + 1 limbs / an limbs)
static inline void tsn2_mag_add_to(const uint32_t *a, uint32_t an, const uint32_t *b, uint32_t bn, uint32_t *r) {
  uint64_t c = 0; uint32_t i = 0;
  for (; i < bn; i++) { c += (uint64_t)a[i] + b[i]; r[i] = (uint32_t)c; c >>= 32; }
  for (; i < an; i++) { c += a[i]; r[i] = (uint32_t)c; c >>= 32; }
  r[an] = (uint32_t)c;
}
static inline void tsn2_mag_sub_to(const uint32_t *a, uint32_t an, const uint32_t *b, uint32_t bn, uint32_t *r) {
  uint64_t br = 0; uint32_t i = 0;
  for (; i < bn; i++) { uint64_t d = (uint64_t)a[i] - b[i] - br; r[i] = (uint32_t)d; br = (d >> 63) & 1; }
  for (; i < an; i++) { uint64_t d = (uint64_t)a[i] - br; r[i] = (uint32_t)d; br = (d >> 63) & 1; }
}
TSN2_FN TsnBig2 *tsn2_mag_add(const uint32_t *a, uint32_t an, const uint32_t *b, uint32_t bn) {
  if (an < bn) { const uint32_t *t = a; a = b; b = t; uint32_t tn = an; an = bn; bn = tn; }
  TsnBig2 *r = (TsnBig2 *)tsn2_big_raw(sizeof(TsnBig2) + sizeof(uint32_t) * (an + 1));
  r->n = an + 1; r->neg = 0;
  tsn2_mag_add_to(a, an, b, bn, r->l);
  return r;
}
// a - b with |a| >= |b|
TSN2_FN TsnBig2 *tsn2_mag_sub(const uint32_t *a, uint32_t an, const uint32_t *b, uint32_t bn) {
  TsnBig2 *r = (TsnBig2 *)tsn2_big_raw(sizeof(TsnBig2) + sizeof(uint32_t) * (an ? an : 1));
  r->n = an; r->neg = 0;
  tsn2_mag_sub_to(a, an, b, bn, r->l);
  return r;
}
TSN2_FN TsnBig2 *tsn2_mag_mul(const uint32_t *a, uint32_t an, const uint32_t *b, uint32_t bn) {
  TsnBig2 *r = tsn2_big_alloc(an + bn);
  if (an > 2 && bn > 2 && tsn2_w_mul(a, an, b, bn, r->l)) return r;
  for (uint32_t i = 0; i < an; i++) {
    uint64_t c = 0;
    for (uint32_t j = 0; j < bn; j++) { c += (uint64_t)a[i] * b[j] + r->l[i + j]; r->l[i + j] = (uint32_t)c; c >>= 32; }
    r->l[i + bn] = (uint32_t)c;
  }
  return r;
}
// a / d for one limb d (in place on a copy): returns the remainder
TSN2_FN uint32_t tsn2_mag_divsmall(uint32_t *a, uint32_t an, uint32_t d) {
  uint64_t r = 0;
  for (uint32_t i = an; i-- > 0;) { r = (r << 32) | a[i]; a[i] = (uint32_t)(r / d); r %= d; }
  return (uint32_t)r;
}
TSN2_FN int tsn2_clz32(uint32_t x) { int n = 0; if (!x) return 32; while (!(x & 0x80000000u)) { x <<= 1; n++; } return n; }
// Knuth D: q = a / b, r = a % b (|a| >= |b|, bn >= 1); either output may be NULL
TSN2_FN void tsn2_mag_divmod(const uint32_t *a, uint32_t an, const uint32_t *b, uint32_t bn, TsnBig2 **q, TsnBig2 **r) {
  if (bn == 1) {
    TsnBig2 *qq = tsn2_big_alloc(an); memcpy(qq->l, a, sizeof(uint32_t) * an);
    uint32_t rem = tsn2_mag_divsmall(qq->l, an, b[0]);
    if (q) *q = qq; else tsn2_big_release(qq);
    if (r) { TsnBig2 *rr = tsn2_big_alloc(1); rr->l[0] = rem; *r = rr; }
    return;
  }
  int s = tsn2_clz32(b[bn - 1]);
  uint32_t *u = (uint32_t *)tsn2_big_raw(sizeof(uint32_t) * (an + 1)), *v = (uint32_t *)tsn2_big_raw(sizeof(uint32_t) * bn);
  for (uint32_t i = bn; i-- > 0;) v[i] = (b[i] << s) | (s && i ? b[i - 1] >> (32 - s) : 0);
  u[an] = s ? a[an - 1] >> (32 - s) : 0;
  for (uint32_t i = an; i-- > 0;) u[i] = (a[i] << s) | (s && i ? a[i - 1] >> (32 - s) : 0);
  TsnBig2 *qq = tsn2_big_alloc(an - bn + 1);
  for (uint32_t j = an - bn + 1; j-- > 0;) {
    uint64_t num = ((uint64_t)u[j + bn] << 32) | u[j + bn - 1];
    uint64_t qhat = num / v[bn - 1], rhat = num % v[bn - 1];
    while (qhat >= ((uint64_t)1 << 32) || qhat * v[bn - 2] > ((rhat << 32) | u[j + bn - 2])) {
      qhat--; rhat += v[bn - 1];
      if (rhat >= ((uint64_t)1 << 32)) break;
    }
    int64_t br = 0; uint64_t c = 0;
    for (uint32_t i = 0; i < bn; i++) {
      c += qhat * v[i];
      int64_t t = (int64_t)u[i + j] - (int64_t)(uint32_t)c - br;
      c >>= 32;
      br = t < 0; u[i + j] = (uint32_t)(t + (br ? ((int64_t)1 << 32) : 0));
    }
    int64_t t = (int64_t)u[j + bn] - (int64_t)c - br;
    br = t < 0; u[j + bn] = (uint32_t)(t + (br ? ((int64_t)1 << 32) : 0));
    if (br) {  // qhat was one too large: add v back
      qhat--; uint64_t cc = 0;
      for (uint32_t i = 0; i < bn; i++) { cc += (uint64_t)u[i + j] + v[i]; u[i + j] = (uint32_t)cc; cc >>= 32; }
      u[j + bn] += (uint32_t)cc;
    }
    qq->l[j] = (uint32_t)qhat;
  }
  if (q) *q = qq; else tsn2_big_release(qq);
  if (r) {
    TsnBig2 *rr = tsn2_big_alloc(bn);
    for (uint32_t i = 0; i < bn; i++) rr->l[i] = (u[i] >> s) | (s && i + 1 <= bn ? (uint32_t)((uint64_t)u[i + 1] << (32 - s)) : 0);
    *r = rr;
  }
  tsn2_big_release(u); tsn2_big_release(v);
}

// ---- conversions ----
TSN2_FN TsnBig2 *tsn2_bs_small(int64_t x) {
  TsnBig2 *b = tsn2_big_alloc(2);
  uint64_t m = x < 0 ? (uint64_t)0 - (uint64_t)x : (uint64_t)x;
  b->l[0] = (uint32_t)m; b->l[1] = (uint32_t)(m >> 32); b->neg = x < 0;
  return tsn2_big_norm(b);
}
// an integral double, exactly
TSN2_FN TsnBig2 *tsn2_bs_from_double(double d) {
  bool neg = d < 0; d = fabs(d);
  int e; double m = frexp(d, &e);  // d = m * 2^e, 0.5 <= m < 1
  if (d == 0) return tsn2_bs_small(0);
  uint64_t mant = (uint64_t)ldexp(m, 53); int sh = e - 53;  // d = mant * 2^sh
  uint32_t n = (uint32_t)((sh > 0 ? sh : 0) / 32 + 3);
  TsnBig2 *b = tsn2_big_alloc(n);
  if (sh <= 0) { mant >>= -sh; b->l[0] = (uint32_t)mant; b->l[1] = (uint32_t)(mant >> 32); }
  else {
    uint32_t w = (uint32_t)sh / 32, bit = (uint32_t)sh % 32;
    unsigned __int128 x = (unsigned __int128)mant << bit;
    b->l[w] = (uint32_t)x; b->l[w + 1] = (uint32_t)(x >> 32); if (w + 2 < n) b->l[w + 2] = (uint32_t)(x >> 64);
  }
  b->neg = neg;
  return tsn2_big_norm(b);
}
TSN2_FN double tsn2_big_todouble(TsnBig2 *b) {
  TSN2_BIGSTAT('N', tsn2_bv(b), tsn2_bv(b));
  double r = 0;
  for (uint32_t i = b->n; i-- > 0;) r = r * 4294967296.0 + b->l[i];  // (rounding: not exact past 2^53)
  return b->neg ? -r : r;
}
// digits in radix 2 / 8 / 10 / 16, no sign, no separators; false if a character is not a digit
TSN2_FN bool tsn2_big_parse_digits(const char *p, size_t n, uint32_t radix, TsnBig2 **out) {
  TsnBig2 *b = tsn2_big_alloc((uint32_t)(n / 8 + 2));
  uint32_t used = 0;
  for (size_t i = 0; i < n; i++) {
    int c = (unsigned char)p[i], d = c >= '0' && c <= '9' ? c - '0' : (c | 32) >= 'a' && (c | 32) <= 'f' ? (c | 32) - 'a' + 10 : 99;
    if (d >= (int)radix) { tsn2_big_release(b); return false; }
    uint64_t carry = (uint64_t)d;
    for (uint32_t j = 0; j < used; j++) { carry += (uint64_t)b->l[j] * radix; b->l[j] = (uint32_t)carry; carry >>= 32; }
    if (carry) b->l[used++] = (uint32_t)carry;
  }
  b->n = used;
  *out = tsn2_big_norm(b);
  return true;
}
// a BigInt literal's text (decimal / 0x / 0o / 0b, an optional trailing n)
TSN2_FN TsnV tsn2_big_lit(const char *p, size_t n) {
  if (n && p[n - 1] == 'n') n--;
  uint32_t radix = 10;
  if (n > 2 && p[0] == '0' && ((p[1] | 32) == 'x' || (p[1] | 32) == 'o' || (p[1] | 32) == 'b')) { radix = (p[1] | 32) == 'x' ? 16 : (p[1] | 32) == 'o' ? 8 : 2; p += 2; n -= 2; }
  char *t = (char *)malloc(n + 1); size_t m = 0;
  for (size_t i = 0; i < n; i++) if (p[i] != '_') t[m++] = p[i];
  TsnBig2 *v = NULL;
  if (!tsn2_big_parse_digits(t, m, radix, &v)) v = tsn2_bs_small(0);
  tsn2_big_release(t);
  return tsn2_bv(v);  // outside the heap for good (a constant)
}
// StringToBigInt into a scratch number: false when the string is not a BigInt literal (no n, no fraction, a sign only on
// decimals)
TSN2_FN bool tsn2_str_to_big_b(const char *sb, size_t len, TsnBig2 **out);
TSN2_FN bool tsn2_str_to_big(TsnStr2 *s0, TsnBig2 **out) {
  // v2lib strings: flatten to bytes (white space units become ' ', other non-ASCII units cannot be part of a literal)
  TsnStr2 *s = tsn2_flat(s0); size_t len = s->len;
  char sb[128]; char *t = len < sizeof sb ? sb : (char *)malloc(len + 1);
  for (size_t i = 0; i < len; i++) { uint16_t c = tsn2_cu(s, (uint32_t)i); t[i] = c < 0x80 ? (char)c : tsn2_is_jsws(c) ? ' ' : 'x'; }
  bool r = tsn2_str_to_big_b(t, len, out);
  if (t != sb) tsn2_big_release(t);
  return r;
}
TSN2_FN bool tsn2_str_to_big_b(const char *sb, size_t len, TsnBig2 **out) {
  size_t a = 0, b = len;
  while (a < b && tsn2_jsspace((unsigned char)sb[a])) a++;
  while (b > a && tsn2_jsspace((unsigned char)sb[b - 1])) b--;
  if (a == b) { *out = tsn2_bs_small(0); return true; }
  const char *p = sb + a; size_t n = b - a;
  if (n > 2 && p[0] == '0' && ((p[1] | 32) == 'x' || (p[1] | 32) == 'o' || (p[1] | 32) == 'b'))
    return tsn2_big_parse_digits(p + 2, n - 2, (p[1] | 32) == 'x' ? 16 : (p[1] | 32) == 'o' ? 8 : 2, out);
  bool neg = false;
  if (p[0] == '+' || p[0] == '-') { neg = p[0] == '-'; p++; n--; if (!n) return false; }
  for (size_t i = 0; i < n; i++) if (p[i] < '0' || p[i] > '9') return false;
  if (!tsn2_big_parse_digits(p, n, 10, out)) return false;
  if (neg && (*out)->n) (*out)->neg = 1;
  return true;
}
// decimal digits into a malloc'd buffer (no heap allocation)
TSN2_FN char *tsn2_big_dec(TsnBig2 *b, size_t *len) {
  if (!b->n) { char *z = (char *)malloc(2); z[0] = '0'; z[1] = 0; *len = 1; return z; }
  uint32_t *t = (uint32_t *)malloc(sizeof(uint32_t) * b->n); memcpy(t, b->l, sizeof(uint32_t) * b->n);
  uint32_t tn = b->n;
  size_t cap = (size_t)b->n * 10 + 2, k = cap; char *buf = (char *)malloc(cap);
  while (tn) {
    uint32_t r = tsn2_mag_divsmall(t, tn, 1000000000u);
    while (tn && !t[tn - 1]) tn--;
    for (int i = 0; i < 9; i++) { buf[--k] = (char)('0' + r % 10); r /= 10; if (!tn && !r) break; }
  }
  if (b->neg) buf[--k] = '-';
  tsn2_big_release(t);
  memmove(buf, buf + k, cap - k);
  *len = cap - k;
  return buf;
}
TSN2_FN TsnV tsn2_big_tostr(TsnBig2 *b) {
  size_t n; char *d = tsn2_big_dec(b, &n);
  TsnV s = tsn2_str_lit(d, n);  // b is not read after this allocation
  tsn2_big_release(d);
  return s;
}

// ---- arithmetic on scratch numbers (operands: heap or scratch; results: new scratch; no heap allocation) ----
TSN2_FN TsnBig2 *tsn2_bs_addsub(const TsnBig2 *a, const TsnBig2 *b, bool sub) {
  uint32_t bneg = b->n ? (b->neg ^ (uint32_t)sub) : 0;
  TsnBig2 *r;
  if (a->neg == bneg) { r = tsn2_mag_add(a->l, a->n, b->l, b->n); r->neg = a->neg; }
  else if (tsn2_mag_cmp(a->l, a->n, b->l, b->n) >= 0) { r = tsn2_mag_sub(a->l, a->n, b->l, b->n); r->neg = a->neg; }
  else { r = tsn2_mag_sub(b->l, b->n, a->l, a->n); r->neg = bneg; }
  return tsn2_big_norm(r);
}
TSN2_FN TsnBig2 *tsn2_bs_mul(const TsnBig2 *a, const TsnBig2 *b) {
  TsnBig2 *r = tsn2_mag_mul(a->l, a->n, b->l, b->n); r->neg = a->neg ^ b->neg; return tsn2_big_norm(r);
}
TSN2_FN TsnBig2 *tsn2_bs_divmod(const TsnBig2 *a, const TsnBig2 *b, bool mod) {
  if (!b->n) { tsn2_throw_range("Division by zero"); return tsn2_bs_small(0); }
  if (tsn2_mag_cmp(a->l, a->n, b->l, b->n) < 0) return mod ? tsn2_big_dup(a) : tsn2_bs_small(0);
  TsnBig2 *q = NULL, *r = NULL;
  tsn2_mag_divmod(a->l, a->n, b->l, b->n, mod ? NULL : &q, mod ? &r : NULL);
  if (mod) { r->neg = a->neg; return tsn2_big_norm(r); }
  q->neg = a->neg ^ b->neg; return tsn2_big_norm(q);
}
TSN2_FN TsnBig2 *tsn2_bs_pow(const TsnBig2 *a, const TsnBig2 *e) {
  if (e->neg) { tsn2_throw_range("undefined must be positive"); return tsn2_bs_small(0); }  // V8's (Node 24's) text for a negative exponent
  if (!e->n) return tsn2_bs_small(1);
  if (a->n == 0 || (a->n == 1 && a->l[0] == 1)) return (a->neg && !(e->l[0] & 1)) ? tsn2_bs_small(1) : tsn2_big_dup(a);
  if (e->n > 1) { tsn2_throw_range("Maximum BigInt size exceeded"); return tsn2_bs_small(0); }
  uint32_t k = e->l[0];
  TsnBig2 *r = tsn2_bs_small(1), *base = tsn2_big_dup(a);
  while (k) {
    if (k & 1) { TsnBig2 *t = tsn2_bs_mul(r, base); tsn2_big_release(r); r = t; }
    k >>= 1;
    if (k) { TsnBig2 *t = tsn2_bs_mul(base, base); tsn2_big_release(base); base = t; }
  }
  tsn2_big_release(base);
  return r;
}
TSN2_FN TsnBig2 *tsn2_bs_neg(const TsnBig2 *a) {
  TsnBig2 *r = tsn2_big_dup(a); r->neg = r->n ? !a->neg : 0; return r;
}
// two's complement view in n limbs
TSN2_FN void tsn2_big_tc(const TsnBig2 *a, uint32_t *out, uint32_t n) {
  for (uint32_t i = 0; i < n; i++) out[i] = i < a->n ? a->l[i] : 0;
  if (a->neg) { uint64_t c = 1; for (uint32_t i = 0; i < n; i++) { c += (uint32_t)~out[i]; out[i] = (uint32_t)c; c >>= 32; } }
}
TSN2_FN TsnBig2 *tsn2_bs_from_tc(const uint32_t *t, uint32_t n) {
  TsnBig2 *r = tsn2_big_alloc(n);
  bool neg = n && (t[n - 1] & 0x80000000u);
  if (neg) { uint64_t c = 1; for (uint32_t i = 0; i < n; i++) { c += (uint32_t)~t[i]; r->l[i] = (uint32_t)c; c >>= 32; } }
  else memcpy(r->l, t, sizeof(uint32_t) * n);
  r->neg = neg;
  return tsn2_big_norm(r);
}
TSN2_FN TsnBig2 *tsn2_bs_bit(const TsnBig2 *a, const TsnBig2 *b, char op) {
  uint32_t n = (a->n > b->n ? a->n : b->n) + 1;
  uint32_t *x = (uint32_t *)malloc(sizeof(uint32_t) * n * 2), *y = x + n;
  tsn2_big_tc(a, x, n); tsn2_big_tc(b, y, n);
  for (uint32_t i = 0; i < n; i++) x[i] = op == '&' ? (x[i] & y[i]) : op == '|' ? (x[i] | y[i]) : (x[i] ^ y[i]);
  TsnBig2 *r = tsn2_bs_from_tc(x, n);
  tsn2_big_release(x);
  return r;
}
TSN2_FN TsnBig2 *tsn2_bs_not(const TsnBig2 *a) {  // ~a = -a - 1
  TsnBig2 *na = tsn2_bs_neg(a), *one = tsn2_bs_small(1);
  TsnBig2 *r = tsn2_bs_addsub(na, one, true);
  tsn2_big_release(na); tsn2_big_release(one);
  return r;
}
// a * 2^k (k >= 0) or floor(a / 2^-k)
TSN2_FN TsnBig2 *tsn2_bs_shift(const TsnBig2 *a, int64_t k) {
  if (!a->n) return tsn2_bs_small(0);
  if (k >= 0) {
    if (k > (int64_t)1 << 30) { tsn2_throw_range("Maximum BigInt size exceeded"); return tsn2_bs_small(0); }
    uint32_t w = (uint32_t)(k / 32), s = (uint32_t)(k % 32);
    TsnBig2 *r = tsn2_big_alloc(a->n + w + 1);
    for (uint32_t i = 0; i < a->n; i++) {
      uint64_t x = (uint64_t)a->l[i] << s;
      r->l[i + w] |= (uint32_t)x; r->l[i + w + 1] |= (uint32_t)(x >> 32);
    }
    r->neg = a->neg;
    return tsn2_big_norm(r);
  }
  uint64_t m = (uint64_t)(-k);
  // a negative value rounds toward -infinity: -((|a| - 1) >> m) - 1
  TsnBig2 *g = tsn2_big_dup(a);
  g->neg = 0;
  if (a->neg) { TsnBig2 *one = tsn2_bs_small(1), *t = tsn2_bs_addsub(g, one, true); tsn2_big_release(g); tsn2_big_release(one); g = t; }
  uint64_t w = m / 32; uint32_t s = (uint32_t)(m % 32);
  TsnBig2 *r = tsn2_big_alloc(g->n > w ? (uint32_t)(g->n - w) : 0);
  for (uint32_t i = 0; i < r->n; i++) {
    uint64_t lo = g->l[i + w], hi = i + w + 1 < g->n ? g->l[i + w + 1] : 0;
    r->l[i] = (uint32_t)(((hi << 32) | lo) >> s);
  }
  tsn2_big_release(g);
  tsn2_big_norm(r);
  if (a->neg) { TsnBig2 *one = tsn2_bs_small(1), *t = tsn2_bs_addsub(r, one, false); tsn2_big_release(r); tsn2_big_release(one); t->neg = 1; return t; }
  return r;
}
TSN2_FN TsnBig2 *tsn2_bs_shl(const TsnBig2 *a, const TsnBig2 *b, bool right) {
  if (b->n > 2 || (b->n == 2 && b->l[1] > 0x3FFFFFFF)) {
    bool left = right ? b->neg : !b->neg;
    if (left) { tsn2_throw_range("Maximum BigInt size exceeded"); return tsn2_bs_small(0); }
    return tsn2_bs_small(a->neg ? -1 : 0);
  }
  int64_t k = (int64_t)(b->n ? b->l[0] : 0) | (int64_t)(b->n > 1 ? b->l[1] : 0) << 32;
  if (b->neg) k = -k;
  return tsn2_bs_shift(a, right ? -k : k);
}

// ---- comparisons (no allocation on the heap) ----
TSN2_FN int tsn2_big_cmp(const TsnBig2 *a, const TsnBig2 *b) {
  if (a->neg != b->neg) return a->neg ? -1 : 1;
  int c = tsn2_mag_cmp(a->l, a->n, b->l, b->n);
  return a->neg ? -c : c;
}
// a BigInt against a Number: -1 / 0 / 1, 2 for NaN
TSN2_FN int tsn2_big_cmp_num(const TsnBig2 *a, double d) {
  if (d != d) return 2;
  if (isinf(d)) return d > 0 ? -1 : 1;
  double t = trunc(d);
  TsnBig2 *tb = tsn2_bs_from_double(t);
  int c = tsn2_big_cmp(a, tb);
  tsn2_big_release(tb);
  if (c) return c;
  return d > t ? -1 : d < t ? 1 : 0;
}
TSN2_FN bool tsn2_big_eq(TsnBig2 *a, TsnBig2 *b) { return tsn2_big_cmp(a, b) == 0; }

// ---- the generic operators' BigInt cases (one heap allocation, at the end) ----
// the value of a number in a caller's buffer (stack): normalized, copied into a heap block (may collect)
TSN2_FN TsnV tsn2_big_fin_s(TsnBig2 *b) {
  tsn2_big_norm(b);
  // every word written once (no zeroing first): the header word, then the limbs in pairs (an odd count's last word padded with 0)
  uint32_t n = b->n;
  uint64_t *h = (uint64_t *)tsn2_alloc_noinit(TSN2_GK_RAW, 8 * (1 + (size_t)((n + 1) >> 1)));
  TSN2_BIGSTAT_ALLOC(8 * (1 + (size_t)((n + 1) >> 1)));
  h[0] = (uint64_t)n | (uint64_t)b->neg << 32;
  tsn2_w_load(h + 1, b->l, n);
  return tsn2_bv((TsnBig2 *)(void *)h);
}
// ---- BigInt values as 64-bit words ----
// A BigInt *value* (what a TsnV points to: made by tsn2_big_fin / tsn2_big_fin_s / tsn2_big_new_w / tsn2_big_lit) has its
// limbs in whole 64-bit words: an odd limb count is followed by a zero limb. So the magnitude of a value is read in place
// as (n + 1) / 2 little-endian words, no copy. Scratch numbers (tsn2_big_alloc) do not promise that: the word paths below
// take values only. (TsnBigW2: words that alias the 32-bit limbs.)
static inline __attribute__((always_inline)) const TsnBigW2 *tsn2_bwp(const TsnBig2 *x) { return (const TsnBigW2 *)(const void *)x->l; }
TSN2_VAR uint64_t tsn2_big_zero_w[2];   // 0n (n = 0, neg = 0), outside the heap like a literal
#define TSN2_BIG_ZERO tsn2_bv((TsnBig2 *)(void *)tsn2_big_zero_w)
// the value of wn magnitude words (leading zero words allowed) with a sign: one heap block, every word written once
static inline __attribute__((always_inline)) TsnV tsn2_big_new_w(const TsnBigW2 *w, uint32_t wn, uint32_t neg) {
  while (wn && !w[wn - 1]) wn--;
  if (!wn) return TSN2_BIG_ZERO;
  TsnBigW2 *h = (TsnBigW2 *)tsn2_alloc_noinit(TSN2_GK_RAW, 8 * (1 + (size_t)wn));
  TSN2_BIGSTAT_ALLOC(8 * (1 + (size_t)wn));
  h[0] = (uint64_t)(2 * wn - !(w[wn - 1] >> 32)) | (uint64_t)neg << 32;
  for (uint32_t i = 0; i < wn; i++) { h[1 + i] = w[i]; __asm__(""); }   // (the empty asm: a loop, not a call of memcpy for a few words)
  return tsn2_bv((TsnBig2 *)(void *)h);
}
// The same into a buffer of the caller's C frame (tb, TSN2_BIGT words) when the value fits, else (and with tb NULL) on the
// heap. A value in a frame buffer is a temporary: only the operation the compiler chose reads it (src/lir_big.rs), and
// the collector ignores it (a pointer outside the heap, like a literal).
#define TSN2_BIGT 17
#define TSN2_BIGT_DECL(name) uint32_t name[2 * TSN2_BIGT] __attribute__((aligned(8)))
static inline __attribute__((always_inline)) TsnV tsn2_big_out(uint32_t *tb, const TsnBigW2 *w, uint32_t wn, uint32_t neg) {
  if (!tb) return tsn2_big_new_w(w, wn, neg);
  while (wn && !w[wn - 1]) wn--;
  if (!wn) return TSN2_BIG_ZERO;
  if (__builtin_expect(wn >= TSN2_BIGT, 0)) return tsn2_big_new_w(w, wn, neg);
  TsnBigW2 *h = (TsnBigW2 *)(void *)tb;
  h[0] = (uint64_t)(2 * wn - !(w[wn - 1] >> 32)) | (uint64_t)neg << 32;
  for (uint32_t i = 0; i < wn; i++) { h[1 + i] = w[i]; __asm__(""); }   // (the empty asm: a loop, not a call of memcpy for a few words)
  return tsn2_bv((TsnBig2 *)(void *)tb);
}
// x + y + *c / x - y - *c with the carry / borrow out in *c (0 or 1): the add-with-carry instruction where the compiler has
// the builtin (one cycle a word instead of a compare and a flag each)
#if defined(__has_builtin) && __has_builtin(__builtin_addcll) && __has_builtin(__builtin_subcll)
static inline __attribute__((always_inline)) uint64_t tsn2_wk_adc(uint64_t x, uint64_t y, uint64_t *c) { unsigned long long co; uint64_t r = __builtin_addcll(x, y, *c, &co); *c = co; return r; }
static inline __attribute__((always_inline)) uint64_t tsn2_wk_sbb(uint64_t x, uint64_t y, uint64_t *c) { unsigned long long co; uint64_t r = __builtin_subcll(x, y, *c, &co); *c = co; return r; }
#else
static inline __attribute__((always_inline)) uint64_t tsn2_wk_adc(uint64_t x, uint64_t y, uint64_t *c) { uint64_t s = x + y, t = s + *c; *c = (s < x) | (t < s); return t; }
static inline __attribute__((always_inline)) uint64_t tsn2_wk_sbb(uint64_t x, uint64_t y, uint64_t *c) { uint64_t s = x - y, t = s - *c; *c = (x < y) | (s < *c); return t; }
#endif
// r[0 .. an] = a + b (an >= bn words)
static inline __attribute__((always_inline)) void tsn2_wk_add(const TsnBigW2 *a, uint32_t an, const TsnBigW2 *b, uint32_t bn, uint64_t *r) {
  uint64_t c = 0; uint32_t i = 0;
  for (; i < bn; i++) r[i] = tsn2_wk_adc(a[i], b[i], &c);
  for (; i < an; i++) { uint64_t t = a[i] + c; c = t < c; r[i] = t; }
  r[an] = c;
}
// r[0 .. an) = a - b (a >= b, an >= bn words)
static inline __attribute__((always_inline)) void tsn2_wk_sub(const TsnBigW2 *a, uint32_t an, const TsnBigW2 *b, uint32_t bn, uint64_t *r) {
  uint64_t c = 0; uint32_t i = 0;
  for (; i < bn; i++) r[i] = tsn2_wk_sbb(a[i], b[i], &c);
  for (; i < an; i++) { uint64_t x = a[i], t = x - c; c = x < c; r[i] = t; }
}
// r[0 .. an + bn) = a * b (schoolbook; an, bn >= 1)
static inline __attribute__((always_inline)) void tsn2_wk_mul(const TsnBigW2 *a, uint32_t an, const TsnBigW2 *b, uint32_t bn, uint64_t *r) {
  { unsigned __int128 c = 0; uint64_t m = b[0]; for (uint32_t i = 0; i < an; i++) { c += (unsigned __int128)a[i] * m; r[i] = (uint64_t)c; c >>= 64; } r[an] = (uint64_t)c; }
  for (uint32_t j = 1; j < bn; j++) {
    unsigned __int128 c = 0; uint64_t m = b[j];
    for (uint32_t i = 0; i < an; i++) { c += (unsigned __int128)a[i] * m + r[i + j]; r[i + j] = (uint64_t)c; c >>= 64; }
    r[j + an] = (uint64_t)c;
  }
}
// the same for word counts that are constants at the call (the fixed-size paths: 4 x 4 words, 256-bit operands): unrolled
static inline __attribute__((always_inline)) void tsn2_wk_mul_f(const TsnBigW2 *a, uint32_t an, const TsnBigW2 *b, uint32_t bn, uint64_t *r) {
  { unsigned __int128 c = 0; uint64_t m = b[0];
#pragma GCC unroll 8
    for (uint32_t i = 0; i < an; i++) { c += (unsigned __int128)a[i] * m; r[i] = (uint64_t)c; c >>= 64; } r[an] = (uint64_t)c; }
#pragma GCC unroll 8
  for (uint32_t j = 1; j < bn; j++) {
    unsigned __int128 c = 0; uint64_t m = b[j];
#pragma GCC unroll 8
    for (uint32_t i = 0; i < an; i++) { c += (unsigned __int128)a[i] * m + r[i + j]; r[i + j] = (uint64_t)c; c >>= 64; }
    r[j + an] = (uint64_t)c;
  }
}
// The reciprocal of a normalized two-word divisor (d1's top bit set) for 3-by-2 division: floor((2^192 - 1) / (d1:d0)) - 2^64
// (Möller and Granlund, "Improved division by invariant integers", algorithm 6)
static inline uint64_t tsn2_wk_inv32(uint64_t d1, uint64_t d0) {
  uint64_t rr, v = tsn2_w_div(~d1, ~(uint64_t)0, d1, &rr), p = d1 * v + d0;
  if (p < d0) { v--; if (p >= d1) { v--; p -= d1; } p -= d1; }
  unsigned __int128 t = (unsigned __int128)v * d0;
  uint64_t t1 = (uint64_t)(t >> 64), t0 = (uint64_t)t;
  p += t1;
  if (p < t1) { v--; if (p > d1 || (p == d1 && t0 >= d0)) v--; }
  return v;
}
// (u2:u1:u0) / (d1:d0) with (u2:u1) < (d1:d0), d1's top bit set, v the reciprocal above: the quotient word (algorithm 4;
// the remainder is not needed by the caller: it multiplies the whole divisor back)
static inline __attribute__((always_inline)) uint64_t tsn2_wk_div32(uint64_t u2, uint64_t u1, uint64_t u0, uint64_t d1, uint64_t d0, uint64_t v) {
  unsigned __int128 q = (unsigned __int128)v * u2 + (((unsigned __int128)u2 << 64) | u1);
  uint64_t q1 = (uint64_t)(q >> 64), q0 = (uint64_t)q, r1 = u1 - q1 * d1;
  unsigned __int128 r = (((unsigned __int128)r1 << 64) | u0) - (unsigned __int128)d0 * q1 - (((unsigned __int128)d1 << 64) | d0);
  q1++;
  if ((uint64_t)(r >> 64) >= q0) { q1--; r += ((unsigned __int128)d1 << 64) | d0; }
  if (__builtin_expect(r >= (((unsigned __int128)d1 << 64) | d0), 0)) q1++;
  return q1;
}
// The divisor of the last long division, normalized (shifted left until its top bit is set), with its reciprocal: a modulus
// divides over and over (`x % P` of field arithmetic), so the shift and the reciprocal are computed once per divisor.
// Compared by content (up to TSN2_BIGDC words; longer divisors are normalized per division).
#define TSN2_BIGDC 8
// A divisor of four words (193 to 256 bits: the moduli of the common curves) that comes three times in a row also gets its
// Barrett constant mu = floor(2^512 / d) (has_mu; tsn2_wk_barrett4).
#ifndef TSN2_BARRETT
#define TSN2_BARRETT 1
#endif
// A divisor whose normalized form is 2^(64 n) - c with c of one word (every word above the lowest is all ones: the primes of
// secp256k1, Curve25519, ... and any modulus chosen that way) reduces by folding instead: fold_c = c (0: not of that form).
typedef struct TsnBigDc2 { uint32_t wn, s, uses, has_mu; uint64_t d[TSN2_BIGDC], v[TSN2_BIGDC], inv, mu[5], fold_c; } TsnBigDc2;
TSN2_VAR TsnBigDc2 tsn2_big_dc;
// Knuth D on words: u[0 .. an] (the dividend, an + 1 words, normalized by the caller: shifted like the divisor) by
// v[0 .. bn) (normalized, bn >= 2), inv = tsn2_wk_inv32 of v's top two words: q[0 .. an - bn] the quotient (q may be NULL),
// the remainder left in u[0 .. bn) (still shifted). The quotient estimate is the 3-by-2 quotient of the leading words: it
// is never too small and at most one too large (then the divisor is added back).
TSN2_FN __attribute__((noinline)) void tsn2_wk_divrem(uint64_t *u, uint32_t an, const uint64_t *v, uint32_t bn, uint64_t inv, uint64_t *q) {
  uint64_t d1 = v[bn - 1], d0 = v[bn - 2];
  for (uint32_t j = an - bn + 1; j-- > 0;) {
    uint64_t u2 = u[j + bn], u1 = u[j + bn - 1], qh;
    if (__builtin_expect(u2 > d1 || (u2 == d1 && u1 >= d0), 0)) qh = ~(uint64_t)0;
    else if (!u2 && u1 < d1) { if (q) q[j] = 0; continue; }   // (what is left is smaller than the divisor: digit 0, e.g. the first digit of most divisions)
    else qh = tsn2_wk_div32(u2, u1, u[j + bn - 2], d1, d0, inv);
    uint64_t k = 0;   // u[j ..] -= qh * v: k = the product's carry plus the borrow (qh * v[i] + k < 2^128)
    for (uint32_t i = 0; i < bn; i++) {
      unsigned __int128 p = (unsigned __int128)qh * v[i] + k;
      uint64_t pl = (uint64_t)p, x = u[i + j];
      u[i + j] = x - pl; k = (uint64_t)(p >> 64) + (x < pl);
    }
    u[j + bn] = u2 - k;
    if (__builtin_expect(u2 < k, 0)) {   // qh was one too large: add v back
      qh--; uint64_t c = 0;
      for (uint32_t i = 0; i < bn; i++) { uint64_t x = u[i + j], s = x + v[i], t = s + c; c = (s < x) | (t < s); u[i + j] = t; }
      u[j + bn] += c;
    }
    if (q) q[j] = qh;
  }
}
// Barrett reduction by the cached four-word divisor m (Handbook of Applied Cryptography 14.42, base 2^64, k = 4): x of at
// most 8 words; q3 = floor(floor(x / 2^192) * mu / 2^320) is the quotient or up to 2 less; the remainder x - q3 * m is
// computed in 5 words and corrected. Two fixed-size multiplications (unrolled, no division step that waits for the one
// before it as in Knuth D). The result's words in r, their count returned.
TSN2_FN __attribute__((noinline)) uint32_t tsn2_wk_barrett4(const TsnBigW2 *xp, uint32_t xw, bool mod, uint64_t *r) {
  const uint64_t *m = tsn2_big_dc.d;
  uint64_t x[8], q2[10], t[5], rr[5];
#pragma GCC unroll 8
  for (uint32_t i = 0; i < 8; i++) x[i] = i < xw ? xp[i] : 0;
  tsn2_wk_mul_f((const TsnBigW2 *)(x + 3), 5, (const TsnBigW2 *)tsn2_big_dc.mu, 5, q2);
  const uint64_t *q3 = q2 + 5;
  // t = the low 5 words of q3 * m
  { unsigned __int128 c = 0; uint64_t f = q3[0];
#pragma GCC unroll 4
    for (uint32_t i = 0; i < 4; i++) { c += (unsigned __int128)m[i] * f; t[i] = (uint64_t)c; c >>= 64; }
    t[4] = (uint64_t)c; }
#pragma GCC unroll 4
  for (uint32_t j = 1; j <= 4; j++) {
    unsigned __int128 c = 0; uint64_t f = q3[j];
#pragma GCC unroll 4
    for (uint32_t i = 0; i + j <= 4 && i < 4; i++) { c += (unsigned __int128)m[i] * f + t[i + j]; t[i + j] = (uint64_t)c; c >>= 64; }
  }
  { uint64_t c = 0;
#pragma GCC unroll 5
    for (uint32_t i = 0; i < 5; i++) { uint64_t a = x[i], b = t[i], d = a - b, f = d - c; c = (a < b) | (d < c); rr[i] = f; } }
  uint64_t add = 0;
  for (;;) {   // while rr >= m (at most twice): rr -= m
    bool ge = rr[4] != 0;
    if (!ge) { ge = true; for (uint32_t i = 4; i-- > 0;) if (rr[i] != m[i]) { ge = rr[i] > m[i]; break; } }
    if (!ge) break;
    uint64_t c = 0;
#pragma GCC unroll 4
    for (uint32_t i = 0; i < 4; i++) { uint64_t a = rr[i], b = m[i], d = a - b, f = d - c; c = (a < b) | (d < c); rr[i] = f; }
    rr[4] -= c; add++;
  }
  if (mod) { r[0] = rr[0]; r[1] = rr[1]; r[2] = rr[2]; r[3] = rr[3]; return 4; }
  for (uint32_t i = 0; i < 5; i++) { uint64_t a = q3[i], f = a + add; add = f < a; r[i] = f; }
  return 5;
}
// x % d for the cached divisor d of n words with V = d << s = 2^(64 n) - c (fold_c): 2^(64 n) = c (mod V), so the words
// above the n-th are multiplied by c and added to the low n words until nothing is above (each round is one pass with a
// one-word multiplier; a 2 n word x takes two or three rounds); then x mod V, then (s > 0) x mod d by at most 2^s - 1
// subtractions (s <= 2). r[0 .. n) the remainder, n returned.
TSN2_FN __attribute__((noinline)) uint32_t tsn2_wk_fold(const TsnBigW2 *xp, uint32_t xw, uint64_t *t) {   // (t: TSN2_BIGSW words, the rounds work in it)
  const uint32_t n = tsn2_big_dc.wn; const uint64_t c = tsn2_big_dc.fold_c;
  uint32_t tn = xw;
  if (xw <= n + 1) for (uint32_t i = 0; i < xw; i++) t[i] = xp[i];   // (one word above at most: the loop below)
  else {   // the first round, from x into t (xw <= TSN2_BIGSW and n >= 2: at most TSN2_BIGSW - 1 words)
    uint32_t hn = xw - n, i = 0;
    unsigned __int128 acc = 0;
    if (n == 4 && hn == 4) {   // (a product of two residues of four words: straight code)
#pragma GCC unroll 4
      for (; i < 4; i++) { acc += (unsigned __int128)xp[4 + i] * c + xp[i]; t[i] = (uint64_t)acc; acc >>= 64; }
    } else {
      uint32_t k = hn < n ? hn : n;
      for (; i < k; i++) { acc += (unsigned __int128)xp[n + i] * c + xp[i]; t[i] = (uint64_t)acc; acc >>= 64; }
      for (; i < hn; i++) { acc += (unsigned __int128)xp[n + i] * c; t[i] = (uint64_t)acc; acc >>= 64; }   // (more high words than low ones)
      for (; i < n; i++) { acc += xp[i]; t[i] = (uint64_t)acc; acc >>= 64; }
    }
    t[i] = (uint64_t)acc; tn = i + 1;
    while (tn > n && !t[tn - 1]) tn--;
  }
  while (tn > n) {
    if (__builtin_expect(tn == n + 1, 1)) {   // one word above: its product with c into the two lowest words, the carry rarely goes on
      unsigned __int128 p = (unsigned __int128)t[n] * c + t[0];
      t[0] = (uint64_t)p; p = (p >> 64) + t[1]; t[1] = (uint64_t)p;
      uint64_t cy = (uint64_t)(p >> 64);
      for (uint32_t i = 2; __builtin_expect(cy != 0, 0) && i < n; i++) { t[i] += cy; cy = t[i] < cy; }
      t[n] = cy; tn = n + (cy != 0);
      continue;
    }
    uint32_t hn = tn - n, k = hn < n ? hn : n, i = 0;   // (in place: word n + i is read before word i is written)
    unsigned __int128 acc = 0;
    for (; i < k; i++) { acc += (unsigned __int128)t[n + i] * c + t[i]; t[i] = (uint64_t)acc; acc >>= 64; }
    for (; i < hn; i++) { acc += (unsigned __int128)t[n + i] * c; t[i] = (uint64_t)acc; acc >>= 64; }
    for (; i < n; i++) { acc += t[i]; t[i] = (uint64_t)acc; acc >>= 64; }
    t[i] = (uint64_t)acc; tn = i + 1;
    while (tn > n && !t[tn - 1]) tn--;
  }
  for (uint32_t i = tn; i < n; i++) t[i] = 0;
  { bool ge = t[0] >= (uint64_t)0 - c;   // t >= V: every word above the lowest all ones and the lowest >= 2^64 - c
    for (uint32_t i = 1; ge && i < n; i++) ge = t[i] == ~(uint64_t)0;
    if (__builtin_expect(ge, 0)) { t[0] += c; for (uint32_t i = 1; i < n; i++) t[i] = 0; } }   // t - V = t + c - 2^(64 n)
  if (tsn2_big_dc.s) {
    const uint64_t *d = tsn2_big_dc.d;
    for (;;) {
      bool ge = true;
      for (uint32_t i = n; i-- > 0;) if (t[i] != d[i]) { ge = t[i] > d[i]; break; }
      if (!ge) break;
      uint64_t b = 0;
      for (uint32_t i = 0; i < n; i++) { uint64_t a = t[i], e = d[i], f = a - e, g = f - b; b = (a < e) | (f < b); t[i] = g; }
    }
  }
  return n;
}
// x / y or x % y of magnitudes (xw >= yw >= 2 words, |x| > |y|): the result's words in r, their count returned
TSN2_FN __attribute__((noinline)) uint32_t tsn2_wk_dm(const TsnBigW2 *xp, uint32_t xw, const TsnBigW2 *yp, uint32_t yw, bool mod, uint64_t *r) {
  uint64_t u[TSN2_BIGSW + 1], vb[TSN2_BIGSW]; const uint64_t *v; uint64_t inv; uint32_t s;
  if (yw <= TSN2_BIGDC) {
    bool hit = tsn2_big_dc.wn == yw;
    if (hit) for (uint32_t i = 0; i < yw; i++) hit &= tsn2_big_dc.d[i] == yp[i];
    if (__builtin_expect(!hit, 0)) {
      uint32_t sh = (uint32_t)__builtin_clzll(yp[yw - 1]);
      tsn2_big_dc.wn = yw; tsn2_big_dc.s = sh; tsn2_big_dc.uses = 0; tsn2_big_dc.has_mu = 0;
      for (uint32_t i = 0; i < yw; i++) { tsn2_big_dc.d[i] = yp[i]; tsn2_big_dc.v[i] = sh ? (yp[i] << sh) | (i ? yp[i - 1] >> (64 - sh) : 0) : yp[i]; }
      tsn2_big_dc.inv = tsn2_wk_inv32(tsn2_big_dc.v[yw - 1], tsn2_big_dc.v[yw - 2]);
      bool fold = sh <= 2 && tsn2_big_dc.v[0] != 0;
      for (uint32_t i = 1; i < yw; i++) fold &= tsn2_big_dc.v[i] == ~(uint64_t)0;
      tsn2_big_dc.fold_c = fold ? (uint64_t)0 - tsn2_big_dc.v[0] : 0;
    }
    if (mod && tsn2_big_dc.fold_c) return tsn2_wk_fold(xp, xw, r);
    if (__builtin_expect(!hit, 0)) {}
    else if (TSN2_BARRETT && yw == 4 && xw <= 8) {
      if (__builtin_expect(tsn2_big_dc.has_mu, 1)) return tsn2_wk_barrett4(xp, xw, mod, r);
      if (++tsn2_big_dc.uses == 2) {   // the third division by it in a row: mu = floor(2^512 / d), unless it takes 6 words (d = 2^192)
        uint64_t n[10] = { 0 }, q[6];
        n[8] = (uint64_t)1 << tsn2_big_dc.s;   // 2^512, shifted like the divisor
        tsn2_wk_divrem(n, 9, tsn2_big_dc.v, 4, tsn2_big_dc.inv, q);
        if (!q[5]) { for (uint32_t i = 0; i < 5; i++) tsn2_big_dc.mu[i] = q[i]; tsn2_big_dc.has_mu = 1; return tsn2_wk_barrett4(xp, xw, mod, r); }
      }
    }
    v = tsn2_big_dc.v; inv = tsn2_big_dc.inv; s = tsn2_big_dc.s;
  } else {
    s = (uint32_t)__builtin_clzll(yp[yw - 1]);
    for (uint32_t i = 0; i < yw; i++) vb[i] = s ? (yp[i] << s) | (i ? yp[i - 1] >> (64 - s) : 0) : yp[i];
    v = vb; inv = tsn2_wk_inv32(vb[yw - 1], vb[yw - 2]);
  }
  if (s) { u[xw] = xp[xw - 1] >> (64 - s); for (uint32_t i = xw; i-- > 1;) u[i] = (xp[i] << s) | (xp[i - 1] >> (64 - s)); u[0] = xp[0] << s; }
  else { for (uint32_t i = 0; i < xw; i++) u[i] = xp[i]; u[xw] = 0; }
  if (mod) {
    tsn2_wk_divrem(u, xw, v, yw, inv, NULL);
    if (s) { for (uint32_t i = 0; i + 1 < yw; i++) r[i] = (u[i] >> s) | (u[i + 1] << (64 - s)); r[yw - 1] = u[yw - 1] >> s; }
    else for (uint32_t i = 0; i < yw; i++) r[i] = u[i];
    return yw;
  }
  tsn2_wk_divrem(u, xw, v, yw, inv, r);
  return xw - yw + 1;
}
// magnitudes of two values: -1 / 0 / 1
static inline __attribute__((always_inline)) int tsn2_wk_cmp(const TsnBig2 *x, const TsnBig2 *y) {
  if (x->n != y->n) return x->n < y->n ? -1 : 1;
  const TsnBigW2 *a = tsn2_bwp(x), *b = tsn2_bwp(y);
  for (uint32_t i = (x->n + 1) >> 1; i-- > 0;) if (a[i] != b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}
// x % y / x / y of two values (y != 0n, both within TSN2_BIGSW words)
static inline __attribute__((always_inline)) TsnV tsn2_big_divmod_w(TsnV a, const TsnBig2 *x, const TsnBig2 *y, bool mod, uint32_t *tb) {
  int c = tsn2_wk_cmp(x, y);
  if (c < 0) return mod ? a : TSN2_BIG_ZERO;   // |a| < |b|: a % b = a (BigInts are immutable)
  uint32_t xw = (x->n + 1) >> 1, yw = (y->n + 1) >> 1, sign = mod ? x->neg : x->neg ^ y->neg;
  const TsnBigW2 *xp = tsn2_bwp(x), *yp = tsn2_bwp(y);
  uint64_t r[TSN2_BIGSW];
  uint32_t rn;   // (one exit: the result's word count)
  if (c == 0) { if (mod) return TSN2_BIG_ZERO; r[0] = 1; rn = 1; }
  else if (yw == 1) {   // a divisor of one word: short division
    uint64_t d = yp[0], rem = 0;
    if (xw == 1) { rem = xp[0] % d; r[0] = xp[0] / d; }
    else for (uint32_t i = xw; i-- > 0;) r[i] = tsn2_w_div(rem, xp[i], d, &rem);
    rn = xw;
    if (mod) { r[0] = rem; rn = 1; }
  } else {
    bool done = false;
    if (mod && (xw == yw || (xw == yw + 1 && xp[yw] == 1))) {   // one subtraction when that is the remainder (a sum of two residues reduced again: `(a + b) % P`)
      tsn2_wk_sub(xp, xw, yp, yw, r);
      if (xw == yw || !r[yw]) for (uint32_t i = yw; i-- > 0;) if (r[i] != yp[i]) { done = r[i] < yp[i]; break; }
    }
    rn = done ? yw : tsn2_wk_dm(xp, xw, yp, yw, mod, r);
  }
  return tsn2_big_out(tb, (const TsnBigW2 *)r, rn, sign);
}
// + - * / % & | ^ << >> of two values of up to TSN2_BIGSW words: the result built in a stack buffer and copied into its heap
// block once, no scratch allocation; an operand is returned where it is the result (a + 0n, a % b with |a| < |b|: BigInts
// are immutable). 0: not handled here (longer operands, negative operands of bit operations, the errors).
// tb: the result's frame buffer (tsn2_big_out) or NULL. One body per group of operators (tsn2_big_k_*: the code is there once).
#define TSN2_BIGK_HEAD \
  const TsnBig2 *x = tsn2_b(a), *y = tsn2_b(b); \
  uint32_t xn = x->n, yn = y->n; \
  if (xn > 2 * TSN2_BIGSW || yn > 2 * TSN2_BIGSW) return 0; \
  uint32_t xw = (xn + 1) >> 1, yw = (yn + 1) >> 1; \
  const TsnBigW2 *xp = tsn2_bwp(x), *yp = tsn2_bwp(y); (void)xw; (void)yw; (void)xp; (void)yp;
#define TSN2_BIGK_ONE (xn - 1u < 2u && yn - 1u < 2u)   /* both of one word (1 or 2 limbs), neither zero */
static inline __attribute__((always_inline)) TsnV tsn2_big_w_as(TsnV a, TsnV b, uint32_t *tb, uint32_t sub) {
  TSN2_BIGK_HEAD
  if (!yn) return a;
  uint32_t yneg = y->neg ^ sub;
  if (TSN2_BIGK_ONE) {   // one word each: no loops
    uint64_t x0 = xp[0], y0 = yp[0], r2[2];
    if (x->neg == yneg) { r2[0] = x0 + y0; r2[1] = r2[0] < x0; return tsn2_big_out(tb, (const TsnBigW2 *)r2, 2, yneg); }
    if (x0 == y0) return TSN2_BIG_ZERO;
    r2[0] = x0 > y0 ? x0 - y0 : y0 - x0;
    return tsn2_big_out(tb, (const TsnBigW2 *)r2, 1, x0 > y0 ? x->neg : yneg);
  }
  uint64_t r[TSN2_BIGSW + 1];
  const TsnBigW2 *ow = (const TsnBigW2 *)r; uint32_t on, og = yneg;   // one exit: the result's words, count and sign
  if (!xn) { if (!sub) return b; ow = yp; on = yw; }
  else if (x->neg == yneg) {
    if (xw < yw) { const TsnBigW2 *t = xp; xp = yp; yp = t; uint32_t tw = xw; xw = yw; yw = tw; }
    tsn2_wk_add(xp, xw, yp, yw, r); on = xw + 1;
  } else {
    int c = tsn2_wk_cmp(x, y);
    if (!c) return TSN2_BIG_ZERO;
    if (c > 0) og = x->neg; else { const TsnBigW2 *t = xp; xp = yp; yp = t; uint32_t tw = xw; xw = yw; yw = tw; }
    tsn2_wk_sub(xp, xw, yp, yw, r); on = xw;
  }
  return tsn2_big_out(tb, ow, on, og);
}
static inline __attribute__((always_inline)) TsnV tsn2_big_w_mul(TsnV a, TsnV b, uint32_t *tb) {
  TSN2_BIGK_HEAD
  if (!xn || !yn) return TSN2_BIG_ZERO;
  if (TSN2_BIGK_ONE) {
    unsigned __int128 p = (unsigned __int128)xp[0] * yp[0]; uint64_t r2[2] = { (uint64_t)p, (uint64_t)(p >> 64) };
    return tsn2_big_out(tb, (const TsnBigW2 *)r2, 2, x->neg ^ y->neg);
  }
  uint64_t z[2 * TSN2_BIGSW];
  if (xw == 4 && yw == 4) tsn2_wk_mul_f(xp, 4, yp, 4, z);
  else { if (xw < yw) { const TsnBigW2 *t = xp; xp = yp; yp = t; uint32_t tw = xw; xw = yw; yw = tw; } tsn2_wk_mul(xp, xw, yp, yw, z); }
  return tsn2_big_out(tb, (const TsnBigW2 *)z, xw + yw, x->neg ^ y->neg);
}
static inline __attribute__((always_inline)) TsnV tsn2_big_w_dm(TsnV a, TsnV b, uint32_t *tb, uint32_t mod) {
  TSN2_BIGK_HEAD
  if (!yn) return 0;   // (the RangeError)
  if (TSN2_BIGK_ONE) {
    uint64_t x0 = xp[0], y0 = yp[0], r1;
    if (x0 < y0) return mod ? a : TSN2_BIG_ZERO;
    r1 = mod ? x0 % y0 : x0 / y0;
    return tsn2_big_out(tb, (const TsnBigW2 *)&r1, 1, mod ? x->neg : x->neg ^ y->neg);
  }
  return tsn2_big_divmod_w(a, x, y, mod, tb);
}
static inline __attribute__((always_inline)) TsnV tsn2_big_w_bits(TsnV a, TsnV b, uint32_t *tb, uint32_t op) {
  TSN2_BIGK_HEAD
  if (x->neg | y->neg) return 0;   // (two's complement: the general path)
  if (TSN2_BIGK_ONE) {
    uint64_t x0 = xp[0], y0 = yp[0], r1 = op == '&' ? x0 & y0 : op == '|' ? x0 | y0 : x0 ^ y0;
    return tsn2_big_out(tb, (const TsnBigW2 *)&r1, 1, 0);
  }
  uint64_t r[TSN2_BIGSW];
  if (xw < yw) { const TsnBigW2 *t = xp; xp = yp; yp = t; uint32_t tw = xw; xw = yw; yw = tw; }
  if (op == '&') { for (uint32_t i = 0; i < yw; i++) r[i] = xp[i] & yp[i]; xw = yw; }
  else {
    for (uint32_t i = 0; i < yw; i++) r[i] = op == '|' ? xp[i] | yp[i] : xp[i] ^ yp[i];
    for (uint32_t i = yw; i < xw; i++) r[i] = xp[i];
  }
  return tsn2_big_out(tb, (const TsnBigW2 *)r, xw, 0);
}
static inline __attribute__((always_inline)) TsnV tsn2_big_w_sh(TsnV a, TsnV b, uint32_t *tb, uint32_t op) {
  TSN2_BIGK_HEAD
  if (y->neg || yn > 1) return 0;   // (a negative or huge count: the general path)
  if (!yn || !xn) return a;
  uint32_t k = y->l[0], ws = k >> 6, bs = k & 63;
  if (xn <= 2 && !ws) {   // one word by less than a word
    uint64_t x0 = xp[0], r2[2];
    if (op == '>') { if (x->neg) return 0; r2[0] = x0 >> bs; return tsn2_big_out(tb, (const TsnBigW2 *)r2, 1, 0); }
    r2[0] = x0 << bs; r2[1] = bs ? x0 >> (64 - bs) : 0;
    return tsn2_big_out(tb, (const TsnBigW2 *)r2, 2, x->neg);
  }
  uint64_t r[TSN2_BIGSW + 1];
  uint32_t rn;
  if (op == '>') {
    if (x->neg) return 0;   // (rounds toward -infinity: the general path)
    if (ws >= xw) return TSN2_BIG_ZERO;
    rn = xw - ws;
    for (uint32_t i = 0; i < rn; i++) r[i] = bs ? (xp[i + ws] >> bs) | (i + ws + 1 < xw ? xp[i + ws + 1] << (64 - bs) : 0) : xp[i + ws];
  } else {
    if (xw + ws + 1 > TSN2_BIGSW + 1) return 0;
    for (uint32_t i = 0; i < ws; i++) r[i] = 0;
    if (bs) { r[ws] = xp[0] << bs; for (uint32_t i = 1; i < xw; i++) r[i + ws] = (xp[i] << bs) | (xp[i - 1] >> (64 - bs)); r[xw + ws] = xp[xw - 1] >> (64 - bs); }
    else { for (uint32_t i = 0; i < xw; i++) r[i + ws] = xp[i]; r[xw + ws] = 0; }
    rn = xw + ws + 1;
  }
  return tsn2_big_out(tb, (const TsnBigW2 *)r, rn, x->neg);
}
// ---- operations the checker types as BigInt (TSN_V2_OPT=big: src/lir.rs `bin`, lir_big.rs) ----
// tsn2_big_k_<group>(a, b, tb, f): f & 255 is the operator. Two BigInts go straight to their operator (no Number test
// first); anything else, and what the word kernels do not handle, goes to the generic operator (the type is a hint, not a
// proof), or with f & TSN2_BIGK_RAW the answer is 0 (tsn2_big_bin_s: the caller, the generic operator, goes on itself).
#define TSN2_BIGK_RAW 256
TSN2_FN __attribute__((noinline, cold)) TsnV tsn2_big_gen(uint32_t f, TsnV a, TsnV b) {
  if (f & TSN2_BIGK_RAW) return 0;
  return (f & 255) == '+' ? tsn2_add(a, b) : tsn2_arith((char)(f & 255), a, b);
}
#define TSN2_BIGK_FN(grp, call) \
  TSN2_FN __attribute__((noinline)) TsnV tsn2_big_k_##grp(TsnV a, TsnV b, uint32_t *tb, uint32_t f) { \
    if (__builtin_expect(tsn2_isbig(a) && tsn2_isbig(b), 1)) { TSN2_BIGSTAT((int)(f & 255), a, b); TsnV v = call; if (__builtin_expect(v != 0, 1)) return v; } \
    return tsn2_big_gen(f, a, b); \
  }
TSN2_BIGK_FN(as, tsn2_big_w_as(a, b, tb, (f & 255) == '-'))
TSN2_BIGK_FN(mul, tsn2_big_w_mul(a, b, tb))
TSN2_BIGK_FN(dm, tsn2_big_w_dm(a, b, tb, (f & 255) == '%'))
TSN2_BIGK_FN(bits, tsn2_big_w_bits(a, b, tb, f & 255))
TSN2_BIGK_FN(sh, tsn2_big_w_sh(a, b, tb, f & 255))
static inline __attribute__((always_inline)) TsnV tsn2_big_k(uint32_t f, TsnV a, TsnV b, uint32_t *tb) {
  switch (f & 255) {
    case '+': case '-': return tsn2_big_k_as(a, b, tb, f);
    case '*': return tsn2_big_k_mul(a, b, tb, f);
    case '/': case '%': return tsn2_big_k_dm(a, b, tb, f);
    case '&': case '|': case '^': return tsn2_big_k_bits(a, b, tb, f);
    case '<': case '>': return tsn2_big_k_sh(a, b, tb, f);
  }
  return 0;
}
// two BigInts (the generic operators' fast path): the result, or 0 when the word kernels do not handle the case
TSN2_FN TsnV tsn2_big_bin_s(char op, TsnV a, TsnV b, const TsnBig2 *x, const TsnBig2 *y) { (void)x; (void)y; return tsn2_big_k((uint32_t)(unsigned char)op | TSN2_BIGK_RAW, a, b, NULL); }
#define TSN2_BIGOPS(X) X(add, '+') X(sub, '-') X(mul, '*') X(div, '/') X(mod, '%') X(and, '&') X(or, '|') X(xor, '^') X(shl, '<') X(shr, '>')
#define TSN2_BIGOP_FN(nm, op) static inline __attribute__((always_inline)) TsnV tsn2_big_op_##nm(TsnV a, TsnV b, uint32_t *tb) { return tsn2_big_k(op, a, b, tb); }
TSN2_BIGOPS(TSN2_BIGOP_FN)
// a result that is one of the operation's temporary operands itself (`t % m` with |t| < |m|, `t + 0n`) moves to the heap
static inline __attribute__((always_inline)) TsnV tsn2_big_unt(TsnV r, TsnV t) {
  if (__builtin_expect(r == t && tsn2_isbig(r), 0)) return tsn2_big_new_w(tsn2_bwp(tsn2_b(r)), (tsn2_b(r)->n + 1) >> 1, tsn2_b(r)->neg);
  return r;
}
// a temporary read by something else than such an operation after all: a heap value
static inline TsnV tsn2_big_heap(TsnV v) { return tsn2_isbig(v) && tsn2_b(v)->n ? tsn2_big_new_w(tsn2_bwp(tsn2_b(v)), (tsn2_b(v)->n + 1) >> 1, tsn2_b(v)->neg) : v; }
// the names the compiler calls: tsn2_big_<name>[_u1|_u2|_u3] (operand 1 / 2 / both are temporaries), tsn2_bigt_<name>...
// (the result is a temporary in the frame buffer tb; one that is a temporary operand stays in that operand's buffer)
#define TSN2_BIGOP_NAMES(nm, op) \
  static inline __attribute__((always_inline)) TsnV tsn2_big_##nm(TsnV a, TsnV b) { return tsn2_big_op_##nm(a, b, NULL); } \
  static inline __attribute__((always_inline)) TsnV tsn2_big_##nm##_u1(TsnV a, TsnV b) { return tsn2_big_unt(tsn2_big_op_##nm(a, b, NULL), a); } \
  static inline __attribute__((always_inline)) TsnV tsn2_big_##nm##_u2(TsnV a, TsnV b) { return tsn2_big_unt(tsn2_big_op_##nm(a, b, NULL), b); } \
  static inline __attribute__((always_inline)) TsnV tsn2_big_##nm##_u3(TsnV a, TsnV b) { return tsn2_big_unt(tsn2_big_unt(tsn2_big_op_##nm(a, b, NULL), a), b); } \
  static inline __attribute__((always_inline)) TsnV tsn2_bigt_##nm(TsnV a, TsnV b, uint32_t *tb) { return tsn2_big_op_##nm(a, b, tb); }
TSN2_BIGOPS(TSN2_BIGOP_NAMES)
// comparisons of two values the checker types as BigInt
#define TSN2_BIGC(nm, test, other) static inline __attribute__((always_inline)) bool tsn2_bigc_##nm(TsnV a, TsnV b) { return __builtin_expect(tsn2_isbig(a) && tsn2_isbig(b), 1) ? tsn2_big_cmp_v(tsn2_b(a), tsn2_b(b)) test : (other); }
TSN2_BIGC(lt, < 0, tsn2_lt(a, b))
TSN2_BIGC(gt, > 0, tsn2_lt(b, a))
TSN2_BIGC(le, <= 0, tsn2_le(a, b))
TSN2_BIGC(ge, >= 0, tsn2_le(b, a))
TSN2_BIGC(seq, == 0, tsn2_stricteq(a, b))
TSN2_BIGC(sne, != 0, !tsn2_stricteq(a, b))
TSN2_BIGC(eq, == 0, tsn2_looseeq(a, b))
TSN2_BIGC(ne, != 0, !tsn2_looseeq(a, b))
TSN2_FN TsnV tsn2_big_bin(char op, TsnV a, TsnV b) {
  if (!tsn2_isbig(a) || !tsn2_isbig(b)) { tsn2_big_mix(); return TSN2_UNDEF; }
  const TsnBig2 *x = tsn2_b(a), *y = tsn2_b(b);
  { TsnV v = tsn2_big_bin_s(op, a, b, x, y); if (v) return v; }
  TsnBig2 *r;
  switch (op) {
    case '+': r = tsn2_bs_addsub(x, y, false); break;
    case '-': r = tsn2_bs_addsub(x, y, true); break;
    case '*': r = tsn2_bs_mul(x, y); break;
    case '/': r = tsn2_bs_divmod(x, y, false); break;
    case '%': r = tsn2_bs_divmod(x, y, true); break;
    case 'e': r = tsn2_bs_pow(x, y); break;
    case '<': r = tsn2_bs_shl(x, y, false); break;
    case '>': r = tsn2_bs_shl(x, y, true); break;
    default: r = tsn2_bs_bit(x, y, op); break;
  }
  return tsn2_big_fin(r);
}
TSN2_FN TsnV tsn2_big_neg(TsnBig2 *a) { return a->n ? tsn2_big_new_w(tsn2_bwp(a), (a->n + 1) >> 1, !a->neg) : tsn2_bv(a); }
TSN2_FN TsnV tsn2_big_not(TsnBig2 *a) { return tsn2_big_fin(tsn2_bs_not(a)); }
// a + d (d = 1 / -1): ++ / --
TSN2_FN TsnV tsn2_big_step(TsnBig2 *a, int d) {
  static const uint64_t one[2] = { 1, 1 };   // 1n as a value: n = 1, neg = 0; the limb 1 and its zero pad
  return tsn2_big_bin(d < 0 ? '-' : '+', tsn2_bv(a), tsn2_bv((TsnBig2 *)(void *)one));
}
// IsLessThan with a BigInt operand: 1 / 0 / -1 (undefined)
TSN2_FN int tsn2_big_lt(TsnV a, TsnV b) {
  TsnBig2 *sa = NULL, *sb = NULL;
  int res;
  if (tsn2_isstr(a) && !tsn2_str_to_big(tsn2_s(a), &sa)) return -1;
  if (tsn2_isstr(b) && !tsn2_str_to_big(tsn2_s(b), &sb)) { tsn2_big_release(sa); return -1; }
  const TsnBig2 *x = sa ? sa : tsn2_isbig(a) ? tsn2_b(a) : NULL, *y = sb ? sb : tsn2_isbig(b) ? tsn2_b(b) : NULL;
  if (x && y) res = tsn2_big_cmp(x, y) < 0;
  else if (x) { int c = tsn2_big_cmp_num(x, tsn2_tonum(b)); res = c == 2 ? -1 : c < 0; }
  else { int c = tsn2_big_cmp_num(y, tsn2_tonum(a)); res = c == 2 ? -1 : c > 0; }
  tsn2_big_release(sa); tsn2_big_release(sb);
  return res;
}
// IsLooselyEqual with a BigInt operand
TSN2_FN bool tsn2_big_looseeq(TsnV a, TsnV b) {
  if (tsn2_isbig(b)) { TsnV t = a; a = b; b = t; }
  if (tsn2_isbig(b)) return tsn2_big_eq(tsn2_b(a), tsn2_b(b));
  if (tsn2_isstr(b)) { TsnBig2 *y = NULL; bool r = tsn2_str_to_big(tsn2_s(b), &y) && tsn2_big_eq(tsn2_b(a), y); tsn2_big_release(y); return r; }
  if (tsn2_isnum(b) || b == TSN2_TRUE || b == TSN2_FALSE) return tsn2_big_cmp_num(tsn2_b(a), tsn2_tonum(b)) == 0;
  return false;  // null / undefined; objects need ToPrimitive (this slice: their string is never a BigInt literal)
}
