// Shared harness of the hand-written C references (bench/vec/<kernel>/main.c): same input generator, same
// timing protocol and same output as main.ts (checksums on stdout, "time <n> <GB/s> GB/s ..." on stderr).
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static uint8_t *fill_bytes(size_t n, int32_t seed) {
  uint8_t *d = malloc(n ? n : 1);
  uint32_t x = (uint32_t)seed;
  for (size_t i = 0; i < n; i++) { x = x * 1103515245u + 12345u; d[i] = (uint8_t)(x >> 24); }
  return d;
}

static double now_ms(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1e3 + t.tv_nsec / 1e6; }

// Doubles the repetition count until a batch takes >= 200 ms, then keeps the best of 3 batches (as harness.ts.in).
static void timeit(const char *label, size_t n, size_t bytes, double (*step)(void)) {
  if (getenv("VEC_NOTIME")) return;
  long reps = 1; double sink = 0, best;
  for (;;) {
    double t0 = now_ms();
    for (long r = 0; r < reps; r++) sink += step();
    double dt = now_ms() - t0;
    if (dt >= 200) { best = dt / reps; break; }
    reps *= 2;
  }
  for (int round = 0; round < 2; round++) {
    double t0 = now_ms();
    for (long r = 0; r < reps; r++) sink += step();
    double dt = (now_ms() - t0) / reps;
    if (dt < best) best = dt;
  }
  fprintf(stderr, "%s %zu %.3f GB/s sink %g\n", label, n, bytes / (best / 1000) / 1e9, sink);
}

// Shortest round-tripping decimal, formatted like JS Number#toString for 1e-6 <= |x| < 1e21.
static void print_num(double x) {
  char b[64];
  if (x != x) { fputs("NaN", stdout); return; }
  for (int p = 1; p <= 17; p++) { snprintf(b, sizeof b, "%.*g", p, x); if (strtod(b, 0) == x) break; }
  if (strchr(b, 'e')) snprintf(b, sizeof b, "%.0f", x); // large integers
  fputs(b, stdout);
}

static void kernel_bench(size_t n);
int main(void) { kernel_bench(1 << 20); kernel_bench(1 << 16); return 0; }
