#include "../harness.h"
static uint64_t sum(const uint8_t *d, size_t n) { uint64_t s = 0; for (size_t i = 0; i < n; i++) s += d[i]; return s; }
static uint8_t *D; static size_t N;
static double step(void) { return (double)sum(D, N); }
static void kernel_bench(size_t n) { D = fill_bytes(n, 1); N = n; printf("sum_u8 %zu %llu\n", n, (unsigned long long)sum(D, n)); timeit("time", n, n, step); free(D); }
