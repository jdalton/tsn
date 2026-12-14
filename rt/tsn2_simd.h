// tsn2_simd.h — the wide kernels of the string scans (docs/REPORT-v2str2.md) and their choice at run time.
// Included by tsn2_str.h. The runtime is built for x86-64 v1 (SSE2 is the floor); a scan that pays for it also has a copy
// compiled with target("avx2"). The CPU is asked once (cpuid, and xgetbv for the OS's AVX state) and the answer kept in
// tsn2_avx2_ok. TSN2_NO_AVX2=1 in the environment: as on a CPU without AVX2 (tests run both).
// Every kernel has a plain C tail (and a plain C body without SSE2: -DTSN2_NO_SIMD), so the results do not depend on the machine.
#ifndef TSN2_SIMD_H
#define TSN2_SIMD_H
#if defined(__x86_64__) && defined(__GNUC__) && defined(__SSE2__) && !defined(TSN2_NO_SIMD)
#define TSN2_X86 1
// Program units call the runtime archive's AVX2 kernels. Only their SSE2
// helpers need definitions here; avoid parsing every x86 intrinsic per unit.
#if TSN2_RT_UNIT
#include <immintrin.h>
#else
#include <emmintrin.h>
#endif
#include <cpuid.h>
#define TSN2_AVX2 __attribute__((target("avx2")))
TSN2_VAR int tsn2_avx2_ok TSN2_I(= -1);   // -1: not asked yet
// (cpuid and xgetbv by hand: __builtin_cpu_supports links libgcc's __cpu_indicator_init, 5 KB)
TSN2_FN __attribute__((cold)) int tsn2_avx2_init(void) {
  unsigned a, b, c, d; int ok = 0;
  if (__get_cpuid(1, &a, &b, &c, &d) && (c & (1u << 27)) && (c & (1u << 28))) {   // OSXSAVE, AVX
    unsigned lo, hi; __asm__ volatile("xgetbv" : "=a"(lo), "=d"(hi) : "c"(0));   // the OS saves the YMM state
    if ((lo & 6) == 6 && __get_cpuid_count(7, 0, &a, &b, &c, &d) && (b & (1u << 5))) ok = 1;   // AVX2
  }
  const char *e = getenv("TSN2_NO_AVX2"); if (e && *e == '1') ok = 0;
  return tsn2_avx2_ok = ok;
}
static inline int tsn2_avx2(void) { int v = tsn2_avx2_ok; return __builtin_expect(v >= 0, 1) ? v : tsn2_avx2_init(); }
// the sum of the 64-bit lanes of a _mm_sad_epu8 result
static inline size_t tsn2_sad_sum(__m128i s) { return (size_t)_mm_cvtsi128_si64(s) + (size_t)_mm_cvtsi128_si64(_mm_unpackhi_epi64(s, s)); }
#endif

// ---- bytes >= 0x80 among p[0..n) (UTF-8 length of a one-byte string = n + this) ----
// a byte lane counts its block's high bytes (cmpgt(0, x) is -1 for one), for at most 255 blocks, then the lanes are summed
#ifdef TSN2_X86
#if TSN2_RT_UNIT
TSN2_FN TSN2_AVX2 size_t tsn2_count_hi_avx2(const uint8_t *p, size_t n) {
  size_t c = 0, i = 0; const __m256i z = _mm256_setzero_si256();
  while (i + 32 <= n) {
    size_t k = (n - i) >> 5; if (k > 255) k = 255;
    __m256i a = z;
    for (; k; k--, i += 32) a = _mm256_sub_epi8(a, _mm256_cmpgt_epi8(z, _mm256_loadu_si256((const __m256i *)(const void *)(p + i))));
    __m256i s = _mm256_sad_epu8(a, z);
    c += tsn2_sad_sum(_mm_add_epi64(_mm256_castsi256_si128(s), _mm256_extracti128_si256(s, 1)));
  }
  for (; i < n; i++) c += p[i] >> 7;
  return c;
}
#else
extern TSN2_AVX2 size_t tsn2_count_hi_avx2(const uint8_t *p, size_t n);
#endif
#endif
static inline size_t tsn2_count_hi(const uint8_t *p, size_t n) {
  size_t c = 0, i = 0;
#ifdef TSN2_X86
  if (n >= 64 && tsn2_avx2()) return tsn2_count_hi_avx2(p, n);
  const __m128i z = _mm_setzero_si128();
  while (i + 16 <= n) {
    size_t k = (n - i) >> 4; if (k > 255) k = 255;
    __m128i a = z;
    for (; k; k--, i += 16) a = _mm_sub_epi8(a, _mm_cmplt_epi8(_mm_loadu_si128((const __m128i *)(const void *)(p + i)), z));
    c += tsn2_sad_sum(_mm_sad_epu8(a, z));
  }
#endif
  for (; i < n; i++) c += p[i] >> 7;
  return c;
}

// ---- UTF-8 length of two-byte units u[0..n) (a surrogate pair is 4 bytes, a lone surrogate U+FFFD's 3) ----
// one unit (or a pair) at i: its bytes added to *o, the next index returned
static inline size_t tsn2_u16_utf8_step(const uint16_t *u, size_t i, size_t n, size_t *o) {
  uint32_t c = u[i++];
  if (c < 0x80) *o += 1;
  else if (c < 0x800) *o += 2;
  else if (c >= 0xD800 && c <= 0xDBFF && i < n && u[i] >= 0xDC00 && u[i] <= 0xDFFF) { *o += 4; i++; }
  else *o += 3;
  return i;
}
// Blocks of 8 without a surrogate: 3 bytes a unit, less one for a unit < 0x800 and one more for a unit < 0x80 (cmpeq gives -1);
// the 16-bit counts of a block are added to 32-bit lanes (madd). A block with a surrogate: one unit (or pair) at a time to
// its end. (No AVX2 copy: SSE2 is already ~5x Node here, and pi's runtime size counts.)
TSN2_FN size_t tsn2_utf8_len16(const uint16_t *u, size_t n) {
  size_t i = 0, o = 0;
#ifdef TSN2_X86
  const __m128i m80 = _mm_set1_epi16((short)0xFF80), m800 = _mm_set1_epi16((short)0xF800), sur = _mm_set1_epi16((short)0xD800), z = _mm_setzero_si128(), one = _mm_set1_epi16(1);
  __m128i a = z; size_t one_to = 0;   // (32-bit lanes: -1 / -2 a unit; units before one_to: one at a time)
#endif
  while (i < n) {
#ifdef TSN2_X86
    if (i >= one_to && i + 8 <= n) {
      __m128i v = _mm_loadu_si128((const __m128i *)(const void *)(u + i)), h = _mm_and_si128(v, m800);
      if (!_mm_movemask_epi8(_mm_cmpeq_epi16(h, sur))) {
        a = _mm_add_epi32(a, _mm_madd_epi16(_mm_add_epi16(_mm_cmpeq_epi16(_mm_and_si128(v, m80), z), _mm_cmpeq_epi16(h, z)), one));
        o += 24; i += 8; continue;
      }
      one_to = i + 8;
    }
#endif
    i = tsn2_u16_utf8_step(u, i, n, &o);
  }
#ifdef TSN2_X86
  a = _mm_add_epi32(a, _mm_shuffle_epi32(a, 0x4E)); a = _mm_add_epi32(a, _mm_shuffle_epi32(a, 0xB1));
  o += (size_t)(int64_t)_mm_cvtsi128_si32(a);
#endif
  return o;
}

// ---- a needle in a haystack of the same width w (1: one-byte, 2: two-byte), in bytes: h[0..hn), nd[0..nn) with nn >= 1,
// both multiples of w; from byte i (a multiple of w). Returns the unit index or -1. ----
// AVX2 (a needle of 2+ bytes, 64+ bytes to search): where the needle's first unit is, 64 bytes at a time (one compare a
// vector, like memchr: a rare first unit costs no more); where there are some, its last unit as well, and the bytes between
// where both match. Otherwise, and for the rest: one-byte by memchr of the first byte (glibc's own vector code), two-byte one
// place at a time. (No SSE2 copy of the kernel: pi's runtime size counts, and a CPU without AVX2 still gets memchr.)
TSN2_FN __attribute__((noinline)) int64_t tsn2_findw_tail(const uint8_t *h, size_t hn, const uint8_t *nd, size_t nn, size_t i, int w) {
  if (w == 1) {
    if (nn == 1) {
#ifdef TSN2_X86
      if (i + 16 <= hn) {
        __m128i vc = _mm_set1_epi8((char)nd[0]);
        unsigned m = (unsigned)_mm_movemask_epi8(_mm_cmpeq_epi8(_mm_loadu_si128((const __m128i *)(const void *)(h + i)), vc));
        if (m) return (int64_t)(i + (size_t)__builtin_ctz(m));
        i += 16;
        if (i >= hn) return -1;
        if (hn - i <= 16) {
          size_t t = hn - 16;
          m = (unsigned)_mm_movemask_epi8(_mm_cmpeq_epi8(_mm_loadu_si128((const __m128i *)(const void *)(h + t)), vc));
          return m ? (int64_t)(t + (size_t)__builtin_ctz(m)) : -1;
        }
        m = (unsigned)_mm_movemask_epi8(_mm_cmpeq_epi8(_mm_loadu_si128((const __m128i *)(const void *)(h + i)), vc));
        if (m) return (int64_t)(i + (size_t)__builtin_ctz(m));
        i += 16;
      }
#endif
      if (i >= hn) return -1;
      const uint8_t *p = (const uint8_t *)memchr(h + i, nd[0], hn - i);
      return p ? (int64_t)(p - h) : -1;
    }
    for (; i + nn <= hn; i++) {
      const uint8_t *p = (const uint8_t *)memchr(h + i, nd[0], hn - nn + 1 - i);
      if (!p) return -1;
      i = (size_t)(p - h);
      if (!memcmp(p + 1, nd + 1, nn - 1)) return (int64_t)i;
    }
    return -1;
  }
#ifdef TSN2_X86
  {
    uint16_t f16; memcpy(&f16, nd, 2);
    __m128i vf = _mm_set1_epi16((short)f16);
    for (; i + nn + 14 <= hn; i += 16) {
      unsigned m = (unsigned)_mm_movemask_epi8(_mm_cmpeq_epi16(_mm_loadu_si128((const __m128i *)(const void *)(h + i)), vf)) & 0x5555u;
      if (nn == 2) { if (m) return (int64_t)((i + (size_t)__builtin_ctz(m)) >> 1); continue; }
      for (; m; m &= m - 1) { size_t j = i + (size_t)__builtin_ctz(m); if (!memcmp(h + j + 2, nd + 2, nn - 2)) return (int64_t)(j >> 1); }
    }
  }
#endif
  for (; i + nn <= hn; i += 2) if (h[i] == nd[0] && h[i + 1] == nd[1] && !memcmp(h + i, nd, nn)) return (int64_t)(i >> 1);
  return -1;
}
#ifdef TSN2_X86
#if TSN2_RT_UNIT
TSN2_FN TSN2_AVX2 int64_t tsn2_findw_avx2(const uint8_t *h, size_t hn, const uint8_t *nd, size_t nn, size_t i, int w) {
  uint16_t f16, l16; memcpy(&f16, nd, 2); memcpy(&l16, nd + nn - 2, 2);
  const __m256i f = w == 1 ? _mm256_set1_epi8((char)nd[0]) : _mm256_set1_epi16((short)f16), l = w == 1 ? _mm256_set1_epi8((char)nd[nn - 1]) : _mm256_set1_epi16((short)l16);
  const uint64_t keep = w == 1 ? ~0ull : 0x5555555555555555ull;
  const size_t ln = nn - (size_t)w, mid = nn >= 2 * (size_t)w ? nn - 2 * (size_t)w : 0;   // (the last unit's offset; the bytes between)
#define TSN2_LD8(p) _mm256_loadu_si256((const __m256i *)(const void *)(p))
#define TSN2_EQ(a, b) (w == 1 ? _mm256_cmpeq_epi8(a, b) : _mm256_cmpeq_epi16(a, b))
  for (; i + ln + 64 <= hn; i += 64) {
    __m256i a = TSN2_EQ(f, TSN2_LD8(h + i)), b = TSN2_EQ(f, TSN2_LD8(h + i + 32));
    if (!_mm256_movemask_epi8(_mm256_or_si256(a, b))) continue;
    uint64_t k = ((uint64_t)(uint32_t)_mm256_movemask_epi8(_mm256_and_si256(a, TSN2_EQ(l, TSN2_LD8(h + i + ln))))
               | (uint64_t)(uint32_t)_mm256_movemask_epi8(_mm256_and_si256(b, TSN2_EQ(l, TSN2_LD8(h + i + 32 + ln)))) << 32) & keep;
    for (; k; k &= k - 1) { size_t j = i + (size_t)__builtin_ctzll(k); if (!memcmp(h + j + w, nd + w, mid)) return (int64_t)(j / (size_t)w); }
  }
#undef TSN2_EQ
#undef TSN2_LD8
  return tsn2_findw_tail(h, hn, nd, nn, i, w);
}
#else
extern TSN2_AVX2 int64_t tsn2_findw_avx2(const uint8_t *h, size_t hn, const uint8_t *nd, size_t nn, size_t i, int w);
#endif
#endif
static inline int64_t tsn2_findw(const uint8_t *h, size_t hn, const uint8_t *nd, size_t nn, size_t i, int w) {
#ifdef TSN2_X86
  if (nn >= 2 && hn - i >= 64 + nn && tsn2_avx2()) return tsn2_findw_avx2(h, hn, nd, nn, i, w);
#endif
  return tsn2_findw_tail(h, hn, nd, nn, i, w);
}
#endif
