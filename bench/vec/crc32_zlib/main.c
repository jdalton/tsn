#include "../harness.h"
#include <dlfcn.h>
// The system zlib, loaded at run time (the benchmark machine has libz.so.1 but no zlib.h).
typedef unsigned long (*zfn)(unsigned long, const unsigned char *, unsigned);
static zfn Z;
static void load_z(void) { void *h = dlopen("libz.so.1", RTLD_NOW); Z = h ? (zfn)dlsym(h, "crc32") : 0; }
static uint32_t T[256];
static void mk(void) { for (uint32_t i = 0; i < 256; i++) { uint32_t c = i; for (int k = 0; k < 8; k++) c = (c & 1) ? 0xEDB88320u ^ (c >> 1) : c >> 1; T[i] = c; } }
static uint32_t crc(const uint8_t *d, size_t n) { uint32_t c = 0xffffffffu; for (size_t i = 0; i < n; i++) c = T[(c ^ d[i]) & 255] ^ (c >> 8); return ~c; }
static uint8_t *D; static size_t N;
static double step(void) { return crc(D, N) & 1023; }
static double step_z(void) { return Z(0, D, N) & 1023; }
static void kernel_bench(size_t n) {
  mk(); D = fill_bytes(n, 1); N = n;
  printf("crc32_zlib %zu %u\n", n, crc(D, n));
  timeit("time", n, n, step);
  load_z();
  if (Z && Z(0, D, n) != crc(D, n)) { fprintf(stderr, "zlib disagrees\n"); exit(1); }
  if (Z) timeit("time-lib(system-zlib)", n, n, step_z);
  free(D);
}
