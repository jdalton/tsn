#include "../harness.h"
static int32_t dot(const int32_t *a, const int32_t *b, size_t m) { uint32_t s = 0; for (size_t i = 0; i < m; i++) s += (uint32_t)a[i] * (uint32_t)b[i]; return (int32_t)s; }
static int32_t *A, *B; static size_t M;
static double step(void) { return dot(A, B, M) & 1023; }
static void kernel_bench(size_t n) {
  size_t m = n >> 2; A = (int32_t *)fill_bytes(n, 4); B = (int32_t *)fill_bytes(n, 5); M = m;
  printf("dot_i32_imul %zu %d %zu\n", n, dot(A, B, m), m);
  timeit("time", n, n, step); free(A); free(B);
}
