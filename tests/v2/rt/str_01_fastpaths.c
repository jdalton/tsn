// The string / Buffer fast paths of w-v2str against plain reference versions, on random inputs (fixed seed):
//  tsn2_utf8_decode (ASCII 8 bytes at a time, count + write into the final string) against a unit-at-a-time WHATWG decoder;
//  tsn2_encode_utf8 / tsn2_enc_len (one-byte strings by popcount, substring nodes in place) against a code-point loop, and the units
//  read for encodeInto;
//  tsn2_str_find on two-byte haystacks (first + last unit 8 at a time) against a naive search;
//  tsn2_narrow_run (str16 / str_part) against a unit loop.
// w-v2str2: everything twice, with the AVX2 kernels (when the CPU has AVX2) and with SSE2 only (tsn2_simd.h); and long strings
// (one-byte with high bytes, two-byte with pairs / lone surrogates, past the 255-block and 8192-block sums) for byteLength,
// encode and search.
// Inputs mix ASCII runs of every length around 8, Latin-1, BMP, astral, lone surrogates and invalid / cut UTF-8.
#include "tsn2.h"
#include "tsn2_node.h"
static uint64_t rs = 88172645463325252ull;
static uint32_t rnd(uint32_t n) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return (uint32_t)(rs % n); }
static int fails;
#define CHECK(c, ...) do { if (!(c)) { if (fails++ < 10) { printf(__VA_ARGS__); printf("\n"); } } } while (0)

// reference decoder: the WHATWG algorithm, unit by unit into a buffer
static size_t ref_decode(const uint8_t *p, size_t n, uint16_t *u, bool *bad) {
  size_t k = 0, i = 0; *bad = false;
  while (i < n) {
    uint32_t c = p[i];
    if (c < 0x80) { u[k++] = (uint16_t)c; i++; continue; }
    uint32_t need, cp; uint8_t lo = 0x80, hi = 0xBF;
    if (c >= 0xC2 && c <= 0xDF) { need = 1; cp = c & 0x1F; }
    else if (c >= 0xE0 && c <= 0xEF) { need = 2; cp = c & 0x0F; if (c == 0xE0) lo = 0xA0; if (c == 0xED) hi = 0x9F; }
    else if (c >= 0xF0 && c <= 0xF4) { need = 3; cp = c & 0x07; if (c == 0xF0) lo = 0x90; if (c == 0xF4) hi = 0x8F; }
    else { *bad = true; u[k++] = 0xFFFD; i++; continue; }
    size_t j = i + 1; uint32_t q = 0;
    for (; q < need && j < n; q++, j++) { uint8_t d = p[j]; if (d < lo || d > hi) break; lo = 0x80; hi = 0xBF; cp = cp << 6 | (d & 0x3F); }
    if (q < need) { *bad = true; u[k++] = 0xFFFD; i = j; continue; }
    if (cp >= 0x10000) { cp -= 0x10000; u[k++] = (uint16_t)(0xD800 + (cp >> 10)); u[k++] = (uint16_t)(0xDC00 + (cp & 0x3FF)); }
    else u[k++] = (uint16_t)cp;
    i = j;
  }
  return k;
}
static size_t ref_encode(const uint16_t *u, size_t n, uint8_t *o) {
  size_t k = 0;
  for (size_t i = 0; i < n; i++) {
    uint32_t c = u[i];
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < n && u[i + 1] >= 0xDC00 && u[i + 1] <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (u[i + 1] - 0xDC00); i++; }
    else if (c >= 0xD800 && c <= 0xDFFF) c = 0xFFFD;
    if (c < 0x80) o[k++] = (uint8_t)c;
    else if (c < 0x800) { o[k++] = (uint8_t)(0xC0 | (c >> 6)); o[k++] = (uint8_t)(0x80 | (c & 0x3F)); }
    else if (c < 0x10000) { o[k++] = (uint8_t)(0xE0 | (c >> 12)); o[k++] = (uint8_t)(0x80 | ((c >> 6) & 0x3F)); o[k++] = (uint8_t)(0x80 | (c & 0x3F)); }
    else { o[k++] = (uint8_t)(0xF0 | (c >> 18)); o[k++] = (uint8_t)(0x80 | ((c >> 12) & 0x3F)); o[k++] = (uint8_t)(0x80 | ((c >> 6) & 0x3F)); o[k++] = (uint8_t)(0x80 | (c & 0x3F)); }
  }
  return k;
}
static int64_t ref_find(const uint16_t *h, uint32_t hl, const uint16_t *n, uint32_t m, uint32_t from) {
  if (!m) return from <= hl ? from : hl;
  for (uint32_t i = from; i + m <= hl; i++) { uint32_t j = 0; while (j < m && h[i + j] == n[j]) j++; if (j == m) return i; }
  return -1;
}
// random UTF-8-ish bytes
static size_t gen_bytes(uint8_t *p, size_t cap) {
  size_t n = 0, want = rnd(4) == 0 ? rnd(8) : rnd(cap - 8);
  int mode = (int)rnd(4);   // 0: all ASCII, 1: mostly ASCII, 2: mixed valid, 3: junk
  while (n < want) {
    uint32_t r = rnd(100);
    if (mode == 0 || (mode == 1 && r < 90) || (mode == 2 && r < 40)) { size_t run = rnd(20); while (run-- && n < want) p[n++] = (uint8_t)(rnd(2) ? 'a' + rnd(26) : rnd(128)); continue; }
    if (mode == 3 && r < 50) { p[n++] = (uint8_t)rnd(256); continue; }
    uint32_t cp;
    switch (rnd(5)) { case 0: cp = 0x80 + rnd(0x80); break; case 1: cp = 0x100 + rnd(0x700); break; case 2: cp = 0x800 + rnd(0xF800); break; case 3: cp = 0x10000 + rnd(0x100000); break; default: cp = 0xD800 + rnd(0x800); }
    uint8_t e[4]; int k;
    if (cp < 0x800) { e[0] = (uint8_t)(0xC0 | (cp >> 6)); e[1] = (uint8_t)(0x80 | (cp & 0x3F)); k = 2; }
    else if (cp < 0x10000) { e[0] = (uint8_t)(0xE0 | (cp >> 12)); e[1] = (uint8_t)(0x80 | ((cp >> 6) & 0x3F)); e[2] = (uint8_t)(0x80 | (cp & 0x3F)); k = 3; }
    else { e[0] = (uint8_t)(0xF0 | (cp >> 18)); e[1] = (uint8_t)(0x80 | ((cp >> 12) & 0x3F)); e[2] = (uint8_t)(0x80 | ((cp >> 6) & 0x3F)); e[3] = (uint8_t)(0x80 | (cp & 0x3F)); k = 4; }
    if (rnd(10) == 0) k = 1 + (int)rnd((uint32_t)k);   // cut
    for (int i = 0; i < k && n < cap; i++) p[n++] = e[i];
  }
  return n;
}
static void str_units(TsnStr2 *s, uint16_t *u) { for (uint32_t i = 0; i < s->len; i++) u[i] = tsn2_cua(s, i); }
int main(int argc, char **argv) {
  tsn2_gc_stack_base(__builtin_frame_address(0));
  tsn2_start(argc, argv);
  enum { CAP = 600 };
  static uint8_t p[CAP], o1[CAP * 4], o2[CAP * 4]; static uint16_t u1[CAP * 2], u2[CAP * 2];
  for (int pass = 0; pass < 2; pass++) {
#ifdef TSN2_X86
  tsn2_avx2_ok = -1; if (pass) tsn2_avx2_ok = 0; else if (!tsn2_avx2()) continue;   // (pass 0: AVX2, when there is AVX2)
#else
  if (pass) break;
#endif
  for (int it = 0; it < 40000; it++) {
    size_t n = gen_bytes(p, CAP); bool bad;
    size_t k = ref_decode(p, n, u1, &bad);
    TsnStr2 *s = tsn2_utf8_decode(p, n, false);
    CHECK(s->len == k, "decode len %zu: %u vs %zu", n, s->len, k);
    if (s->len != k) continue;
    str_units(s, u2);
    CHECK(!memcmp(u1, u2, 2 * k), "decode units (it %d)", it);
    bool wide = false; for (size_t i = 0; i < k; i++) wide |= u1[i] > 0xFF;
    CHECK(s->kind == (wide ? TSN2_S2 : TSN2_S1), "decode encoding (it %d)", it);
    CHECK((tsn2_utf8_decode(p, n, true) == NULL) == bad, "fatal (it %d)", it);
    // encode: the string itself, and a part of it (a substring node when long enough)
    size_t e = ref_encode(u1, k, o1);
    CHECK(tsn2_enc_len(s, 0) == e, "byteLength %zu vs %zu", tsn2_enc_len(s, 0), e);
    memset(o2, 0xEE, sizeof o2);
    CHECK(tsn2_encode(s, 0, o2, e) == e && !memcmp(o1, o2, e) && o2[e] == 0xEE, "encode (it %d)", it);
    if (k > 2) {
      uint32_t a = rnd((uint32_t)k), b = a + rnd((uint32_t)(k - a)) + 1;
      TsnStr2 *q = tsn2_str_part(s, a, b);
      size_t e2 = ref_encode(u1 + a, b - a, o1);
      CHECK(tsn2_enc_len(q, 0) == e2, "byteLength of part");
      CHECK(tsn2_encode(q, 0, o2, e2) == e2 && !memcmp(o1, o2, e2), "encode of part");
      // a smaller cap: whole characters only, the reference's prefix
      size_t cap = rnd((uint32_t)e2 + 1), got = tsn2_encode(q, 0, o2, cap);
      CHECK(got <= cap && !memcmp(o1, o2, got), "encode cap");
      // encodeInto's count of units read: the units whose UTF-8 is exactly the bytes written (a pair is never cut)
      uint32_t rd = 0; size_t got2 = tsn2_encode_utf8(q, o2, cap, &rd);
      CHECK(got2 == got && rd <= b - a && ref_encode(u1 + a, rd, o1) == got && (rd == b - a || ref_encode(u1 + a, rd + 1 + (u1[a + rd] >= 0xD800 && u1[a + rd] <= 0xDBFF && rd + 1 < b - a && u1[a + rd + 1] >= 0xDC00 && u1[a + rd + 1] <= 0xDFFF), o1) > cap), "encodeInto read (it %d)", it);
      CHECK(tsn2_narrow_run(u1, a, b) == ({ size_t z = a; while (z < b && u1[z] <= 0xFF) z++; z; }), "narrow_run");
    }
    // search: needles taken from the text (and altered), one- and two-byte, from several starting points
    if (k) {
      for (int t = 0; t < 6; t++) {
        uint32_t a = rnd((uint32_t)k), m = 1 + rnd((uint32_t)(k - a) < 40 ? (uint32_t)(k - a) : 40);
        uint16_t nd[64]; memcpy(nd, u1 + a, 2 * m);
        if (rnd(3) == 0) nd[rnd(m)] ^= (uint16_t)(1 + rnd(3));
        if (rnd(4) == 0) for (uint32_t j = 0; j < m; j++) nd[j] &= 0x7F;
        TsnStr2 *ns = tsn2_str16(nd, m);
        uint32_t from = rnd((uint32_t)k + 1);
        int64_t want = ref_find(u1, (uint32_t)k, nd, m, from), got = tsn2_str_find(s, ns, from);
        if (s->kind == TSN2_S1) { bool nw = false; for (uint32_t j = 0; j < m; j++) nw |= nd[j] > 0xFF; if (nw) want = -1; }
        CHECK(got == want, "find (it %d, m %u, from %u): %lld vs %lld", it, m, from, (long long)got, (long long)want);
      }
    }
  }
  }
  // long strings
  enum { LN = 300007 };
  static uint8_t lb[LN], lo1[LN * 3], lo2[LN * 3 + 8]; static uint16_t lu[LN];
  for (int pass = 0; pass < 2; pass++) {
#ifdef TSN2_X86
    tsn2_avx2_ok = pass ? 0 : -1;
#else
    if (pass) break;
#endif
    for (int sh = 0; sh < 4; sh++) {
      // one-byte: ASCII with high bytes every so often (none at all when sh == 0)
      for (size_t i = 0; i < LN; i++) { lb[i] = (uint8_t)('a' + rnd(26)); if (sh && rnd(97 * sh) == 0) lb[i] = (uint8_t)(0x80 + rnd(0x80)); }
      size_t hi = 0; for (size_t i = 0; i < LN; i++) hi += lb[i] >> 7;
      TsnStr2 *s1 = tsn2_str1((const char *)lb, LN);
      CHECK(tsn2_enc_len(s1, 0) == LN + hi, "long byteLength 1 (sh %d)", sh);
      for (uint32_t i = 0; i < LN; i++) lu[i] = lb[i];
      size_t e1 = ref_encode(lu, LN, lo1);
      CHECK(tsn2_encode(s1, 0, lo2, e1) == e1 && !memcmp(lo1, lo2, e1), "long encode 1 (sh %d)", sh);
      // search: a needle from near the end, a miss, and a needle cut short by the end
      uint32_t at = LN - 1000 + rnd(900), m = 2 + rnd(30);
      TsnStr2 *nd = tsn2_str1((const char *)lb + at, m);
      CHECK(tsn2_str_find(s1, nd, 0) == ref_find(lu, LN, lu + at, m, 0), "long find 1 (sh %d)", sh);
      CHECK(tsn2_str_find(s1, tsn2_cstr1("zz{q"), rnd(100)) == -1, "long miss 1");
      uint32_t fr = rnd(1000);
      CHECK(tsn2_str_find(s1, tsn2_str1((const char *)lb + LN - 7, 7), fr) == ref_find(lu, LN, lu + LN - 7, 7, fr), "long find at end");
      // two-byte: mostly ASCII, CJK, Latin-1, pairs, lone surrogates (sh 0: no surrogates)
      for (size_t i = 0; i < LN; i++) {
        uint32_t r = rnd(1000);
        lu[i] = r < 700 ? (uint16_t)('a' + rnd(26)) : r < 900 ? (uint16_t)(0x4E00 + rnd(0x1000)) : r < 960 ? (uint16_t)(0x80 + rnd(0x780))
              : !sh ? (uint16_t)(0xE000 + rnd(0x1000)) : r < 990 && i + 1 < LN ? (uint16_t)(0xD800 + rnd(0x400)) : (uint16_t)(0xD800 + rnd(0x800));
        if (lu[i] >= 0xD800 && lu[i] <= 0xDBFF && i + 1 < LN && r < 990) lu[++i] = (uint16_t)(0xDC00 + rnd(0x400));
      }
      if (sh == 3) for (size_t i = 0; i < LN; i++) if (lu[i] >= 0xD800 && lu[i] <= 0xDFFF) lu[i] = (uint16_t)(i & 1 ? 0xDC00 : 0xD800);   // lone runs, pairs across every block edge
      TsnStr2 *s2 = tsn2_str16(lu, LN);
      size_t e2 = ref_encode(lu, LN, lo1);
      CHECK(tsn2_enc_len(s2, 0) == e2, "long byteLength 2 (sh %d): %zu vs %zu", sh, tsn2_enc_len(s2, 0), e2);
      memset(lo2, 0xEE, sizeof lo2);
      CHECK(tsn2_encode(s2, 0, lo2, e2) == e2 && !memcmp(lo1, lo2, e2) && lo2[e2] == 0xEE, "long encode 2 (sh %d)", sh);
      for (int t = 0; t < 4; t++) {   // two-byte search: needles from near the end (some altered), one-unit needles, a miss
        uint32_t at2 = LN - 2000 + rnd(1900), m2 = 1 + rnd(t ? 30 : 1), fr2 = rnd(3000);
        uint16_t nd2[32]; memcpy(nd2, lu + at2, 2 * m2); if (t == 3) nd2[m2 - 1] ^= 1;
        CHECK(tsn2_str_find(s2, tsn2_str16(nd2, m2), fr2) == ref_find(lu, LN, nd2, m2, fr2), "long find 2 (sh %d, t %d)", sh, t);
      }
      CHECK(tsn2_str_find(s2, tsn2_cstr1("zz{q"), rnd(100)) == -1, "long miss 2");
      uint32_t a = rnd(1000), b = LN - rnd(1000);
      TsnStr2 *q = tsn2_str_part(s2, a, b);
      size_t e3 = ref_encode(lu + a, b - a, lo1);
      CHECK(tsn2_enc_len(q, 0) == e3 && tsn2_encode(q, 0, lo2, e3) == e3 && !memcmp(lo1, lo2, e3), "long part 2 (sh %d)", sh);
      size_t cap = e3 - rnd(5000); uint32_t rd = 0; size_t g = tsn2_encode_utf8(q, lo2, cap, &rd);
      CHECK(g <= cap && ref_encode(lu + a, rd, lo1) == g && !memcmp(lo1, lo2, g) && cap - g < 4, "long encodeInto 2 (sh %d)", sh);
    }
  }
  printf(fails ? "FAIL %d\n" : "ok\n", fails);
  return 0;
}
