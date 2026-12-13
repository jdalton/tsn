#include "../harness.h"
static long find(const uint8_t *d, size_t n, uint8_t v) { for (size_t i = 0; i < n; i++) if (d[i] == v) return (long)i; return -1; }
static long find_lib(const uint8_t *d, size_t n, uint8_t v) { const uint8_t *p = memchr(d, v, n); return p ? p - d : -1; }
static uint8_t *D; static size_t N;
static double step(void) { return find(D, N, 255); }
static double step_lib(void) { return find_lib(D, N, 255); }
static void kernel_bench(size_t n) {
  D = fill_bytes(n, 1); N = n;
  for (size_t i = 0; i < n; i++) if (D[i] == 255) D[i] = 254;
  D[n - 1] = 255;
  printf("indexof_u8 %zu %ld %ld %ld\n", n, find(D, n, 255), find(D, n, 254), find(D, n, 77));
  timeit("time", n, n, step); timeit("time-lib(memchr)", n, n, step_lib); free(D);
}
