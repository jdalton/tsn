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
extern const TsnRx2 *const tsn2_rxtab[] __attribute__((weak)); extern const uint32_t tsn2_rxtab_n __attribute__((weak));   // (none: the runtime alone)
extern const uint32_t tsn2_rxtab_h[] __attribute__((weak));   // the patterns' hashes, in tsn2_rxtab's order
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
// \w
#define TSN2_RX_W8 1,1,1,1,1,1,1,1
static const uint8_t tsn2_rx_w[256] = {
  ['0'] = 1,1,1,1,1,1,1,1,1,1, ['A'] = TSN2_RX_W8, TSN2_RX_W8, TSN2_RX_W8, 1,1, ['_'] = 1, ['a'] = TSN2_RX_W8, TSN2_RX_W8, TSN2_RX_W8, 1,1,
};
// c is in one of the n sorted ranges
TSN2_FN bool tsn2_rx_in(const uint16_t *r, int n, unsigned c) {
  int a = 0, b = n;
  while (a < b) { int m = (a + b) / 2; if (c > r[2 * m + 1]) a = m + 1; else b = m; }
  return a < n && c >= r[2 * a];
}
// equal ignoring case
TSN2_FN bool tsn2_rx_ieq8(const uint8_t *a, const uint8_t *b, int n, int u) {
  for (int i = 0; i < n; i++) if (a[i] != b[i] && lre_canonicalize(a[i], u) != lre_canonicalize(b[i], u)) return false;
  return true;
}
TSN2_FN bool tsn2_rx_ieq16(const uint16_t *a, const uint16_t *b, int n, int u) {
  for (int i = 0; i < n; i++) if (a[i] != b[i] && lre_canonicalize(a[i], u) != lre_canonicalize(b[i], u)) return false;
  return true;
}
// the first position from p on where the n bytes of t are, or -1
TSN2_FN int tsn2_rx_find8(const uint8_t *s, int p, int len, const char *t, int n) {
  for (; p <= len - n; p++) {
    const uint8_t *q = (const uint8_t *)memchr(s + p, (uint8_t)t[0], (size_t)(len - n + 1 - p));
    if (!q) return -1;
    p = (int)(q - s);
    if (!memcmp(q + 1, t + 1, (size_t)(n - 1))) return p;
  }
  return -1;
}
#endif
