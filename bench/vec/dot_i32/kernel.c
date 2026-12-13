#include "../harness.h"
// As in JS: the products and the sum are doubles (summed left to right).
static double dot(const int32_t *a, const int32_t *b, size_t m) { double s = 0; for (size_t i = 0; i < m; i++) s += (double)a[i] * (double)b[i]; return s; }
// Upper bound: the same values summed as int64 (exact here, vectorizable) -- what a range proof would allow.
static double dot_i64(const int32_t *a, const int32_t *b, size_t m) { int64_t s = 0; for (size_t i = 0; i < m; i++) s += (int64_t)a[i] * b[i]; return (double)s; }
static int32_t *A, *B; static size_t M;
static double step(void) { return (double)((int64_t)dot(A, B, M) & 1023); }
static double step64(void) { return (double)((int64_t)dot_i64(A, B, M) & 1023); }
static void kernel_bench(size_t n) {
  size_t m = n >> 2; uint8_t *da = fill_bytes(m, 4), *db = fill_bytes(m, 5);
  A = malloc(m * 4); B = malloc(m * 4); M = m;
  for (size_t i = 0; i < m; i++) { A[i] = da[i] - 128; B[i] = (db[i] << 8) - 32768; }
  printf("dot_i32 %zu ", n); print_num(dot(A, B, m)); putchar('\n');
  timeit("time", n, n, step); timeit("time-int64-sum", n, n, step64); free(da); free(db); free(A); free(B);
}
