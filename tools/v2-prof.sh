#!/bin/bash
# v2-prof.sh — profile a v2 benchmark (tests/v2/bench/<name>.ts, or any .ts file) on the benchmark machine.
#   tools/v2-prof.sh <name|file.ts> [...]       flat profile of the v2 build of each program: C functions and source lines
#   OPT=ek tools/v2-prof.sh tokens              TSN_V2_OPT for the build (default: the default optimizations)
#   SHOW_C=1                                    also print the generated C (to find the code behind a hot line)
#   V1=1                                        profile the v1 build too, for comparison
#   ANNOTATE=40                                 also the 40 hottest instructions (address, disassembly, source line)
#   TOP=40                                      rows per table
#   REPEAT=20                                   runs per program (the timer fires at the kernel tick, ~250 Hz: runs add samples)
# The machine has no `perf`: a SIGPROF sampler (LD_PRELOAD, ITIMER_PROF: in practice the kernel tick) records the interrupted PC; addr2line maps
# each PC to its function and to its innermost source line (inlined runtime helpers show as their own header line). The C is
# compiled like tools/v2-bench.sh (gcc -O2) plus -g -fno-omit-frame-pointer.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
mkdir -p $W/t
cp "$TSN/target/release/tsn" $W/tsn
cp -r "$TSN/rt" $W/rt
mkdir -p $W/lib && cp -r "$TSN/lib/." $W/lib/   # the lib modules (found through TSN_LIB)
for n in "$@"; do
  if [ -f "$n" ]; then cp "$n" $W/t/; else cp "$TSN/tests/v2/bench/$n.ts" $W/t/; fi
done
cat > $W/samp.c <<'C'
#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/time.h>
#include <ucontext.h>
#include <link.h>
#include <dlfcn.h>
#define N (1 << 22)
static unsigned long pcs[N], ras[N]; static volatile long np;
// the PC, and the word at the stack pointer (a leaf function's return address: the caller of libc's memset / memcpy)
static void on(int s, siginfo_t *i, void *c) {
  (void)s; (void)i;
  if (np < N) { greg_t *g = ((ucontext_t *)c)->uc_mcontext.gregs; ras[np] = *(unsigned long *)g[REG_RSP]; pcs[np++] = g[REG_RIP]; }
}
static unsigned long base;
static int cb(struct dl_phdr_info *in, size_t sz, void *d) { (void)sz; (void)d; if (!base && in->dlpi_name[0] == 0) base = in->dlpi_addr; return 0; }
static void fin(void) {
  struct itimerval z = {{0, 0}, {0, 0}}; setitimer(ITIMER_PROF, &z, 0);
  dl_iterate_phdr(cb, 0);
  const char *o = getenv("SAMP_OUT"); FILE *f = fopen(o ? o : "samples.txt", "a"); if (!f) return;
  for (long k = 0; k < np; k++) {   // PCs outside the program (libc, libm): the shared object and symbol (dladdr)
    Dl_info di;
    if (dladdr((void *)pcs[k], &di) && (unsigned long)di.dli_fbase != base) {
      const char *so = di.dli_fname ? strrchr(di.dli_fname, '/') : NULL;
      fprintf(f, "lib:%s:%s@%lx\n", so ? so + 1 : (di.dli_fname ? di.dli_fname : "?"), di.dli_sname ? di.dli_sname : "?", ras[k] - base);
    } else fprintf(f, "%lx\n", pcs[k] - base);
  }
  fclose(f);
}
__attribute__((constructor)) static void init(void) {
  struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_sigaction = on; sa.sa_flags = SA_SIGINFO | SA_RESTART;
  sigaction(SIGPROF, &sa, 0);
  struct itimerval t = {{0, 100}, {0, 100}}; setitimer(ITIMER_PROF, &t, 0);
  atexit(fin);
}
C
cat > $W/rep.py <<'PY'
import collections, subprocess, sys
exe, samples, top = sys.argv[1], sys.argv[2], int(sys.argv[3])
pcs = [l.strip() for l in open(samples) if l.strip()]
cnt = collections.Counter(pcs)
fn, ln = {}, {}
libs = [p for p in cnt if p.startswith("lib:")]
if libs:   # outside the program: shared object:symbol, called from (the return address at the stack pointer, if in the program)
    ras = [p.rsplit("@", 1)[1] for p in libs]
    out = subprocess.run(["addr2line", "-f", "-e", exe] + ["0x" + r for r in ras], stdout=subprocess.PIPE, text=True).stdout.split("\n")
    for k, p in enumerate(libs):
        caller = out[2 * k] if 2 * k < len(out) and out[2 * k] != "??" else "?"
        fn[p] = ln[p] = p[4:].rsplit("@", 1)[0] + " <- " + caller
uniq = [p for p in cnt if not p.startswith("lib:")]
if uniq:
    out = subprocess.run(["addr2line", "-f", "-e", exe] + ["0x" + p for p in uniq], stdout=subprocess.PIPE, text=True).stdout.split("\n")
    for k, p in enumerate(uniq): fn[p] = out[2 * k]; ln[p] = out[2 * k + 1].split(" (")[0]
    # the outermost function (the C function the PC is in: addr2line without -i gives the innermost inlined one's name)
total = len(pcs) or 1
print("samples: %d (the kernel's tick rate, over REPEAT runs)" % len(pcs))
for title, key in (("by function (innermost, inlined helpers count as themselves)", fn), ("by source line", ln)):
    agg = collections.Counter()
    for p, c in cnt.items(): agg[key.get(p, "?")] += c
    print("--- " + title)
    for k, c in agg.most_common(top):
        k = k.split("/")[-2:] if "/" in k else [k]
        print("%6.2f%%  %s" % (100.0 * c / total, "/".join(k)))
# ANNOTATE=1: the hottest instructions (by sampled PC) with their disassembly and source line, hottest first, then the
# disassembly around the hottest one
if len(sys.argv) > 4 and sys.argv[4]:
    dis = {}
    for l in subprocess.run(["objdump", "-d", "--no-show-raw-insn", exe], stdout=subprocess.PIPE, text=True).stdout.split("\n"):
        t = l.split(":", 1)
        if len(t) == 2 and t[0].strip() and all(c in "0123456789abcdef" for c in t[0].strip()):
            dis[int(t[0].strip(), 16)] = t[1].strip()
    print("--- hottest instructions")
    for p, c in cnt.most_common(int(sys.argv[4]) if sys.argv[4].isdigit() else 40):
        print("%6.2f%%  %8s  %-50s %s" % (100.0 * c / total, p[:8], dis.get(int(p, 16), "?")[:50] if not p.startswith("lib:") else "", ln.get(p, "?").split("/")[-1]))
PY
cat > $W/run.sh <<'SH'
gcc -O2 -shared -fPIC -o samp.so samp.c -ldl || exit 1
prof() { # prof <exe dir> <exe>
  (cd $1 && rm -f samples.txt && for r in $(seq ${REPEAT:-20}); do SAMP_OUT=samples.txt LD_PRELOAD=$PWD/../../samp.so ./$2 > out.txt 2>&1; done; python3 ../../rep.py $2 samples.txt ${TOP:-40} "$ANNOTATE")
}
for f in t/*.ts; do
  n=$(basename $f .ts); d=w/$n; mkdir -p $d; cp $f $d/main.ts
  echo '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "es2022", "noEmit": true }, "files": ["main.ts"] }' > $d/tsconfig.json
  echo "===== $n (v2${OPT:+ TSN_V2_OPT=$OPT})"
  (cd $d && TSN_LIB=$PWD/../../lib TSN_V2=1 TSN_V2_OPT="$OPT" TSN_OUT=v2.c ../../tsn build tsconfig.json > b2.log 2>&1) || { cat $d/b2.log; continue; }
  gcc -O2 -g -fno-omit-frame-pointer -w -I rt -o $d/v2 $d/v2.c -lm || continue
  prof $d v2
  [ -n "$SHOW_C" ] && { echo "----- $d/v2.c (numbered)"; cat -n $d/v2.c; }
  if [ -n "$V1" ]; then
    echo "===== $n (v1)"
    (cd $d && TSN_OUT=v1.c ../../tsn build tsconfig.json > b1.log 2>&1) && gcc -O2 -g -fno-omit-frame-pointer -w -fno-strict-aliasing -ffp-contract=off -I rt -o $d/v1 $d/v1.c -lm && prof $d v1
  fi
done
SH
TSN_BENCH_MACHINE=${TSN_BENCH_MACHINE:-$(python3 "$TSN/tools/ibx.py" default-machine bench)} bash "$TSN/tools/remote-run.sh" $W "OPT='${OPT:-}' SHOW_C='${SHOW_C:-}' V1='${V1:-}' ANNOTATE='${ANNOTATE:-}' REPEAT='${REPEAT:-20}' TOP='${TOP:-40}' bash run.sh"
