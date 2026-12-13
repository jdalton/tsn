// zlibs/zbench.c <libz.so>...: adler32() and crc32() throughput of zlib builds (system zlib, zlib-ng in zlib-compat
// mode), 1 MiB and 64 KiB, same input and timing protocol as the kernels (../harness.h). Option 4b of docs/REPORT-vec.md.
#include <dlfcn.h>
#define main harness_main
#include "harness.h"
#undef main
typedef unsigned long (*zfn)(unsigned long, const unsigned char *, unsigned);
static zfn F; static unsigned long INIT; static uint8_t *D; static size_t N;
static double step(void) { return F(INIT, D, N) & 1023; }
static void kernel_bench(size_t n) { (void)n; }
int main(int argc, char **argv) {
  for (int a = 1; a < argc; a++) {
    void *h = dlopen(argv[a], RTLD_NOW | RTLD_LOCAL);
    if (!h) { fprintf(stderr, "%s: %s\n", argv[a], dlerror()); continue; }
    const char *(*ver)(void) = (const char *(*)(void))dlsym(h, "zlibVersion");
    printf("%s: zlibVersion %s\n", argv[a], ver ? ver() : "?");
    const char *names[2] = { "adler32", "crc32" };
    for (int f = 0; f < 2; f++) {
      F = (zfn)dlsym(h, names[f]); INIT = f == 0 ? 1 : 0;
      for (size_t n = 1 << 20; n >= 1 << 16; n >>= 4) {
        D = fill_bytes(n, 1); N = n;
        char label[64]; snprintf(label, sizeof label, "%s:%s", a == 1 ? "lib1" : "lib2", names[f]);
        printf("%s %zu = %lu\n", names[f], n, F(INIT, D, n)); fflush(stdout);
        timeit(label, n, n, step); free(D);
      }
    }
  }
  return 0;
}
