#include "../harness.h"
static void axpy(const double *x, double *y, size_t m, double k, double c) { for (size_t i = 0; i < m; i++) y[i] = x[i] * k + c; }
static double *X, *Y; static size_t M;
static double step(void) { axpy(X, Y, M, 1.5, 0.25); return Y[M >> 1]; }
static void kernel_bench(size_t n) {
  size_t m = n >> 3; uint8_t *d = fill_bytes(m, 3);
  X = malloc(m * 8); Y = calloc(m, 8); M = m;
  for (size_t i = 0; i < m; i++) X[i] = d[i] / 7.0;
  axpy(X, Y, m, 1.5, 0.25);
  double s = 0; for (size_t i = 0; i < m; i++) s += Y[i];
  printf("axpy_f64 %zu ", n); print_num(s); putchar(' '); print_num(Y[0]); putchar(' '); print_num(Y[m - 1]); putchar('\n');
  timeit("time", n, n, step); free(d); free(X); free(Y);
}
