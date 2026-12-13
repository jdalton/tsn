// tsn2_rx.h — what the compiled regular expression matchers (src/regex_c.rs) use. Included by tsn2_regex.h.
// The program's matchers are in the table tsn2_rxtab (generated; sorted by the pattern's string hash).
#ifndef TSN2_RX_H
#define TSN2_RX_H
#define TSN2_RXF_d LRE_FLAG_INDICES
#define TSN2_RXF_g LRE_FLAG_GLOBAL
#define TSN2_RXF_i LRE_FLAG_IGNORECASE
#define TSN2_RXF_m LRE_FLAG_MULTILINE
#define TSN2_RXF_s LRE_FLAG_DOTALL
#define TSN2_RXF_u LRE_FLAG_UNICODE
#define TSN2_RXF_y LRE_FLAG_STICKY

typedef struct TsnRx2 {
  const TsnStr2 *pattern; int flags;
  int ncap;            // captures including 0
  const char *names;   // per group from 1: its name and a NUL ("": none); NULL: no named groups
  // tries the starts from `from` on (y: only there); 1: off[0 .. 2*ncap) filled
  int (*f8)(const uint8_t *s, int from, int len, int *off);
  int (*f16)(const uint16_t *s, int from, int len, int *off);   // NULL: two-byte subjects run on libregexp
} TsnRx2;
extern const TsnRx2 *const tsn2_rxtab[] TSN2_WEAK_REF; extern const uint32_t tsn2_rxtab_n TSN2_WEAK_REF;   // (none: the runtime alone)
extern const uint32_t tsn2_rxtab_h[] TSN2_WEAK_REF;   // the patterns' hashes, in tsn2_rxtab's order
// the program's matcher of the interned pattern p, or NULL (searched by tsn2_rxtab_h: the patterns are not read)
TSN2_FN const TsnRx2 *tsn2_rx_find(const TsnStr2 *p, int flags) {
  if (!&tsn2_rxtab_n || !p->hash) return NULL;   // (a constant has its hash)
  uint32_t a = 0, b = tsn2_rxtab_n;
  if (&tsn2_rxtab_h) {
    while (a < b) { uint32_t m = a + (b - a) / 2; if (tsn2_rxtab_h[m] < p->hash) a = m + 1; else b = m; }
    for (; a < tsn2_rxtab_n && tsn2_rxtab_h[a] == p->hash; a++)
      if (tsn2_rxtab[a]->pattern == p && tsn2_rxtab[a]->flags == flags) return tsn2_rxtab[a];
    return NULL;
  }
  while (a < b) { uint32_t m = a + (b - a) / 2; if (tsn2_rxtab[m]->pattern->hash < p->hash) a = m + 1; else b = m; }
  for (; a < tsn2_rxtab_n && tsn2_rxtab[a]->pattern->hash == p->hash; a++)
    if (tsn2_rxtab[a]->pattern == p && tsn2_rxtab[a]->flags == flags) return tsn2_rxtab[a];
  return NULL;
}
// the state of resumable loop iterations (a matcher runs no JavaScript: one stack for all)
TSN2_VAR int *tsn2_rx_stk; TSN2_VAR int tsn2_rx_cap;
TSN2_FN __attribute__((noinline)) int *tsn2_rx_grow(int need, int *cap) {
  int n = tsn2_rx_cap ? tsn2_rx_cap : 512;
  while (n < need) n = n > 0x3fffffff ? 0x7fffffff : n * 2;
  int *p = (int *)realloc(tsn2_rx_stk, sizeof(int) * (size_t)n);
  if (!p) tsn2_fatal("RangeError: Maximum call stack size exceeded");   // (as the engine when its stack cannot grow)
  tsn2_rx_stk = p; *cap = tsn2_rx_cap = n;
  return p;
}
#include "tsn2_rxm.h"
// equal ignoring case
TSN2_FN bool tsn2_rx_ieq8(const uint8_t *a, const uint8_t *b, int n, int u) {
  for (int i = 0; i < n; i++) if (a[i] != b[i] && lre_canonicalize(a[i], u) != lre_canonicalize(b[i], u)) return false;
  return true;
}
TSN2_FN bool tsn2_rx_ieq16(const uint16_t *a, const uint16_t *b, int n, int u) {
  for (int i = 0; i < n; i++) if (a[i] != b[i] && lre_canonicalize(a[i], u) != lre_canonicalize(b[i], u)) return false;
  return true;
}
#endif
