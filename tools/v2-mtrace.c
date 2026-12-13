// tools/v2-mtrace.c — LD_PRELOAD shim: the malloc bytes still allocated at exit, by the code that allocated them (REPORT-v2pi §43).
//   gcc -O1 -shared -fPIC -o mt.so tools/v2-mtrace.c -ldl; MT_OUT=/tmp/mt.txt LD_PRELOAD=$PWD/mt.so ./v2-program
//   then: addr2line -f -i -e ./v2-program <the +offset column>   (offsets into the executable; a PIE program: the offset is the address)
#define _GNU_SOURCE
#include <dlfcn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <unistd.h>
static void *(*rm)(size_t); static void (*rf)(void *); static void *(*rr)(void *, size_t); static void *(*rc)(size_t, size_t);
#define NB (1u << 22)
typedef struct { void *p; size_t n; void *c1, *c2; } E;
static E *tab; static int busy; static size_t live, peak;
static char boot[1 << 16]; static size_t bootn;
static void init(void) {
  if (rm) return; busy = 1;
  rm = dlsym(RTLD_NEXT, "malloc"); rf = dlsym(RTLD_NEXT, "free"); rr = dlsym(RTLD_NEXT, "realloc"); rc = dlsym(RTLD_NEXT, "calloc");
  tab = rc(NB, sizeof(E)); busy = 0;
}
static unsigned h(void *p) { return (unsigned)(((uintptr_t)p >> 4) * 2654435761u) & (NB - 1); }
static void add(void *p, size_t n, void *c1, void *c2) {
  if (!p || !tab) return; unsigned i = h(p);
  while (tab[i].p && tab[i].p != (void *)1) i = (i + 1) & (NB - 1);
  tab[i] = (E){p, n, c1, c2}; live += n; if (live > peak) peak = live;
}
static void del(void *p) {
  if (!p || !tab) return; unsigned i = h(p);
  while (tab[i].p) { if (tab[i].p == p) { live -= tab[i].n; tab[i].p = (void *)1; return; } i = (i + 1) & (NB - 1); }
}
#define C1 __builtin_return_address(0)
static void *c2(void) { return __builtin_extract_return_addr(__builtin_return_address(1)); }
void *malloc(size_t n) { if (!rm) { if (busy) { void *p = boot + bootn; bootn += (n + 15) & ~15; return p; } init(); } void *p = rm(n); if (!busy) { busy = 1; add(p, n, C1, 0); busy = 0; } return p; }
void *calloc(size_t a, size_t b) { if (!rm) { if (busy) { void *p = boot + bootn; bootn += (a * b + 15) & ~15; memset(p, 0, a * b); return p; } init(); } void *p = rc(a, b); if (!busy) { busy = 1; add(p, a * b, C1, 0); busy = 0; } return p; }
void free(void *p) { if ((char *)p >= boot && (char *)p < boot + sizeof boot) return; if (!rm) init(); if (!busy) { busy = 1; del(p); busy = 0; } rf(p); }
void *realloc(void *q, size_t n) { if ((char *)q >= boot && (char *)q < boot + sizeof boot) { void *p = malloc(n); memcpy(p, q, n); return p; } if (!rm) init(); void *p = rr(q, n); if (!busy) { busy = 1; del(q); add(p, n, C1, 0); busy = 0; } return p; }
typedef struct { void *c; size_t n, k; } A;
static int cmp(const void *a, const void *b) { size_t x = ((A *)a)->n, y = ((A *)b)->n; return x < y ? 1 : x > y ? -1 : 0; }
__attribute__((destructor)) static void dump(void) {
  busy = 1; if (!tab) return;
  static A acc[1 << 16]; int na = 0;
  for (unsigned i = 0; i < NB; i++) if (tab[i].p && tab[i].p != (void *)1) {
    int j; for (j = 0; j < na; j++) if (acc[j].c == tab[i].c1) break;
    if (j == na) { if (na == (1 << 16)) continue; acc[na++] = (A){tab[i].c1, 0, 0}; }
    acc[j].n += tab[i].n; acc[j].k++;
  }
  qsort(acc, na, sizeof(A), cmp);
  const char *o = getenv("MT_OUT"); FILE *f = o ? fopen(o, "w") : stderr;
  fprintf(f, "live %zu peak %zu\n", live, peak);
  for (int j = 0; j < na && j < 25; j++) { Dl_info d; memset(&d, 0, sizeof d); dladdr(acc[j].c, &d); fprintf(f, "%p %zu %zu %s %s+%#lx\n", acc[j].c, acc[j].n, acc[j].k, d.dli_fname ? d.dli_fname : "?", d.dli_sname ? d.dli_sname : "?", (unsigned long)((char *)acc[j].c - (char *)(d.dli_saddr ? d.dli_saddr : d.dli_fbase))); }
  if (o) fclose(f);
}
