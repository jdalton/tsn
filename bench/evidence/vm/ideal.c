/* main.go translated sentence by sentence into C: int64 slices (data pointer + length), keeping Go's bounds checks (Go checks every index and panics if it fails).
   -DNOCHK removes these checks. Used to measure "how much gcc and the Go compiler each produce for the same code". The gcc command line is the same as the tsn build. */
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#ifdef NOCHK
#define CHK(i, n) ((void)0)
#else
#define CHK(i, n) do { if (__builtin_expect((uint64_t)(i) >= (uint64_t)(n), 0)) abort(); } while (0)
#endif
static int64_t run(const int64_t *prog, int64_t plen, int64_t rounds) {
  int64_t st[8] = {0}, mem[4] = {0}; int64_t total = 0;
  for (int64_t r = 0; r < rounds; r++) {
    int64_t sp = 0, pc = 0;
    while (pc < plen) {
      CHK(pc, plen); int64_t op = prog[pc]; pc++;
      switch (op) {
      case 0: CHK(sp, 8); CHK(pc, plen); st[sp] = prog[pc]; pc++; sp++; break;
      case 1: sp--; CHK(sp - 1, 8); CHK(sp, 8); st[sp - 1] = st[sp - 1] + st[sp]; break;
      case 2: sp--; CHK(sp - 1, 8); CHK(sp, 8); st[sp - 1] = st[sp - 1] * st[sp]; break;
      case 3: CHK(sp, 8); CHK(sp - 1, 8); st[sp] = st[sp - 1]; sp++; break;
      case 4: { CHK(sp - 1, 8); CHK(sp - 2, 8); int64_t t = st[sp - 1]; st[sp - 1] = st[sp - 2]; st[sp - 2] = t; break; }
      case 5: sp--; break;
      case 6: CHK(pc, plen); CHK(prog[pc], 4); CHK(sp, 8); st[sp] = mem[prog[pc]]; pc++; sp++; break;
      case 7: sp--; CHK(pc, plen); CHK(prog[pc], 4); CHK(sp, 8); mem[prog[pc]] = st[sp]; pc++; break;
      case 8: sp--; CHK(sp, 8); if (st[sp] != 0) { CHK(pc, plen); pc = prog[pc]; } else pc++; break;
      case 9: sp--; CHK(sp - 1, 8); CHK(sp, 8); st[sp - 1] = st[sp - 1] - st[sp]; break;
      case 10: pc = plen; break;
      case 11: CHK(pc, plen); pc = prog[pc]; break;
      case 12: sp -= 2; CHK(sp, 8); CHK(sp + 1, 8); if (st[sp] < st[sp + 1]) { CHK(pc, plen); pc = prog[pc]; } else pc++; break;
      case 13: sp -= 2; CHK(sp, 8); CHK(sp + 1, 8); if (st[sp] > st[sp + 1]) { CHK(pc, plen); pc = prog[pc]; } else pc++; break;
      default: pc = plen;
      }
    }
    total += mem[1];
  }
  return total;
}
int main(void) {
  static const int64_t p0[] = { 0, 1, 0, 2, 2, 0, 3, 2, 0, 4, 2, 0, 5, 2, 7, 0, 0, 0, 7, 1, 0, 200, 7, 2,
    6, 0, 6, 2, 2, 6, 2, 2, 6, 1, 1, 7, 1, 6, 2, 0, 1, 9, 7, 2, 6, 2, 0, 0, 13, 24, 10 };
  int64_t n = sizeof p0 / sizeof p0[0]; int64_t *prog = malloc(sizeof p0); for (int64_t i = 0; i < n; i++) prog[i] = p0[i];
  printf("vm %lld\n", (long long)run(prog, n, 30000));
  return 0;
}
