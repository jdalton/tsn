#include "../harness.h"
#include <dlfcn.h>
// The system zlib, loaded at run time (the benchmark machine has libz.so.1 but no zlib.h).
typedef unsigned long (*zfn)(unsigned long, const unsigned char *, unsigned);
static zfn Z;
static void load_z(void) { void *h = dlopen("libz.so.1", RTLD_NOW); Z = h ? (zfn)dlsym(h, "adler32") : 0; }
// fflate's algorithm in C: blocks of 2655 bytes, lazy reduction (x & 65535) + 15 * (x >> 16), final % 65521.
static uint32_t adler_fflate(const uint8_t *d, size_t l) {
  uint32_t n = 1, m = 0;
  for (size_t i = 0; i != l;) {
    size_t e = i + 2655 < l ? i + 2655 : l;
    for (; i < e; ++i) m += n += d[i];
    n = (n & 65535) + 15 * (n >> 16), m = (m & 65535) + 15 * (m >> 16);
  }
  n %= 65521, m %= 65521;
  return (m << 16) | n;
}
// The form a compiler could produce from the block loop (bench/vec/README.md, option 4a): per block of len bytes,
// a' = a + sum(d), b' = b + len * a + sum((len - j) * d[j]); both sums are plain reductions gcc vectorizes.
static uint32_t adler_weighted(const uint8_t *d, size_t l) {
  uint32_t n = 1, m = 0;
  for (size_t i = 0; i != l;) {
    size_t e = i + 2655 < l ? i + 2655 : l, len = e - i;
    uint32_t sa = 0, sw = 0;
    for (size_t j = 0; j < len; j++) { sa += d[i + j]; sw += (uint32_t)(len - j) * d[i + j]; }
    m += (uint32_t)len * n + sw; n += sa; i = e;
    n = (n & 65535) + 15 * (n >> 16), m = (m & 65535) + 15 * (m >> 16);
  }
  n %= 65521, m %= 65521;
  return (m << 16) | n;
}
static uint8_t *D; static size_t N;
static double step(void) { return adler_fflate(D, N) & 1023; }
static double step_w(void) { return adler_weighted(D, N) & 1023; }
static double step_z(void) { return Z(1, D, N) & 1023; }
static void kernel_bench(size_t n) {
  D = fill_bytes(n, 1); N = n;
  uint32_t a = adler_fflate(D, n);
  if (adler_weighted(D, n) != a) { fprintf(stderr, "weighted form disagrees\n"); exit(1); }
  printf("adler32 %zu %u\n", n, __builtin_bswap32(a)); // fflate's d() returns the bytes in stream order
  timeit("time", n, n, step); timeit("time-weighted-form", n, n, step_w);
  load_z();
  if (Z && Z(1, D, n) != a) { fprintf(stderr, "zlib disagrees\n"); exit(1); }
  if (Z) timeit("time-lib(system-zlib)", n, n, step_z);
  free(D);
}
