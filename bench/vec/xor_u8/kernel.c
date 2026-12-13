#include "../harness.h"
static void xor_into(const uint8_t *a, const uint8_t *b, uint8_t *out, size_t n) { for (size_t i = 0; i < n; i++) out[i] = a[i] ^ b[i]; }
static int32_t hash_bytes(const uint8_t *d, size_t n) { uint32_t h = 0; for (size_t i = 0; i < n; i++) h = h * 31u + d[i]; return (int32_t)h; }
static uint8_t *A, *B, *O; static size_t N;
static double step(void) { xor_into(A, B, O, N); return O[N >> 1]; }
static void kernel_bench(size_t n) {
  A = fill_bytes(n, 1); B = fill_bytes(n, 2); O = calloc(n, 1); N = n;
  xor_into(A, B, O, n); printf("xor_u8 %zu %d\n", n, hash_bytes(O, n));
  timeit("time", n, n, step); free(A); free(B); free(O);
}
