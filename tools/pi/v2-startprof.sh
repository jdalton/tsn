#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): a CPU profile of pi's startup (`--version`) by C function: a 50 µs CLOCK_MONOTONIC
# timer (LD_PRELOAD; high-resolution, unlike ITIMER_PROF's kernel tick) over RUNS runs, PCs named from the symbol table, program
# functions (f_<id>) with their JS names.
#   PROG (default the prog of v2-modinit.sh), SPLIT (its C files), RUNS (200), TOP (50), ARGS (--version)
set -u
S=/data/home/census/v2mod-on; PROG=${PROG:-$S.prog}; SPLIT=${SPLIT:-$S}; W=/data/home/census/v2startprof; mkdir -p $W
cat > $W/samp.c <<'C'
#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <ucontext.h>
#define N (1 << 18)
static unsigned long pcs[N]; static volatile long np; static timer_t tm;
static void on(int s, siginfo_t *i, void *c) { (void)s; (void)i; if (np < N) pcs[np++] = ((ucontext_t *)c)->uc_mcontext.gregs[REG_RIP]; }
static void fin(void) {
  timer_delete(tm); FILE *f = fopen(getenv("SAMP_OUT"), "a"); if (!f) return;
  for (long k = 0; k < np; k++) fprintf(f, "%lx\n", pcs[k]);
  fclose(f);
}
__attribute__((constructor)) static void init(void) {
  struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_sigaction = on; sa.sa_flags = SA_SIGINFO | SA_RESTART; sigaction(SIGPROF, &sa, 0);
  struct sigevent ev; memset(&ev, 0, sizeof ev); ev.sigev_notify = SIGEV_SIGNAL; ev.sigev_signo = SIGPROF;
  if (timer_create(CLOCK_MONOTONIC, &ev, &tm)) return;
  struct itimerspec t = {{0, 50000}, {0, 50000}}; timer_settime(tm, 0, &t, 0); atexit(fin);
}
C
gcc -O2 -shared -fPIC -o $W/samp.so $W/samp.c -lrt || exit 1
rm -f $W/s.txt; for i in $(seq ${RUNS:-200}); do SAMP_OUT=$W/s.txt LD_PRELOAD=$W/samp.so $PROG ${ARGS:---version} > /dev/null 2>&1; done
nm -n $PROG > $W/nm.txt
grep -haoE ' f_[0-9a-f]{16}\(.*\); // .*' $SPLIT/*.c | sed -E 's/^ (f_[0-9a-f]{16})\(.*\); \/\/ (.*)/\1\t\2/' | sort -u > $W/names.tsv
python3 -I - $W/s.txt $W/nm.txt $W/names.tsv ${TOP:-50} ${RUNS:-200} <<'PY'
import bisect, collections, sys
syms = []
for l in open(sys.argv[2]):
    f = l.split()
    if len(f) == 3 and f[1] in "tTwWiu": syms.append((int(f[0], 16), f[2]))
addrs = [a for a, _ in syms]
names = dict(l.rstrip("\n").split("\t", 1) for l in open(sys.argv[3], errors="replace") if "\t" in l)
c = collections.Counter(); n = 0
for l in open(sys.argv[1]):
    a = int(l, 16); n += 1
    i = bisect.bisect_right(addrs, a) - 1
    c["(shared libraries / kernel)" if a > 0x7f0000000000 else syms[i][1] if i >= 0 else "?"] += 1
print(f"samples: {n}, {n / int(sys.argv[5]):.0f} per run (50 us each)")
for k, v in c.most_common(int(sys.argv[4])): print(f"{100 * v / n:6.2f}%  {k}  {names.get(k.split('.')[0], '')}")
PY
