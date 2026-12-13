#include "../harness.h"
static void histogram(const uint8_t *d, size_t n, uint32_t *h) { memset(h, 0, 256 * 4); for (size_t i = 0; i < n; i++) h[d[i]]++; }
static uint8_t *D; static size_t N; static uint32_t H[256];
static double step(void) { histogram(D, N, H); return H[7]; }
static void kernel_bench(size_t n) {
  D = fill_bytes(n, 1); N = n; histogram(D, n, H);
  uint32_t c = 0; for (int i = 0; i < 256; i++) c = c * 31u + H[i];
  printf("hist_u8 %zu %d %u %u\n", n, (int32_t)c, H[0], H[255]);
  timeit("time", n, n, step); free(D);
}
