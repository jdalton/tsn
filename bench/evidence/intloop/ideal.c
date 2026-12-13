/* main.go translated sentence by sentence into C (int64, signed remainder). */
#include <stdio.h>
#include <stdint.h>
int main(void) {
  int64_t x = 1, acc = 0;
  for (int64_t i = 0; i < 20000000; i++) { x = (x * 48271) % 2147483647; if (x % 2 == 0) acc++; }
  int64_t s = 0;
  for (int64_t i = 0; i < 20000000; i++) s = (s + i * 3 + 7) % 999983;
  printf("acc %lld s %lld x %lld\n", (long long)acc, (long long)s, (long long)x);
  return 0;
}
