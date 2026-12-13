/* main.go translated sentence by sentence into C: string = byte pointer + length; text[i] carries Go's bounds check (removed by -DNOCHK). */
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#ifdef NOCHK
#define CHK(i, n) ((void)0)
#else
#define CHK(i, n) do { if (__builtin_expect((uint64_t)(i) >= (uint64_t)(n), 0)) abort(); } while (0)
#endif
int main(void) {
  char *chunk = malloc(65536); size_t cl = 0; int64_t seed = 7;
  for (int r = 0; r < 200; r++) {
    for (int c = 0; c < 6; c++) { seed = (seed * 48271) % 2147483647; cl += sprintf(chunk + cl, c ? ",%lld" : "%lld", (long long)(seed % 10000)); }
    chunk[cl++] = '\n';
  }
  size_t len = cl * 15000; char *text = malloc(len);
  for (int k = 0; k < 15000; k++) memcpy(text + k * cl, chunk, cl);
  int64_t rows = 0, fields = 0, sum = 0, num = 0, neg = 0, firstCol = 0, checksum = 0;
  for (size_t i = 0; i < len; i++) {
    CHK(i, len); int64_t c = (unsigned char)text[i];
    if (c == 44) { if (neg == 1) sum = (sum - num) % 1000000007; else sum = (sum + num) % 1000000007; fields++; num = 0; neg = 0; }
    else if (c == 10) {
      if (neg == 1) sum = (sum - num) % 1000000007; else sum = (sum + num) % 1000000007;
      fields++; if (firstCol == 0) firstCol = num; checksum = (checksum + firstCol) % 1000000007; rows++; num = 0; neg = 0; firstCol = 0;
    } else if (c == 45) neg = 1;
    else num = num * 10 + (c - 48);
  }
  printf("csvparse %lld %lld %lld %lld %zu %zu\n", (long long)rows, (long long)fields, (long long)sum, (long long)checksum, len, cl);
  return 0;
}
