/* main.go translated sentence by sentence into C: make([]bool, N) = calloc; keeps Go's bounds checks (removed by -DNOCHK). */
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <stdbool.h>
#ifdef NOCHK
#define CHK(i, n) ((void)0)
#else
#define CHK(i, n) do { if (__builtin_expect((uint64_t)(i) >= (uint64_t)(n), 0)) abort(); } while (0)
#endif
#define N 15000000
int main(void) {
  bool *comp = calloc(N, 1); int64_t count = 0, sum = 0;
  for (int64_t i = 2; i < N; i++) {
    CHK(i, N);
    if (!comp[i]) { count++; sum = (sum + i) % 1000000007; for (int64_t j = i * 2; j < N; j += i) { CHK(j, N); comp[j] = true; } }
  }
  int64_t spot = 0;
  for (int64_t i = N - 1000; i < N; i++) { CHK(i, N); if (comp[i]) spot++; }
  printf("sieve %lld %lld %d %lld\n", (long long)count, (long long)sum, N, (long long)spot);
  return 0;
}
