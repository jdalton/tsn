// tsn2_icuseg.h — Intl.Segmenter's segmentation (lib/node/internal/intl_segmenter.ts), only in programs whose link
// set has icuseg (they call __tsn2_icuseg_marks; src/lir_opt.rs link_set): those also link icu/'s word dictionaries.
// The rules and tables are v1's (rt/tsn_segment.h, verbatim below; Node 24's ICU 78 rules on the Unicode 17.0 table
// rt/tsn_segment_tables.h): UAX #29 plus ICU's word.txt changes; in word mode a segment holding characters that need a
// dictionary (Han, kana, Thai, Lao, Myanmar, Khmer) is cut further by icu4x's dictionary engines (tsn_icu_dict). Only
// the decoding differs: v2 strings are UTF-16 (a lone surrogate is its own code point, as in ICU).
#ifndef TSN2_ICUSEG_H
#define TSN2_ICUSEG_H
#include "tsn_segment_tables.h"

extern ptrdiff_t tsn_icu_dict(const uint32_t *cps, size_t n, uint32_t *out);
// the dictionaries icu/src/dictdata.rs reads through tsn_icu_dict_blob (all five, as Node's full ICU; v1's TSN_ICU_DICTS
// mask is not offered)
extern const unsigned char tsn_icu_dict_cj_z[], tsn_icu_dict_thai_z[], tsn_icu_dict_lao_z[], tsn_icu_dict_burmese_z[], tsn_icu_dict_khmer_z[];
extern const size_t tsn_icu_dict_cj_len, tsn_icu_dict_thai_len, tsn_icu_dict_lao_len, tsn_icu_dict_burmese_len, tsn_icu_dict_khmer_len;
// (external: defined once, in the runtime's unit of a multi-unit program)
#if TSN2_RT_UNIT
const unsigned char *tsn_icu_dict_blob(size_t i, size_t *len) {
  switch (i) {
  case 0: *len = tsn_icu_dict_cj_len; return tsn_icu_dict_cj_z;
  case 1: *len = tsn_icu_dict_thai_len; return tsn_icu_dict_thai_z;
  case 2: *len = tsn_icu_dict_lao_len; return tsn_icu_dict_lao_z;
  case 3: *len = tsn_icu_dict_burmese_len; return tsn_icu_dict_burmese_z;
  case 4: *len = tsn_icu_dict_khmer_len; return tsn_icu_dict_khmer_z;
  }
  *len = 0; return NULL;
}
#endif

enum { TSN_G_OTHER, TSN_G_CR, TSN_G_LF, TSN_G_CONTROL, TSN_G_EXTEND, TSN_G_ZWJ, TSN_G_RI, TSN_G_PREPEND, TSN_G_SPACINGMARK,
       TSN_G_L, TSN_G_V, TSN_G_T, TSN_G_LV, TSN_G_LVT };
enum { TSN_W_OTHER, TSN_W_CR, TSN_W_LF, TSN_W_NEWLINE, TSN_W_EXTEND, TSN_W_ZWJ, TSN_W_RI, TSN_W_FORMAT, TSN_W_KATAKANA,
       TSN_W_HEBREW, TSN_W_ALETTER, TSN_W_SQ, TSN_W_DQ, TSN_W_MIDNUMLET, TSN_W_MIDLETTER, TSN_W_MIDNUM, TSN_W_NUMERIC,
       TSN_W_ENL, TSN_W_WSEGSPACE,
       TSN_W_HANGUL, TSN_W_IDEO, TSN_W_HAN, TSN_W_HIRA }; // the last few are added here: Hangul syllable, ideograph (not Han), Han, hiragana
#define TSN_SEG_EP(v) (((v) >> 9) & 1)
#define TSN_SEG_INCB(v) (((v) >> 10) & 3) // 1 Linker, 2 Consonant, 3 Extend
#define TSN_SEG_DICT(v) (((v) >> 12) & 1)
#define TSN_SEG_IDEO(v) (((v) >> 14) & 1)
#define TSN_SEG_HAN(v) (((v) >> 15) & 1)
#define TSN_SEG_HIRA(v) (((v) >> 16) & 1)
#define TSN_SEG_SA(v) (((v) >> 17) & 1)

static inline uint32_t tsn2_seg_prop(uint32_t c) {
  size_t lo = 0, hi = TSN_SEG_N; // find the last one with start <= c
  while (hi - lo > 1) { size_t m = (lo + hi) / 2; if (tsn_seg_start[m] <= c) lo = m; else hi = m; }
  return tsn_seg_val[lo];
}

typedef struct { uint32_t prop; uint32_t cp; uint32_t u; } TsnSegCp2; // property, code point, code-unit position

// Grapheme: whether cp[i-1] and cp[i] join (st is the start index of the current segment).
TSN2_FN bool tsn2_seg_g_join(const TsnSegCp2 *cp, size_t st, size_t i) {
  unsigned a = cp[i - 1].prop & 15, b = cp[i].prop & 15;
  if (a == TSN_G_CR && b == TSN_G_LF) return true;
  if (a == TSN_G_CR || a == TSN_G_LF || a == TSN_G_CONTROL) return false;
  if (b == TSN_G_CR || b == TSN_G_LF || b == TSN_G_CONTROL) return false;
  if (a == TSN_G_L && (b == TSN_G_L || b == TSN_G_V || b == TSN_G_LV || b == TSN_G_LVT)) return true;
  if ((a == TSN_G_LV || a == TSN_G_V) && (b == TSN_G_V || b == TSN_G_T)) return true;
  if ((a == TSN_G_LVT || a == TSN_G_T) && b == TSN_G_T) return true;
  if (b == TSN_G_EXTEND || b == TSN_G_ZWJ || b == TSN_G_SPACINGMARK || a == TSN_G_PREPEND) return true;
  if (TSN_SEG_INCB(cp[i].prop) == 2) { // Consonant [Extend Linker]* Linker [Extend Linker]* × Consonant
    size_t j = i; bool linker = false;
    while (j > st && (TSN_SEG_INCB(cp[j - 1].prop) == 3 || TSN_SEG_INCB(cp[j - 1].prop) == 1)) { linker |= TSN_SEG_INCB(cp[j - 1].prop) == 1; j--; }
    if (linker && j > st && TSN_SEG_INCB(cp[j - 1].prop) == 2) return true;
  }
  if (a == TSN_G_ZWJ && TSN_SEG_EP(cp[i].prop)) { // ExtPict Extend* ZWJ × ExtPict
    size_t j = i - 1;
    while (j > st && (cp[j - 1].prop & 15) == TSN_G_EXTEND) j--;
    if (j > st && TSN_SEG_EP(cp[j - 1].prop)) return true;
  }
  if (a == TSN_G_RI && b == TSN_G_RI) { // ^Prepend* RI × RI
    size_t j = i - 1;
    while (j > st && (cp[j - 1].prop & 15) == TSN_G_PREPEND) j--;
    if (j == st) return true;
  }
  return false;
}

// ICU's word.txt: $Extend has Han removed; $ALetterPlus = [$ALetter - $dictionaryCJK [$ComplexContext - $Extend - $Control]].
static inline unsigned tsn2_seg_wcls(unsigned v) {
  if ((v >> 13) & 1) return TSN_W_HANGUL;
  if (TSN_SEG_HAN(v)) return TSN_W_HAN;
  if (TSN_SEG_HIRA(v)) return TSN_W_HIRA;
  unsigned w = (v >> 4) & 31;
  if (w == TSN_W_KATAKANA) return w;
  if (TSN_SEG_SA(v) && w != TSN_W_EXTEND && (v & 15) != TSN_G_CONTROL) return TSN_W_ALETTER;
  if (w == TSN_W_OTHER && TSN_SEG_IDEO(v)) return TSN_W_IDEO;
  return w;
}
#define TSN_W_EXFM(w) ((w) == TSN_W_EXTEND || (w) == TSN_W_FORMAT || (w) == TSN_W_ZWJ)
#define TSN_W_AH(w) ((w) == TSN_W_ALETTER || (w) == TSN_W_HEBREW)
#define TSN_W_MIDL(w) ((w) == TSN_W_MIDLETTER || (w) == TSN_W_MIDNUMLET || (w) == TSN_W_SQ)
#define TSN_W_MIDN(w) ((w) == TSN_W_MIDNUM || (w) == TSN_W_MIDNUMLET || (w) == TSN_W_SQ)
#define TSN_W_KK(w) ((w) == TSN_W_HAN || (w) == TSN_W_HIRA || (w) == TSN_W_KATAKANA)

// Word: whether cp[i-1] and cp[i] join. w[] is each code point's class (tsn2_seg_wcls), n is the number of code points.
TSN2_FN bool tsn2_seg_w_join(const unsigned char *w, const TsnSegCp2 *cp, size_t n, size_t st, size_t i) {
  unsigned a = w[i - 1], b = w[i];
  if (a == TSN_W_CR && b == TSN_W_LF) return true;
  if (a == TSN_W_CR || a == TSN_W_LF || a == TSN_W_NEWLINE) return false;
  if (b == TSN_W_CR || b == TSN_W_LF || b == TSN_W_NEWLINE) return false;
  if (a == TSN_W_ZWJ && TSN_SEG_EP(cp[i].prop)) return true;
  if (a == TSN_W_WSEGSPACE && b == TSN_W_WSEGSPACE) return true;
  if (TSN_W_EXFM(b)) return true;
  if (TSN_W_KK(a) && TSN_W_KK(b)) return true; // $KanaKanji $KanaKanji (no Extend may come between them)
  // After skipping Extend/Format/ZWJ: the base character P before, the one before it P2, and the following N2
  size_t j = i;
  while (j > st && TSN_W_EXFM(w[j - 1])) j--;
  if (j == st) return false;
  unsigned P = w[j - 1], P2 = 99;
  size_t pj = j - 1;
  { size_t k = pj; while (k > st && TSN_W_EXFM(w[k - 1])) k--; if (k > st) P2 = w[k - 1]; }
  unsigned N2 = 99;
  { size_t k = i + 1; while (k < n && TSN_W_EXFM(w[k])) k++; if (k < n) N2 = w[k]; }
  if (TSN_W_AH(P) && TSN_W_AH(b)) return true;
  if (TSN_W_AH(P) && TSN_W_MIDL(b) && TSN_W_AH(N2)) return true;
  if (TSN_W_MIDL(P) && TSN_W_AH(P2) && TSN_W_AH(b)) return true;
  if (P == TSN_W_HEBREW && b == TSN_W_SQ) return true;
  if (P == TSN_W_HEBREW && b == TSN_W_DQ && N2 == TSN_W_HEBREW) return true;
  if (P == TSN_W_DQ && P2 == TSN_W_HEBREW && b == TSN_W_HEBREW) return true;
  if ((P == TSN_W_NUMERIC || TSN_W_AH(P)) && (b == TSN_W_NUMERIC || TSN_W_AH(b))) return true;
  if (P == TSN_W_NUMERIC && TSN_W_MIDN(b) && N2 == TSN_W_NUMERIC) return true;
  if (TSN_W_MIDN(P) && P2 == TSN_W_NUMERIC && b == TSN_W_NUMERIC) return true;
  if (P == TSN_W_KATAKANA && b == TSN_W_KATAKANA) return true;
  if ((TSN_W_AH(P) || P == TSN_W_NUMERIC || P == TSN_W_ENL || P == TSN_W_KATAKANA) && b == TSN_W_ENL) return true;
  if (P == TSN_W_ENL && (TSN_W_AH(b) || b == TSN_W_NUMERIC || b == TSN_W_KATAKANA)) return true;
  if (P == TSN_W_RI && b == TSN_W_RI && pj == st) return true; // ^RI ExFm* × RI
  if (P == TSN_W_HANGUL && b == TSN_W_HANGUL && pj == i - 1) return true; // Hangul syllables join only when adjacent (no Extend may come between them)
  return false;
}

// Whether the [st, en) segment is word-like (ICU's rule state is not 0). Per ICU's rules:
//   - The end (including any Extend/Format/ZWJ that follow) contains an ideograph (Ideographic, even if it's itself an Extend): yes;
//   - The last base character is a letter or number (Extend/Format/ZWJ may follow): yes;
//   - The last is a Hangul syllable, ExtendNumLet, or a single quote after a Hebrew letter: no Extend/Format/ZWJ may follow,
//     and the latter two must also be joined (a lone "_" is not, "__", "a_" are).
TSN2_FN bool tsn2_seg_wordlike(const unsigned char *w, const TsnSegCp2 *cp, size_t st, size_t en) {
  size_t j = en;
  while (j > st && TSN_W_EXFM(w[j - 1])) { if ((cp[j - 1].prop >> 14) & 1) return true; j--; }
  if (j == st) return false;
  bool trailing = j < en;
  unsigned P = w[j - 1];
  if (TSN_W_AH(P) || P == TSN_W_NUMERIC || P == TSN_W_IDEO || P == TSN_W_KATAKANA || P == TSN_W_HIRA) return true;
  if (P == TSN_W_HAN) return TSN_SEG_IDEO(cp[j - 1].prop) || (j - 1 > st && TSN_W_KK(w[j - 2])); // a Han that isn't an ideograph (a radical): only joined ones count
  if (P == TSN_W_HANGUL) return !trailing;
  if ((P == TSN_W_ENL || P == TSN_W_SQ) && !trailing)
    for (size_t k = st; k + 1 < j; k++) if (!TSN_W_EXFM(w[k])) return true; // it's joined (there's a base character before)
  return false;
}

// a JS array of the numbers d[0..n) (numbers are not heap values: nothing to root)
TSN2_FN TsnV tsn2_seg_arr(size_t n, const double *d) {
  TsnV *v = (TsnV *)malloc(sizeof(TsnV) * (n + 1));
  for (size_t i = 0; i < n; i++) v[i] = tsn2_num(d[i]);
  TsnV r = tsn2_new_arr((uint32_t)n, v);
  free(v);
  return r;
}
// The segments of s: each segment's start (code units) * 2 (+ 1 when word-like), then the length * 2. mode 0 grapheme,
// 1 word. [-1] when the dictionary engine refuses (does not happen with the current library).
TSN2_FN TsnV __tsn2_icuseg_marks(TsnV sv, TsnV mode) {
  TsnStr2 *s = tsn2_flat(tsn2_s(sv));
  uint32_t nu = s->len;
  if (nu == 0) { double z = 0; return tsn2_seg_arr(1, &z); }
  TsnSegCp2 *cp = (TsnSegCp2 *)malloc((nu + 1) * sizeof(TsnSegCp2));
  size_t n = 0;
  for (uint32_t i = 0; i < nu; ) {
    uint32_t c = tsn2_cu(s, i), u = i;
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < nu && tsn2_cu(s, i + 1) >= 0xDC00 && tsn2_cu(s, i + 1) <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (tsn2_cu(s, i + 1) - 0xDC00); i += 2; }
    else i++;
    cp[n].prop = tsn2_seg_prop(c); cp[n].cp = c; cp[n].u = u; n++;
  }
  cp[n].u = nu;   // sentinel: the end
  bool word = tsn2_tonum(mode) != 0;
  unsigned char *w = NULL;
  uint32_t *dc = NULL, *db = NULL;   // code points handed to the dictionary, cut points it returns
  if (word) { w = (unsigned char *)malloc(n); for (size_t i = 0; i < n; i++) w[i] = (unsigned char)tsn2_seg_wcls(cp[i].prop); }
  double *marks = (double *)malloc(sizeof(double) * (2 * n + 2)); size_t nm = 0;
  size_t st = 0;
  for (size_t i = 1; i <= n; i++) {
    if (i < n && (word ? tsn2_seg_w_join(w, cp, n, st, i) : tsn2_seg_g_join(cp, st, i))) continue;
    bool wl = word && tsn2_seg_wordlike(w, cp, st, i);
    marks[nm++] = (double)cp[st].u * 2 + (wl ? 1 : 0);
    if (word) {
      bool dict = false;
      for (size_t k = st; k < i && !dict; k++) dict = TSN_SEG_DICT(cp[k].prop);
      if (dict && i - st > 1) {
        if (!dc) { dc = (uint32_t *)malloc(n * sizeof(uint32_t)); db = (uint32_t *)malloc(n * sizeof(uint32_t)); }
        for (size_t k = st; k < i; k++) dc[k - st] = cp[k].cp | (TSN_SEG_DICT(cp[k].prop) ? 0x80000000u : 0);
        ptrdiff_t m = tsn_icu_dict(dc, i - st, db);
        if (m < 0) { free(cp); free(w); free(dc); free(db); free(marks); double z = -1; return tsn2_seg_arr(1, &z); }
        for (ptrdiff_t k = 0; k < m; k++) marks[nm++] = (double)cp[st + db[k]].u * 2 + (wl ? 1 : 0);
      }
    }
    st = i;
  }
  marks[nm++] = (double)cp[n].u * 2;
  TsnV r = tsn2_seg_arr(nm, marks);
  free(cp); free(w); free(dc); free(db); free(marks);
  return r;
}
#endif
