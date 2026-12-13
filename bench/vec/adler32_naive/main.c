#include "../harness.h"
static uint32_t adler(const uint8_t *d, size_t n) { uint32_t a = 1, b = 0; for (size_t i = 0; i < n; i++) { a = (a + d[i]) % 65521; b = (b + a) % 65521; } return (b << 16) | a; }
static uint8_t *D; static size_t N;
static double step(void) { return adler(D, N) & 1023; }
static void kernel_bench(size_t n) { D = fill_bytes(n, 1); N = n; printf("adler32_naive %zu %u\n", n, adler(D, n)); timeit("time", n, n, step); free(D); }
