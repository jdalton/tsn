/* main.go translated sentence by sentence into C ([]int = int64 pointer + length + capacity, append doubles from 1024), with Go's bounds checks (removed by -DNOCHK). */
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#ifdef NOCHK
#define CHK(i, n) ((void)0)
#else
#define CHK(i, n) do { if (__builtin_expect((uint64_t)(i) >= (uint64_t)(n), 0)) abort(); } while (0)
#endif
int main(void) {
  int64_t cap = 1024, n = 0; int64_t *a = malloc(cap * 8); int64_t seed = 1;
  for (int64_t i = 0; i < 4000000; i++) {
    seed = (seed * 48271) % 2147483647;
    if (n == cap) { cap *= 2; a = realloc(a, cap * 8); }
    a[n++] = seed % 1000;
  }
  int64_t acc = 0, idx = 12345;
  for (int64_t i = 0; i < 20000000; i++) { idx = (idx * 48271) % n; CHK(idx, n); int64_t v = a[idx]; acc += v; a[idx] = (v + 1) % 1000; }
  int64_t seq = 0;
  for (int64_t i = 0; i < n; i++) seq = (seq + a[i]) % 1000000007;
  printf("arrayops %lld seq %lld n %lld head %lld tail %lld\n", (long long)(acc % 1000000007), (long long)seq, (long long)n, (long long)a[0], (long long)a[n - 1]);
  return 0;
}
