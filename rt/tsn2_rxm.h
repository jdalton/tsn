// tsn2_rxm.h — the pure helpers of the compiled regular expression matchers (src/regex_c.rs): no runtime types. Included
// by tsn2_rx.h, and alone by a matcher unit of --backend=forge (src/emit_forge.rs `rx_units`: TSN2_FN defined there).
#ifndef TSN2_RXM_H
#define TSN2_RXM_H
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
