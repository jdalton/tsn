// tsn2_lzma.h — minimal pure-C raw LZMA1 decoder (lc=3, lp=0, pb=2) with known output size (docs/REPORT-v2size.md §14).
//
// Zero external dependencies (no liblzma). Decodes raw LZMA1 streams produced by `xz --format=raw --lzma1=preset=6,lc=3,lp=0,pb=2`
// (or Python `lzma.compress(..., format=FORMAT_RAW, filters=[{"id": FILTER_LZMA1, ...}])`) directly into `out[0..dn]`.
#ifndef TSN2_LZMA_H
#define TSN2_LZMA_H
#include <stdbool.h>
#include <stdint.h>
#include <stddef.h>
#include <stdlib.h>

#ifdef TSN2_FN
typedef struct {
  const uint8_t *p, *e;
  uint32_t range, code;
  bool bad;
} TsnLzmaRc2;

static inline void tsn2_lzma_norm(TsnLzmaRc2 *rc) {
  if (rc->range < 0x01000000u) {
    if (rc->p >= rc->e) { rc->bad = true; return; }
    rc->range <<= 8;
    rc->code = (rc->code << 8) | *rc->p++;
  }
}

static inline uint32_t tsn2_lzma_bit(TsnLzmaRc2 *rc, uint16_t *prob) {
  tsn2_lzma_norm(rc);
  uint32_t p = *prob, bound = (rc->range >> 11) * p;
  if (rc->code < bound) {
    rc->range = bound;
    *prob = (uint16_t)(p + ((2048u - p) >> 5));
    return 0;
  }
  rc->range -= bound;
  rc->code -= bound;
  *prob = (uint16_t)(p - (p >> 5));
  return 1;
}

static inline uint32_t tsn2_lzma_tree(TsnLzmaRc2 *rc, uint16_t *probs, int bits) {
  uint32_t m = 1;
  for (int i = 0; i < bits; i++) m = (m << 1) | tsn2_lzma_bit(rc, &probs[m]);
  return m - (1u << bits);
}

static inline uint32_t tsn2_lzma_rev(TsnLzmaRc2 *rc, uint16_t *probs, int bits) {
  uint32_t m = 1, sym = 0;
  for (int i = 0; i < bits; i++) {
    uint32_t b = tsn2_lzma_bit(rc, &probs[m]);
    m = (m << 1) | b;
    sym |= b << i;
  }
  return sym;
}

typedef struct {
  uint16_t choice, choice2;
  uint16_t low[4][8], mid[4][8], high[256];
} TsnLzmaLen2;

static inline uint32_t tsn2_lzma_len(TsnLzmaRc2 *rc, TsnLzmaLen2 *lc, uint32_t ps) {
  if (!tsn2_lzma_bit(rc, &lc->choice)) return tsn2_lzma_tree(rc, lc->low[ps], 3);
  if (!tsn2_lzma_bit(rc, &lc->choice2)) return 8u + tsn2_lzma_tree(rc, lc->mid[ps], 3);
  return 16u + tsn2_lzma_tree(rc, lc->high, 8);
}

typedef struct {
  uint16_t is_match[12][4];
  uint16_t is_rep[12], is_rep_g0[12], is_rep_g1[12], is_rep_g2[12];
  uint16_t is_rep0_long[12][4];
  uint16_t pos_slot[4][64];
  uint16_t spec_pos[115];
  uint16_t align[16];
  TsnLzmaLen2 match_len, rep_len;
  uint16_t lit[8][0x300];
} TsnLzmaProbs2;

// Decode raw LZMA1 (lc=3, lp=0, pb=2) of `n` compressed bytes into `out[0..dn]`. Returns false on malformed/truncated input.
TSN2_FN bool tsn2_lzma_dec(uint8_t *out, size_t dn, const uint8_t *in, size_t n) {
  if (dn == 0) return true;
  if (n < 5 || in[0] != 0) return false;
  TsnLzmaProbs2 *pr = (TsnLzmaProbs2 *)malloc(sizeof *pr);
  if (!pr) return false;
  uint16_t *w = (uint16_t *)pr;
  for (size_t i = 0; i < sizeof *pr / sizeof(uint16_t); i++) w[i] = 1024;

  TsnLzmaRc2 rc = {
    in + 5, in + n, 0xFFFFFFFFu,
    ((uint32_t)in[1] << 24) | ((uint32_t)in[2] << 16) | ((uint32_t)in[3] << 8) | (uint32_t)in[4],
    false
  };
  uint32_t state = 0, rep0 = 1, rep1 = 1, rep2 = 1, rep3 = 1;
  size_t o = 0;

  while (o < dn) {
    uint32_t ps = (uint32_t)o & 3u;
    if (!tsn2_lzma_bit(&rc, &pr->is_match[state][ps])) {
      uint8_t prev = o ? out[o - 1] : 0;
      uint16_t *lp = pr->lit[prev >> 5];
      uint32_t m = 1;
      if (state >= 7) {
        if (rep0 > o) { rc.bad = true; break; }
        uint32_t mb = out[o - rep0];
        do {
          uint32_t mbit = (mb >> 7) & 1u;
          mb <<= 1;
          uint32_t b = tsn2_lzma_bit(&rc, &lp[((1u + mbit) << 8) + m]);
          m = (m << 1) | b;
          if (mbit != b) {
            while (m < 0x100u) m = (m << 1) | tsn2_lzma_bit(&rc, &lp[m]);
            break;
          }
        } while (m < 0x100u);
      } else {
        while (m < 0x100u) m = (m << 1) | tsn2_lzma_bit(&rc, &lp[m]);
      }
      if (rc.bad) break;
      out[o++] = (uint8_t)m;
      state = state < 4 ? 0 : (state < 10 ? state - 3 : state - 6);
      continue;
    }

    uint32_t len;
    if (tsn2_lzma_bit(&rc, &pr->is_rep[state])) {
      if (!tsn2_lzma_bit(&rc, &pr->is_rep_g0[state])) {
        if (!tsn2_lzma_bit(&rc, &pr->is_rep0_long[state][ps])) {
          if (rc.bad || rep0 > o) { rc.bad = true; break; }
          out[o] = out[o - rep0];
          o++;
          state = state < 7 ? 9 : 11;
          continue;
        }
      } else {
        uint32_t d;
        if (!tsn2_lzma_bit(&rc, &pr->is_rep_g1[state])) {
          d = rep1;
        } else {
          if (!tsn2_lzma_bit(&rc, &pr->is_rep_g2[state])) {
            d = rep2;
          } else {
            d = rep3;
            rep3 = rep2;
          }
          rep2 = rep1;
        }
        rep1 = rep0;
        rep0 = d;
      }
      len = tsn2_lzma_len(&rc, &pr->rep_len, ps) + 2u;
      state = state < 7 ? 8 : 11;
    } else {
      rep3 = rep2;
      rep2 = rep1;
      rep1 = rep0;
      uint32_t l0 = tsn2_lzma_len(&rc, &pr->match_len, ps);
      len = l0 + 2u;
      state = state < 7 ? 7 : 10;
      uint32_t slot = tsn2_lzma_tree(&rc, pr->pos_slot[l0 < 4u ? l0 : 3u], 6);
      uint32_t d;
      if (slot < 4u) {
        d = slot;
      } else {
        int nb = (int)(slot >> 1) - 1;
        d = (2u | (slot & 1u)) << nb;
        if (slot < 14u) {
          d += tsn2_lzma_rev(&rc, &pr->spec_pos[d - slot], nb);
        } else {
          for (int i = nb - 4; i > 0; i--) {
            tsn2_lzma_norm(&rc);
            rc.range >>= 1;
            if (rc.code >= rc.range) { rc.code -= rc.range; d |= 1u << (i + 3); }
          }
          d += tsn2_lzma_rev(&rc, pr->align, 4);
        }
      }
      if (d == 0xFFFFFFFFu) { rc.bad = true; break; } // unexpected EOS before dn bytes
      rep0 = d + 1u;
    }
    if (rc.bad || rep0 == 0 || rep0 > o || (size_t)len > dn - o) { rc.bad = true; break; }
    for (uint32_t k = 0; k < len; k++, o++) out[o] = out[o - rep0];
  }

  free(pr);
  return !rc.bad && o == dn;
}
#endif
#endif
