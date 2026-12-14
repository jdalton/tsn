// tsn2_hash.h — message digests and randomness for v2's node:crypto (lib/node/crypto.ts): MD5, SHA-1, SHA-224, SHA-256,
// SHA-384, SHA-512 (portable C, plus x86 SHA extensions for SHA-1 / SHA-256 when the CPU has them), ported from v1's rt/tsn_hash.h.
// Included by tsn2_bytes.h's includer (tsn2_node.h). The natives never allocate: the hash state lives in the bytes of a Uint8Array
// the TypeScript side created (size __tsn2_hash_ctx_size()), and digests are written into a Buffer it passes in, so there is no
// GC pointer held across an allocation here.
#ifndef TSN2_HASH_H
#define TSN2_HASH_H
#ifndef __APPLE__
#include <sys/syscall.h>
#endif
#include <stdint.h>
#include <string.h>
#if defined(__x86_64__) && (defined(__GNUC__) || defined(__clang__))
#if TSN2_RT_UNIT
#include <immintrin.h>
#endif
#include <cpuid.h>
#define TSN2_HASH_X86 1
#endif

enum { TSN2_HASH_MD5 = 0, TSN2_HASH_SHA1 = 1, TSN2_HASH_SHA256 = 2, TSN2_HASH_SHA224 = 3, TSN2_HASH_SHA512 = 4, TSN2_HASH_SHA384 = 5 };
typedef struct {
  uint32_t algo, buflen;          // buflen: bytes waiting in buf (< block size)
  uint64_t total_lo, total_hi;    // message length in bytes (128 bits: SHA-384/512 encode a 128-bit bit count)
  union { uint32_t w[8]; uint64_t q[8]; } h;
  uint8_t buf[128];
  uint32_t done;                  // digest taken
} TsnHash2Ctx;

static const uint32_t tsn2_sha256_k[64] = {
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
};
static const uint64_t tsn2_sha512_k[80] = {
  0x428a2f98d728ae22ull, 0x7137449123ef65cdull, 0xb5c0fbcfec4d3b2full, 0xe9b5dba58189dbbcull, 0x3956c25bf348b538ull,
  0x59f111f1b605d019ull, 0x923f82a4af194f9bull, 0xab1c5ed5da6d8118ull, 0xd807aa98a3030242ull, 0x12835b0145706fbeull,
  0x243185be4ee4b28cull, 0x550c7dc3d5ffb4e2ull, 0x72be5d74f27b896full, 0x80deb1fe3b1696b1ull, 0x9bdc06a725c71235ull,
  0xc19bf174cf692694ull, 0xe49b69c19ef14ad2ull, 0xefbe4786384f25e3ull, 0x0fc19dc68b8cd5b5ull, 0x240ca1cc77ac9c65ull,
  0x2de92c6f592b0275ull, 0x4a7484aa6ea6e483ull, 0x5cb0a9dcbd41fbd4ull, 0x76f988da831153b5ull, 0x983e5152ee66dfabull,
  0xa831c66d2db43210ull, 0xb00327c898fb213full, 0xbf597fc7beef0ee4ull, 0xc6e00bf33da88fc2ull, 0xd5a79147930aa725ull,
  0x06ca6351e003826full, 0x142929670a0e6e70ull, 0x27b70a8546d22ffcull, 0x2e1b21385c26c926ull, 0x4d2c6dfc5ac42aedull,
  0x53380d139d95b3dfull, 0x650a73548baf63deull, 0x766a0abb3c77b2a8ull, 0x81c2c92e47edaee6ull, 0x92722c851482353bull,
  0xa2bfe8a14cf10364ull, 0xa81a664bbc423001ull, 0xc24b8b70d0f89791ull, 0xc76c51a30654be30ull, 0xd192e819d6ef5218ull,
  0xd69906245565a910ull, 0xf40e35855771202aull, 0x106aa07032bbd1b8ull, 0x19a4c116b8d2d0c8ull, 0x1e376c085141ab53ull,
  0x2748774cdf8eeb99ull, 0x34b0bcb5e19b48a8ull, 0x391c0cb3c5c95a63ull, 0x4ed8aa4ae3418acbull, 0x5b9cca4f7763e373ull,
  0x682e6ff3d6b2b8a3ull, 0x748f82ee5defb2fcull, 0x78a5636f43172f60ull, 0x84c87814a1f0ab72ull, 0x8cc702081a6439ecull,
  0x90befffa23631e28ull, 0xa4506cebde82bde9ull, 0xbef9a3f7b2c67915ull, 0xc67178f2e372532bull, 0xca273eceea26619cull,
  0xd186b8c721c0c207ull, 0xeada7dd6cde0eb1eull, 0xf57d4f7fee6ed178ull, 0x06f067aa72176fbaull, 0x0a637dc5a2c898a6ull,
  0x113f9804bef90daeull, 0x1b710b35131c471bull, 0x28db77f523047d84ull, 0x32caab7b40c72493ull, 0x3c9ebe0a15c9bebcull,
  0x431d67c49c100d4cull, 0x4cc5d4becb3e42b6ull, 0x597f299cfc657e2aull, 0x5fcb6fab3ad6faecull, 0x6c44198c4a475817ull,
};

static inline uint32_t tsn2_h_rol(uint32_t x, int n) { return (x << n) | (x >> (32 - n)); }
static inline uint32_t tsn2_h_ror(uint32_t x, int n) { return (x >> n) | (x << (32 - n)); }
static inline uint64_t tsn2_h_ror64(uint64_t x, int n) { return (x >> n) | (x << (64 - n)); }
static inline uint32_t tsn2_h_le32(const uint8_t *p) { uint32_t v; memcpy(&v, p, 4); return v; }  // x86 / little-endian targets only (as the rest of the runtime)
static inline uint32_t tsn2_h_be32(const uint8_t *p) { return __builtin_bswap32(tsn2_h_le32(p)); }
static inline uint64_t tsn2_h_be64(const uint8_t *p) { uint64_t v; memcpy(&v, p, 8); return __builtin_bswap64(v); }

// ---- MD5 (RFC 1321) ----
// Written out round by round (as in OpenSSL's md5_dgst.c): G is computed as two additions of disjoint terms, which shortens the dependency chain.
#define TSN2_MD5_F(x, y, z) ((z) ^ ((x) & ((y) ^ (z))))
#define TSN2_MD5_H(x, y, z) ((x) ^ (y) ^ (z))
#define TSN2_MD5_I(x, y, z) ((y) ^ ((x) | ~(z)))
#define TSN2_MD5_R0(a, b, c, d, k, s, t) { a += m[k] + (t) + TSN2_MD5_F(b, c, d); a = tsn2_h_rol(a, s) + b; }
#define TSN2_MD5_R1(a, b, c, d, k, s, t) { a += m[k] + (t) + ((~(d)) & (c)); a += (d) & (b); a = tsn2_h_rol(a, s) + b; }
#define TSN2_MD5_R2(a, b, c, d, k, s, t) { a += m[k] + (t) + TSN2_MD5_H(b, c, d); a = tsn2_h_rol(a, s) + b; }
#define TSN2_MD5_R3(a, b, c, d, k, s, t) { a += m[k] + (t) + TSN2_MD5_I(b, c, d); a = tsn2_h_rol(a, s) + b; }
TSN2_FN void tsn2_md5_blocks(uint32_t *st, const uint8_t *p, size_t n) {
  uint32_t a = st[0], b = st[1], c = st[2], d = st[3];
  for (; n; n--, p += 64) {
    uint32_t m[16];
    for (int i = 0; i < 16; i++) m[i] = tsn2_h_le32(p + 4 * i);
    uint32_t a0 = a, b0 = b, c0 = c, d0 = d;
    TSN2_MD5_R0(a, b, c, d, 0, 7, 0xd76aa478) TSN2_MD5_R0(d, a, b, c, 1, 12, 0xe8c7b756) TSN2_MD5_R0(c, d, a, b, 2, 17, 0x242070db) TSN2_MD5_R0(b, c, d, a, 3, 22, 0xc1bdceee)
    TSN2_MD5_R0(a, b, c, d, 4, 7, 0xf57c0faf) TSN2_MD5_R0(d, a, b, c, 5, 12, 0x4787c62a) TSN2_MD5_R0(c, d, a, b, 6, 17, 0xa8304613) TSN2_MD5_R0(b, c, d, a, 7, 22, 0xfd469501)
    TSN2_MD5_R0(a, b, c, d, 8, 7, 0x698098d8) TSN2_MD5_R0(d, a, b, c, 9, 12, 0x8b44f7af) TSN2_MD5_R0(c, d, a, b, 10, 17, 0xffff5bb1) TSN2_MD5_R0(b, c, d, a, 11, 22, 0x895cd7be)
    TSN2_MD5_R0(a, b, c, d, 12, 7, 0x6b901122) TSN2_MD5_R0(d, a, b, c, 13, 12, 0xfd987193) TSN2_MD5_R0(c, d, a, b, 14, 17, 0xa679438e) TSN2_MD5_R0(b, c, d, a, 15, 22, 0x49b40821)
    TSN2_MD5_R1(a, b, c, d, 1, 5, 0xf61e2562) TSN2_MD5_R1(d, a, b, c, 6, 9, 0xc040b340) TSN2_MD5_R1(c, d, a, b, 11, 14, 0x265e5a51) TSN2_MD5_R1(b, c, d, a, 0, 20, 0xe9b6c7aa)
    TSN2_MD5_R1(a, b, c, d, 5, 5, 0xd62f105d) TSN2_MD5_R1(d, a, b, c, 10, 9, 0x02441453) TSN2_MD5_R1(c, d, a, b, 15, 14, 0xd8a1e681) TSN2_MD5_R1(b, c, d, a, 4, 20, 0xe7d3fbc8)
    TSN2_MD5_R1(a, b, c, d, 9, 5, 0x21e1cde6) TSN2_MD5_R1(d, a, b, c, 14, 9, 0xc33707d6) TSN2_MD5_R1(c, d, a, b, 3, 14, 0xf4d50d87) TSN2_MD5_R1(b, c, d, a, 8, 20, 0x455a14ed)
    TSN2_MD5_R1(a, b, c, d, 13, 5, 0xa9e3e905) TSN2_MD5_R1(d, a, b, c, 2, 9, 0xfcefa3f8) TSN2_MD5_R1(c, d, a, b, 7, 14, 0x676f02d9) TSN2_MD5_R1(b, c, d, a, 12, 20, 0x8d2a4c8a)
    TSN2_MD5_R2(a, b, c, d, 5, 4, 0xfffa3942) TSN2_MD5_R2(d, a, b, c, 8, 11, 0x8771f681) TSN2_MD5_R2(c, d, a, b, 11, 16, 0x6d9d6122) TSN2_MD5_R2(b, c, d, a, 14, 23, 0xfde5380c)
    TSN2_MD5_R2(a, b, c, d, 1, 4, 0xa4beea44) TSN2_MD5_R2(d, a, b, c, 4, 11, 0x4bdecfa9) TSN2_MD5_R2(c, d, a, b, 7, 16, 0xf6bb4b60) TSN2_MD5_R2(b, c, d, a, 10, 23, 0xbebfbc70)
    TSN2_MD5_R2(a, b, c, d, 13, 4, 0x289b7ec6) TSN2_MD5_R2(d, a, b, c, 0, 11, 0xeaa127fa) TSN2_MD5_R2(c, d, a, b, 3, 16, 0xd4ef3085) TSN2_MD5_R2(b, c, d, a, 6, 23, 0x04881d05)
    TSN2_MD5_R2(a, b, c, d, 9, 4, 0xd9d4d039) TSN2_MD5_R2(d, a, b, c, 12, 11, 0xe6db99e5) TSN2_MD5_R2(c, d, a, b, 15, 16, 0x1fa27cf8) TSN2_MD5_R2(b, c, d, a, 2, 23, 0xc4ac5665)
    TSN2_MD5_R3(a, b, c, d, 0, 6, 0xf4292244) TSN2_MD5_R3(d, a, b, c, 7, 10, 0x432aff97) TSN2_MD5_R3(c, d, a, b, 14, 15, 0xab9423a7) TSN2_MD5_R3(b, c, d, a, 5, 21, 0xfc93a039)
    TSN2_MD5_R3(a, b, c, d, 12, 6, 0x655b59c3) TSN2_MD5_R3(d, a, b, c, 3, 10, 0x8f0ccc92) TSN2_MD5_R3(c, d, a, b, 10, 15, 0xffeff47d) TSN2_MD5_R3(b, c, d, a, 1, 21, 0x85845dd1)
    TSN2_MD5_R3(a, b, c, d, 8, 6, 0x6fa87e4f) TSN2_MD5_R3(d, a, b, c, 15, 10, 0xfe2ce6e0) TSN2_MD5_R3(c, d, a, b, 6, 15, 0xa3014314) TSN2_MD5_R3(b, c, d, a, 13, 21, 0x4e0811a1)
    TSN2_MD5_R3(a, b, c, d, 4, 6, 0xf7537e82) TSN2_MD5_R3(d, a, b, c, 11, 10, 0xbd3af235) TSN2_MD5_R3(c, d, a, b, 2, 15, 0x2ad7d2bb) TSN2_MD5_R3(b, c, d, a, 9, 21, 0xeb86d391)
    a += a0; b += b0; c += c0; d += d0;
  }
  st[0] = a; st[1] = b; st[2] = c; st[3] = d;
}

// ---- SHA-1 (FIPS 180-4) ----
TSN2_FN void tsn2_sha1_blocks_c(uint32_t *st, const uint8_t *p, size_t n) {
  for (; n; n--, p += 64) {
    uint32_t w[80];
    for (int i = 0; i < 16; i++) w[i] = tsn2_h_be32(p + 4 * i);
    for (int i = 16; i < 80; i++) w[i] = tsn2_h_rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    uint32_t a = st[0], b = st[1], c = st[2], d = st[3], e = st[4];
#pragma GCC unroll 80
    for (int i = 0; i < 80; i++) {
      uint32_t f, k;
      if (i < 20) { f = d ^ (b & (c ^ d)); k = 0x5a827999; }
      else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
      else if (i < 60) { f = (b & c) | (d & (b | c)); k = 0x8f1bbcdc; }
      else { f = b ^ c ^ d; k = 0xca62c1d6; }
      uint32_t t = tsn2_h_rol(a, 5) + f + e + k + w[i];
      e = d; d = c; c = tsn2_h_rol(b, 30); b = a; a = t;
    }
    st[0] += a; st[1] += b; st[2] += c; st[3] += d; st[4] += e;
  }
}

// ---- SHA-256 / SHA-224 ----
TSN2_FN void tsn2_sha256_blocks_c(uint32_t *st, const uint8_t *p, size_t n) {
  for (; n; n--, p += 64) {
    uint32_t w[64];
    for (int i = 0; i < 16; i++) w[i] = tsn2_h_be32(p + 4 * i);
    for (int i = 16; i < 64; i++) {
      uint32_t s0 = tsn2_h_ror(w[i - 15], 7) ^ tsn2_h_ror(w[i - 15], 18) ^ (w[i - 15] >> 3);
      uint32_t s1 = tsn2_h_ror(w[i - 2], 17) ^ tsn2_h_ror(w[i - 2], 19) ^ (w[i - 2] >> 10);
      w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }
    uint32_t a = st[0], b = st[1], c = st[2], d = st[3], e = st[4], f = st[5], g = st[6], h = st[7];
#pragma GCC unroll 64
    for (int i = 0; i < 64; i++) {
      uint32_t t1 = h + (tsn2_h_ror(e, 6) ^ tsn2_h_ror(e, 11) ^ tsn2_h_ror(e, 25)) + (g ^ (e & (f ^ g))) + tsn2_sha256_k[i] + w[i];
      uint32_t t2 = (tsn2_h_ror(a, 2) ^ tsn2_h_ror(a, 13) ^ tsn2_h_ror(a, 22)) + ((a & b) | (c & (a | b)));
      h = g; g = f; f = e; e = d + t1; d = c; c = b; b = a; a = t1 + t2;
    }
    st[0] += a; st[1] += b; st[2] += c; st[3] += d; st[4] += e; st[5] += f; st[6] += g; st[7] += h;
  }
}

// ---- SHA-512 / SHA-384 ----
TSN2_FN void tsn2_sha512_blocks(uint64_t *st, const uint8_t *p, size_t n) {
  for (; n; n--, p += 128) {
    uint64_t w[80];
    for (int i = 0; i < 16; i++) w[i] = tsn2_h_be64(p + 8 * i);
    for (int i = 16; i < 80; i++) {
      uint64_t s0 = tsn2_h_ror64(w[i - 15], 1) ^ tsn2_h_ror64(w[i - 15], 8) ^ (w[i - 15] >> 7);
      uint64_t s1 = tsn2_h_ror64(w[i - 2], 19) ^ tsn2_h_ror64(w[i - 2], 61) ^ (w[i - 2] >> 6);
      w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }
    uint64_t a = st[0], b = st[1], c = st[2], d = st[3], e = st[4], f = st[5], g = st[6], h = st[7];
    for (int i = 0; i < 80; i++) {
      uint64_t t1 = h + (tsn2_h_ror64(e, 14) ^ tsn2_h_ror64(e, 18) ^ tsn2_h_ror64(e, 41)) + (g ^ (e & (f ^ g))) + tsn2_sha512_k[i] + w[i];
      uint64_t t2 = (tsn2_h_ror64(a, 28) ^ tsn2_h_ror64(a, 34) ^ tsn2_h_ror64(a, 39)) + ((a & b) | (c & (a | b)));
      h = g; g = f; f = e; e = d + t1; d = c; c = b; b = a; a = t1 + t2;
    }
    st[0] += a; st[1] += b; st[2] += c; st[3] += d; st[4] += e; st[5] += f; st[6] += g; st[7] += h;
  }
}

#ifdef TSN2_HASH_X86
#if TSN2_RT_UNIT
// SHA-NI kernels (the instruction sequences of Intel's reference code, written as loops over the 4-round groups; the
// compiler unrolls them fully so the message registers stay in registers).
__attribute__((target("sha,sse4.1,ssse3")))
TSN2_FN void tsn2_sha256_blocks_ni(uint32_t *st, const uint8_t *p, size_t n) {
  const __m128i mask = _mm_set_epi64x(0x0c0d0e0f08090a0bULL, 0x0405060700010203ULL);
  __m128i tmp = _mm_loadu_si128((const __m128i *)&st[0]);
  __m128i s1 = _mm_loadu_si128((const __m128i *)&st[4]);
  tmp = _mm_shuffle_epi32(tmp, 0xB1);          // CDAB
  s1 = _mm_shuffle_epi32(s1, 0x1B);            // EFGH
  __m128i s0 = _mm_alignr_epi8(tmp, s1, 8);    // ABEF
  s1 = _mm_blend_epi16(s1, tmp, 0xF0);         // CDGH
  for (; n; n--, p += 64) {
    __m128i abef = s0, cdgh = s1, m[4];
#pragma GCC unroll 16
    for (int g = 0; g < 16; g++) {
      if (g < 4) m[g] = _mm_shuffle_epi8(_mm_loadu_si128((const __m128i *)(p + 16 * g)), mask);
      __m128i cur = m[g & 3];
      __m128i msg = _mm_add_epi32(cur, _mm_loadu_si128((const __m128i *)&tsn2_sha256_k[4 * g]));
      s1 = _mm_sha256rnds2_epu32(s1, s0, msg);
      if (g >= 3 && g <= 14) {
        __m128i t = _mm_alignr_epi8(cur, m[(g + 3) & 3], 4);
        m[(g + 1) & 3] = _mm_sha256msg2_epu32(_mm_add_epi32(m[(g + 1) & 3], t), cur);
      }
      msg = _mm_shuffle_epi32(msg, 0x0E);
      s0 = _mm_sha256rnds2_epu32(s0, s1, msg);
      if (g >= 1 && g <= 12) m[(g + 3) & 3] = _mm_sha256msg1_epu32(m[(g + 3) & 3], cur);
    }
    s0 = _mm_add_epi32(s0, abef);
    s1 = _mm_add_epi32(s1, cdgh);
  }
  tmp = _mm_shuffle_epi32(s0, 0x1B);           // FEBA
  s1 = _mm_shuffle_epi32(s1, 0xB1);            // DCHG
  s0 = _mm_blend_epi16(tmp, s1, 0xF0);         // DCBA
  s1 = _mm_alignr_epi8(s1, tmp, 8);            // ABEF
  _mm_storeu_si128((__m128i *)&st[0], s0);
  _mm_storeu_si128((__m128i *)&st[4], s1);
}

__attribute__((target("sha,sse4.1,ssse3")))
TSN2_FN void tsn2_sha1_blocks_ni(uint32_t *st, const uint8_t *p, size_t n) {
  const __m128i mask = _mm_set_epi64x(0x0001020304050607ULL, 0x08090a0b0c0d0e0fULL);
  __m128i abcd = _mm_shuffle_epi32(_mm_loadu_si128((const __m128i *)st), 0x1B);
  __m128i e0 = _mm_set_epi32((int)st[4], 0, 0, 0);
  for (; n; n--, p += 64) {
    __m128i abcd_save = abcd, e_save = e0, m[4], e[2];
    e[0] = e0;
#pragma GCC unroll 20
    for (int g = 0; g < 20; g++) {
      if (g < 4) m[g] = _mm_shuffle_epi8(_mm_loadu_si128((const __m128i *)(p + 16 * g)), mask);
      __m128i cur = m[g & 3];
      int c = g & 1;
      if (g == 0) e[0] = _mm_add_epi32(e[0], cur);
      else e[c] = _mm_sha1nexte_epu32(e[c], cur);
      e[c ^ 1] = abcd;
      if (g >= 3 && g <= 18) m[(g + 1) & 3] = _mm_sha1msg2_epu32(m[(g + 1) & 3], cur);
      switch (g / 5) {  // the round function selector must be an immediate
        case 0: abcd = _mm_sha1rnds4_epu32(abcd, e[c], 0); break;
        case 1: abcd = _mm_sha1rnds4_epu32(abcd, e[c], 1); break;
        case 2: abcd = _mm_sha1rnds4_epu32(abcd, e[c], 2); break;
        default: abcd = _mm_sha1rnds4_epu32(abcd, e[c], 3); break;
      }
      if (g >= 1 && g <= 16) m[(g + 3) & 3] = _mm_sha1msg1_epu32(m[(g + 3) & 3], cur);
      if (g >= 2 && g <= 17) m[(g + 2) & 3] = _mm_xor_si128(m[(g + 2) & 3], cur);
    }
    // after group 19 (odd) the next E value sits in e[0]
    e0 = _mm_sha1nexte_epu32(e[0], e_save);
    abcd = _mm_add_epi32(abcd, abcd_save);
  }
  abcd = _mm_shuffle_epi32(abcd, 0x1B);
  _mm_storeu_si128((__m128i *)st, abcd);
  st[4] = (uint32_t)_mm_extract_epi32(e0, 3);
}

#else
// The runtime unit supplies both kernels. Dispatch stays in the caller.
__attribute__((target("sha,sse4.1,ssse3")))
extern void tsn2_sha256_blocks_ni(uint32_t *st, const uint8_t *p, size_t n);
__attribute__((target("sha,sse4.1,ssse3")))
extern void tsn2_sha1_blocks_ni(uint32_t *st, const uint8_t *p, size_t n);
#endif

// 1 = the CPU has the SHA extensions (CPUID leaf 7, EBX bit 29) and SSE4.1; 0 = no; -1 = not asked yet. TSN2_HASH_NO_SHANI=1 forces the C code (tests).
TSN2_VAR int tsn2_hash_shani TSN2_I(= -1);
TSN2_FN int tsn2_hash_has_shani(void) {
  if (tsn2_hash_shani < 0) {
    unsigned a, b, c, d; int ok = 0;
    if (__get_cpuid_count(7, 0, &a, &b, &c, &d) && (b & (1u << 29))) { unsigned a1, b1, c1, d1; if (__get_cpuid(1, &a1, &b1, &c1, &d1) && (c1 & (1u << 19)) && (c1 & (1u << 9))) ok = 1; }
    const char *e = getenv("TSN2_HASH_NO_SHANI"); if (e && *e == '1') ok = 0;
    tsn2_hash_shani = ok;
  }
  return tsn2_hash_shani;
}
#endif

TSN2_FN void tsn2_sha1_blocks(uint32_t *st, const uint8_t *p, size_t n) {
#ifdef TSN2_HASH_X86
  if (tsn2_hash_has_shani()) { tsn2_sha1_blocks_ni(st, p, n); return; }
#endif
  tsn2_sha1_blocks_c(st, p, n);
}
TSN2_FN void tsn2_sha256_blocks(uint32_t *st, const uint8_t *p, size_t n) {
#ifdef TSN2_HASH_X86
  if (tsn2_hash_has_shani()) { tsn2_sha256_blocks_ni(st, p, n); return; }
#endif
  tsn2_sha256_blocks_c(st, p, n);
}

static inline size_t tsn2_hash_block(uint32_t algo) { return algo >= TSN2_HASH_SHA512 ? 128 : 64; }
TSN2_FNS size_t tsn2_hash_outlen(uint32_t algo) {
  static const uint8_t len[] = { 16, 20, 32, 28, 64, 48 };
  return len[algo];
}
TSN2_FN void tsn2_hash_blocks(TsnHash2Ctx *c, const uint8_t *p, size_t n) {
  switch (c->algo) {
    case TSN2_HASH_MD5: tsn2_md5_blocks(c->h.w, p, n); break;
    case TSN2_HASH_SHA1: tsn2_sha1_blocks(c->h.w, p, n); break;
    case TSN2_HASH_SHA256: case TSN2_HASH_SHA224: tsn2_sha256_blocks(c->h.w, p, n); break;
    default: tsn2_sha512_blocks(c->h.q, p, n); break;
  }
}
TSN2_FNS void tsn2_hash_init(TsnHash2Ctx *c, uint32_t algo) {
  memset(c, 0, sizeof *c); c->algo = algo;
  static const uint32_t md5[4] = { 0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476 };
  static const uint32_t sha1[5] = { 0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0 };
  static const uint32_t sha256[8] = { 0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19 };
  static const uint32_t sha224[8] = { 0xc1059ed8, 0x367cd507, 0x3070dd17, 0xf70e5939, 0xffc00b31, 0x68581511, 0x64f98fa7, 0xbefa4fa4 };
  static const uint64_t sha512[8] = { 0x6a09e667f3bcc908ull, 0xbb67ae8584caa73bull, 0x3c6ef372fe94f82bull, 0xa54ff53a5f1d36f1ull,
    0x510e527fade682d1ull, 0x9b05688c2b3e6c1full, 0x1f83d9abfb41bd6bull, 0x5be0cd19137e2179ull };
  static const uint64_t sha384[8] = { 0xcbbb9d5dc1059ed8ull, 0x629a292a367cd507ull, 0x9159015a3070dd17ull, 0x152fecd8f70e5939ull,
    0x67332667ffc00b31ull, 0x8eb44a8768581511ull, 0xdb0c2e0d64f98fa7ull, 0x47b5481dbefa4fa4ull };
  switch (algo) {
    case TSN2_HASH_MD5: memcpy(c->h.w, md5, sizeof md5); break;
    case TSN2_HASH_SHA1: memcpy(c->h.w, sha1, sizeof sha1); break;
    case TSN2_HASH_SHA256: memcpy(c->h.w, sha256, sizeof sha256); break;
    case TSN2_HASH_SHA224: memcpy(c->h.w, sha224, sizeof sha224); break;
    case TSN2_HASH_SHA512: memcpy(c->h.q, sha512, sizeof sha512); break;
    default: memcpy(c->h.q, sha384, sizeof sha384); break;
  }
}
TSN2_FN void tsn2_hash_feed(TsnHash2Ctx *c, const uint8_t *p, size_t n) {
  size_t bl = tsn2_hash_block(c->algo);
  uint64_t lo = c->total_lo + n; if (lo < c->total_lo) c->total_hi++; c->total_lo = lo;
  if (c->buflen) {
    size_t take = bl - c->buflen; if (take > n) take = n;
    memcpy(c->buf + c->buflen, p, take); c->buflen += (uint32_t)take; p += take; n -= take;
    if (c->buflen < bl) return;
    tsn2_hash_blocks(c, c->buf, 1); c->buflen = 0;
  }
  size_t whole = n / bl;
  if (whole) { tsn2_hash_blocks(c, p, whole); p += whole * bl; n -= whole * bl; }
  if (n) { memcpy(c->buf, p, n); c->buflen = (uint32_t)n; }
}
TSN2_FN void tsn2_hash_final(TsnHash2Ctx *c, uint8_t *out) {
  size_t bl = tsn2_hash_block(c->algo), lenbytes = bl == 128 ? 16 : 8;
  uint64_t lo = c->total_lo, hi = c->total_hi;
  uint64_t bits_lo = lo << 3, bits_hi = (hi << 3) | (lo >> 61);
  uint8_t pad[256]; size_t padn = bl - c->buflen; if (padn < lenbytes + 1) padn += bl;
  memset(pad, 0, padn); pad[0] = 0x80;
  if (c->algo == TSN2_HASH_MD5) { for (int i = 0; i < 8; i++) pad[padn - 8 + i] = (uint8_t)(bits_lo >> (8 * i)); }
  else {
    for (int i = 0; i < 8; i++) pad[padn - 1 - i] = (uint8_t)(bits_lo >> (8 * i));
    if (lenbytes == 16) for (int i = 0; i < 8; i++) pad[padn - 9 - i] = (uint8_t)(bits_hi >> (8 * i));
  }
  tsn2_hash_feed(c, pad, padn);
  size_t ol = tsn2_hash_outlen(c->algo);
  if (c->algo == TSN2_HASH_MD5) memcpy(out, c->h.w, 16);
  else if (c->algo >= TSN2_HASH_SHA512) { for (size_t i = 0; i < ol / 8; i++) { uint64_t v = __builtin_bswap64(c->h.q[i]); memcpy(out + 8 * i, &v, 8); } }
  else { for (size_t i = 0; i < ol / 4; i++) { uint32_t v = __builtin_bswap32(c->h.w[i]); memcpy(out + 4 * i, &v, 4); } }
}

// ---- natives for lib/node/crypto.ts ----

// ---- natives ----
// The bytes of a view as a pointer + length (any typed array / Buffer / DataView).
static inline bool tsn2_hash_view(TsnV v, uint8_t **p, size_t *n) {
  if (!tsn2_is_bytes(v)) return false;
  TsnTA2 *t = tsn2_ta(v); *p = tsn2_ta_ptr(t); *n = tsn2_ta_bytes(t); return true;
}
TSN2_FN TsnV __tsn2_hash_ctx_size(void) { return tsn2_num((double)sizeof(TsnHash2Ctx)); }
// Out length of an algorithm id (TSN2_HASH_*; crypto.ts maps the names).
TSN2_FN TsnV __tsn2_hash_outlen(TsnV algo) { return tsn2_num((double)tsn2_hash_outlen((uint32_t)tsn2_node_int(algo))); }
// The context is copied in and out of the view's bytes so their alignment does not matter.
TSN2_FN TsnV __tsn2_hash_init(TsnV ctx, TsnV algo) {
  uint8_t *p; size_t n; if (!tsn2_hash_view(ctx, &p, &n) || n < sizeof(TsnHash2Ctx)) return tsn2_unsup("crypto hash context");
  TsnHash2Ctx c; tsn2_hash_init(&c, (uint32_t)tsn2_node_int(algo)); memcpy(p, &c, sizeof c); return TSN2_UNDEF;
}
TSN2_FN TsnV __tsn2_hash_update(TsnV ctx, TsnV data) {
  uint8_t *p, *d; size_t n, dn;
  if (!tsn2_hash_view(ctx, &p, &n) || !tsn2_hash_view(data, &d, &dn)) return tsn2_unsup("crypto hash update of a non-view");
  TsnHash2Ctx c; memcpy(&c, p, sizeof c); tsn2_hash_feed(&c, d, dn); memcpy(p, &c, sizeof c); return TSN2_UNDEF;
}
// Finish into out (a view of exactly the digest length).
TSN2_FN TsnV __tsn2_hash_final(TsnV ctx, TsnV out) {
  uint8_t *p, *o; size_t n, on;
  if (!tsn2_hash_view(ctx, &p, &n) || !tsn2_hash_view(out, &o, &on)) return tsn2_unsup("crypto hash digest into a non-view");
  TsnHash2Ctx c; memcpy(&c, p, sizeof c);
  if (on < tsn2_hash_outlen(c.algo)) return tsn2_unsup("crypto hash digest into a short buffer");
  tsn2_hash_final(&c, o); c.done = 1; memcpy(p, &c, sizeof c); return TSN2_UNDEF;
}
// Fill view[off, off + n) with bytes from the kernel's randomness source (getrandom).
TSN2_FN TsnV __tsn2_random_fill(TsnV view, TsnV offv, TsnV nv) {
  uint8_t *p; size_t len; if (!tsn2_hash_view(view, &p, &len)) return tsn2_unsup("randomFill of a non-view");
  double o = tsn2_tonum(offv), k = tsn2_tonum(nv);
  if (!(o >= 0 && k >= 0 && o + k <= (double)len)) return tsn2_unsup("randomFill out of range");
  size_t off = (size_t)o, end = off + (size_t)k;
#ifdef __APPLE__
  if (end > off) arc4random_buf(p + off, end - off);
#else
  while (off < end) { long r = syscall(SYS_getrandom, p + off, end - off, 0); if (r < 0) { if (errno == EINTR) continue; return tsn2_unsup("getrandom failing"); } off += (size_t)r; }
#endif
  return TSN2_UNDEF;
}
#endif
