/* main.go translated sentence by sentence into C (int64, slice = pointer + length, make(…, 0, N) allocates once in full), keeping Go's bounds checks; -DNOCHK removes them. */
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#ifdef NOCHK
#define CHK(i, n) ((void)0)
#else
#define CHK(i, n) do { if (__builtin_expect((uint64_t)(i) >= (uint64_t)(n), 0)) abort(); } while (0)
#endif
typedef struct { int64_t id, key; } Item;
#define N 800000
int main(void) {
  Item *items = malloc(N * sizeof(Item)); int64_t ni = 0; int64_t seed = 12345;
  for (int64_t i = 0; i < N; i++) { seed = (seed * 48271) % 2147483647; items[ni++] = (Item){ i, seed % 1000000 }; }
  int64_t *keys = malloc(N * 8), *ids = malloc(N * 8); int64_t nk = 0, nd = 0;
  for (int64_t i = 0; i < N; i++) { CHK(i, ni); keys[nk++] = items[i].key; ids[nd++] = items[i].id; }
  int64_t *stack = calloc(4096, 8); int64_t top = 0;
  stack[top] = 0; top++; stack[top] = N - 1; top++;
  while (top > 0) {
    top--; CHK(top, 4096); int64_t hi = stack[top]; top--; CHK(top, 4096); int64_t lo = stack[top];
    if (lo >= hi) continue;
    int64_t i = lo, j = hi, mid = (lo + hi) / 2;
    CHK(lo, nk); CHK(mid, nk); CHK(hi, nk);
    int64_t a = keys[lo], b = keys[mid], c = keys[hi], pivot = a;
    if ((a <= b && b <= c) || (c <= b && b <= a)) pivot = b;
    else if ((b <= a && a <= c) || (c <= a && a <= b)) pivot = a;
    else pivot = c;
    while (i <= j) {
      for (;;) { CHK(i, nk); if (!(keys[i] < pivot)) break; i++; }
      for (;;) { CHK(j, nk); if (!(keys[j] > pivot)) break; j--; }
      if (i <= j) {
        CHK(i, nk); CHK(j, nk); int64_t tk = keys[i]; keys[i] = keys[j]; keys[j] = tk;
        CHK(i, nd); CHK(j, nd); int64_t ti = ids[i]; ids[i] = ids[j]; ids[j] = ti;
        i++; j--;
      }
    }
    if (lo < j) { CHK(top, 4096); stack[top] = lo; top++; CHK(top, 4096); stack[top] = j; top++; }
    if (i < hi) { CHK(top, 4096); stack[top] = i; top++; CHK(top, 4096); stack[top] = hi; top++; }
  }
  int sorted = 1; int64_t checksum = 0;
  for (int64_t i = 1; i < N; i++) if (keys[i] < keys[i - 1]) sorted = 0;
  for (int64_t i = 0; i < N; i++) checksum = (checksum + keys[i] * ((i % 97) + 1)) % 1000000007;
  printf("quicksort %s %lld %lld %lld %lld\n", sorted ? "true" : "false", (long long)keys[0], (long long)keys[N - 1], (long long)checksum, (long long)nd);
  return 0;
}
