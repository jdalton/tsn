#!/bin/bash
# v2-libab.sh — the library workloads (bench/compare, group lib) built by two v2 compilers / runtimes, timed in turns on one machine.
#   tools/v2-libab.sh --snap <dir>                  keep this worktree's compiler, rt/ and lib as <dir> (an A for later)
#   A=<dir> tools/v2-libab.sh [names...]            A against this worktree (B=<dir>: against another snapshot)
#   ORDER=alt (default) | ab | ba: the order of A and B in each round. alt = AB, BA, AB, ...: on the pool machines consecutive runs
#   of a program with a large THP heap alternate fast / slow (~5%, yaml; same binary, the phase follows the parity of the run in
#   the sequence, gone with TSN2_GC_THP=0), so a fixed AB order handed one side the fast parity for a whole program (REPORT-v2ago
#   round 5); with alt each side gets both
#   RUNS=5: best of RUNS, A and B alternating; NODE=0: no Node column; OPTA= / OPTB=: TSN_V2_OPT of the builds;
#   BENVA= / BENVB=: more environment of that side's builds (`X=1 Y=2`, e.g. TSN_V2_ARRCB_SKIP=format);
#   LOGB=<pattern>: the lines of B's build log that match (e.g. BENVB=TSN_V2_STATS=inline LOGB=guarded)
#   PROF=1: after the table, a stack-sample profile of each B program (symbols by self time, with their callers); TOP=25 rows
#   KEEPC=<name>: the B programs' C (and, with PROF=1, the -g executables) stay on the machine in /data/home/<name>
#   GCT=1: below each row B's collections and allocations by layout (TSN2_GC_STATS=2), Node's --trace-gc totals, peak RSS of both (B under ENVB),
#   and a `mem:` line: A against B, peak RSS / system and user CPU ms / minor page faults (the least of 3 runs each)
#   ABCF=: more flags for gcc; ENVA= / ENVB=: environment of the runs (ENVB=TSN2_GC_STATS=1: the collector's statistics of B below each row; ENVA=: A's too, as `A gc:` lines)
#   RTM=same|2fold|none|ext (B side): B as one unit of a multi-unit program (-DTSN2_MULTI, as tools/v2-rt-obj.sh) linked with the
#   runtime unit rt/tsn2_rt.c (-ffunction-sections, --gc-sections) built per runtime configuration (the program's `#define
#   TSN2_<X> 1` lines) with gcc PGO: same / 2fold as RTPGO below; k<N>: N folds by name hash, each measured with the
#   merged profile of the other N-1 (gcov-tool merge: more training programs, still held out); none: no profile; ext: the profile of RTMPROF=<dir> (local;
#   <dir>/<configuration key>/rt.gcda, written by tools/v2-rt-obj.sh with V2_RTPGO_GEN: the corpus training). RTOPT / RTPART /
#   RTUCF as below. Prints `cctime <lib> <A: one file, gcc -O2> <B: the one unit + the prebuilt runtime> <profile>` lines.
#   RTMKEEP=<name> keeps RTM's training profiles on the machine: /data/home/<name>/<key>.gcda (+ <key>.defs; same: the store
#   tools/v2-rtpgo-cc.sh reads, e.g. RTM=same TRAINX=1 GATEONLY=1 RTMONLY=1: the workloads outside the table only, nothing timed),
#   with RTM=k<N> /data/home/<name>/lib/<library>/<key>.gcda: each library's held-out profile (tools/v2-libbench.sh HOLDOUT=)
#   RTMPER=1 (with RTM=same RTMKEEP): each program's own profile, /data/home/<name>/per/<program>/<key>.gcda (tools/v2-rtprof.sh merges
#   any subset); RTMCFG="net ossl ...": every B built in the configuration with these link sets added (a workload that does not use
#   them trains that configuration's runtime unit all the same). After the run: `config <program> <key> <defines>` lines.
#   RTPGO=same|2fold|none (B side, built split): B links a runtime unit (rt/tsn2_rt.c, -ffunction-sections, --gc-sections) built
#   once per runtime configuration with gcc PGO: trained by every B program's run (instrumented rt.o only), then rebuilt with
#   -fprofile-use (RTPART=1: -fprofile-partial-training; RTOPT: its extra flags, e.g. -O3; RTUCF: extra flags of B's program units — with
#   RTOPT=-march=x86-64-v3 they need it too: the pcall trampoline exists only without AVX). same: each program measured
#   with the profile of all; 2fold: the programs split in two halves by name hash, each measured with the other half's profile; none: the same build without a profile (the split cost alone).
#   Prints `cctime <lib> <A: single-file gcc -c> <B: make -j1 of the program's units, runtime prebuilt>` seconds lines.
#   RTPROF=same|2fold (B side, one file): gcc PGO of the runtime part of the one translation unit from a shared profile: every
#   B compiled in one fixed place ($R/cc/B.c, so the profile file has one name) with only the rt headers' functions
#   instrumented (-fprofile-exclude-files), run once; the profiles merged (gcov-tool merge; 2fold: per half), then each B
#   rebuilt -fprofile-use=<merged> -Wno-error=coverage-mismatch -fprofile-partial-training (same: all; 2fold: the other half's).
#   SPLIT=1: built as split programs (TSN_V2_SPLIT and the generated Makefile; MKA= / MKB=: make variables), GATE=1: the 15 programs of
#   bench/<name>/ (those with a main.go) too
#   FLA= / FLB=: gcc's optimisation flags (default -O2); PGOA= / PGOB=1|rt|prog: that side with gcc's profile feedback (instrumented
#   build, one run of the workload, build with the profile; rt / prog: only the runtime's / the program's functions instrumented),
#   PGOPART=1: with -fprofile-partial-training (w-ccflags, notes/perf-ds/raw/pgo.txt)
#   FCNT=1: B's runtime function entry counts of one run too (-finstrument-functions on the rt headers only, no-pie, mapped by
#   nm; every runtime function of the executable, 0 when not entered), printed at the end as `FCNT <library> <function> <count>` lines (tools/ago-rtheat.py)
#   HINTSA= / HINTSB=<dir>: AGO hint files for that side (TSN_V2_HINTS; tools/ago-profile.sh), AGOA= / AGOB=: its TSN_V2_AGO
#   TAILA= / TAILB=<dir>: <dir>/<library>.h appended to that side's generated C (tools/ago-rtheat.py --program: runtime functions
#   the program never entered redeclared cold)
#   Without names: every library but the -hinted / -perf / -ago variants. TSN_BENCH_MACHINE picks the machine (tools/ibx.py ids).
#   With PROF=1 the Node program is profiled too (--cpu-prof: self time by function); KEEPC also keeps what tools/v2-cexp.sh needs.
# Executables are cached on the machine by the text of their C and the runtime (/data/home/v2ab-cache, files older than 2 days removed).
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
snap() { mkdir -p $1/target/release; cp "$TSN/target/release/tsn" $1/target/release/; rm -rf $1/rt $1/lib; cp -r "$TSN/rt" $1/rt; mkdir -p $1/lib; cp -r "$TSN/lib/." $1/lib/; }
if [ "${1:-}" = --snap ]; then snap "$2"; exit 0; fi
W=$(mktemp -d); trap 'rm -rf $W' EXIT
if [ $# -eq 0 ]; then set -- $(python3 -c 'import json, sys; print(*[l["name"] for l in json.load(open(sys.argv[1]))])' "$TSN/bench/compare/libs/libs.json"); fi
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib --libs "$(IFS=,; echo "$*")" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; }
P=$W/pkg; rm -rf $P/tsnative
cp "$TSN/tools/v2-libs.sh" $P/tsn/tools/
for v in A B; do
  d=$P/$v; mkdir -p $d; s=${!v:-}
  if [ -n "$s" ]; then cp -r $s/target $s/rt $s/lib $d/; else snap $d; fi
  mkdir -p $d/tools; cp "$TSN/tools/v2-libs.sh" "$TSN/tools/rt-libs.sh" $d/tools/
  for l in icu net; do [ -f "$TSN/$l/target/release/libtsn_$l.a" ] && { mkdir -p $d/$l/target/release; ln -s ../../../../tsn/$l/target/release/libtsn_$l.a $d/$l/target/release/; }; done
done
rm -rf $P/tsn/target $P/tsn/rt $P/tsn/lib
# AGO (docs/ago-v2.md): HINTSA= / HINTSB= a hint directory for that side's builds (TSN_V2_HINTS), AGOA= / AGOB= its TSN_V2_AGO
for v in A B; do h=HINTS$v; [ -n "${!h:-}" ] && cp -r "${!h}" $P/hints$v; a=AGO$v; [ -n "${!a:-}" ] && echo "${!a}" > $P/ago$v; a=TAIL$v; [ -n "${!a:-}" ] && cp -r "${!a}" $P/tail$v; done
[ -n "${RTMPROF:-}" ] && cp -r "$RTMPROF" $P/rtmprof
python3 - $P <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    for w in json.load(open(p + "/manifest.json"))["workloads"]:
        f.write("%s %s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"], w["bundle_src"]))
PY
if [ -n "${GATE:-}" ]; then for d in "$TSN"/bench/*/; do n=$(basename $d); [ -f $d/main.ts ] && [ -f $d/main.go ] || continue
  g=$P/w/gate-$n/p; mkdir -p $g; { grep -qE '^(import|export) ' $d/main.ts || echo "export {};"; cat $d/main.ts; } > $g/main.ts
  echo '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "es2022", "noEmit": true }, "files": ["main.ts"] }' > $g/tsconfig.json
  echo "gate-$n p tsconfig.json main.ts" >> $P/list; done; fi
# TRAINX=1|all: training workloads outside the library table (x-*: built without type checking): every <dir>/bench.ts of
# $TSN_LIBS_ROOT/libtry/* (as tests/run-libs.sh finds it) whose name is not in bench/compare/libs/libs.json (its tsconfig.json's
# compilerOptions, files = bench.ts) and the bench/train workloads (x-t-*, below); all: also the tests/cases-npm programs importing
# none of the table. TRAINPICK=<file>: only the x-* programs whose id is a line of it (training-set size curves)
if [ -n "${TRAINX:-}" ] && [ "$TRAINX" != slow ]; then
  LR=${TSN_LIBS_ROOT:-$(cd "$(dirname "$(git -C "$TSN" rev-parse --path-format=absolute --git-common-dir)")/.." && pwd)/tsnative}
  table=" $(python3 -c 'import json, sys; print(*[l["name"] for l in json.load(open(sys.argv[1]))])' "$TSN/bench/compare/libs/libs.json") "
  echo $table | tr ' ' '\n' > $P/table
  for d in $LR/libtry/*/; do l=$(basename $d); [ -f $d/bench.ts ] || continue; case "$table" in *" $l "*) continue;; esac
    g=$P/w/x-$l/p; mkdir -p $g
    (cd $d && tar ch --exclude=.git --exclude='*.log' --exclude='src-upstream/node_modules/.cache' . ) | tar x -C $g
    python3 - $g <<'TC'
import json, sys
g = sys.argv[1]
try: c = json.load(open(g + "/tsconfig.json")).get("compilerOptions", {})
except Exception: c = {"target": "es2022", "module": "esnext", "moduleResolution": "bundler", "strict": True, "allowImportingTsExtensions": True}
c.pop("types", None)
json.dump({"compilerOptions": c, "files": ["bench.ts"]}, open(g + "/tsconfig.bench.json", "w"))
TC
    echo "x-$l p tsconfig.bench.json bench.ts" >> $P/list; done
fi
if [ "${TRAINX:-}" = all ]; then
  cp -rL "$TSN/tests/cases-npm/node_modules" $P/npm_modules 2>/dev/null
  pat="highlight.js|date-fns|fflate|lru-cache|minimatch|mitt|noble|partial-json|uuid|yaml|colord|destr|entities|fuse.js|htmlparser2|jsonc-parser|minisearch|'ms'|p-queue|path-to-regexp|scule|smol-toml|ufo|ulid|valibot|marked|superstruct"
  for src in "$TSN"/tests/cases-npm/*/; do n=$(basename $src); [ -f $src/main.ts ] && [ ! -f $src/expect-reject.txt ] || continue; grep -qE "$pat" $src/*.ts && continue
    g=$P/w/x-npm-$n/p; mkdir -p $g; cp $src/*.ts $g/; ln -s ../../../npm_modules $g/node_modules
    echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "allowImportingTsExtensions": true, "noEmit": true }, "files": ["main.ts"] }' > $g/tsconfig.json
    echo "x-npm-$n p tsconfig.json main.ts" >> $P/list; done
fi
if [ -n "${TRAINX:-}" ]; then
  # bench/train/<name>/bench.ts (bench/train/README.md, tools/v2-trainbench.sh): library workloads outside the table, their npm
  # packages in bench/train/node_modules; not the _fail / _slow ones. TRAINX=legacy: without them (the set before w-v2train)
  if [ "$TRAINX" != legacy ] && [ -d "$TSN/bench/train/node_modules" ]; then mkdir -p $P/train; cp -r "$TSN/bench/train/node_modules" $P/train/node_modules   # (a real node_modules: packages find their dependencies from their own path)
    # TRAINX=slow: only bench/train/_slow/<name> (x-t-<name>; e.g. TRAINX=slow PROF=1 A=<snap> tools/v2-libab.sh x-t-rrule)
    for src in $([ "$TRAINX" = slow ] && ls "$TSN"/bench/train/_slow/*/bench.ts || ls "$TSN"/bench/train/[!_]*/bench.ts); do d=$(dirname $src); n=$(basename $d); g=$P/w/x-t-$n/p; mkdir -p $g; cp $d/*.ts $g/; ln -s ../../../train/node_modules $g/node_modules
      cp "$TSN/bench/train/tsconfig.json" $g/; echo "x-t-$n p tsconfig.json bench.ts" >> $P/list; done; fi
fi
[ -n "${TRAINPICK:-}" ] && { awk 'NR == FNR { k[$1] = 1; next } $1 !~ /^x-/ || ($1 in k)' "$TRAINPICK" $P/list > $P/list2; mv $P/list2 $P/list; }
[ -n "${GATEONLY:-}" ] && { grep '^gate-\|^x-' $P/list > $P/list2; mv $P/list2 $P/list; }   # (GATEONLY=1: only those)
cat > $P/samp.c <<'C'
#define _GNU_SOURCE
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/time.h>
#include <ucontext.h>
#include <dlfcn.h>
#include <link.h>
#define D 6
#define N (1 << 20)
static unsigned long pc[N][D]; static volatile long np; static unsigned long base, top;
static void on(int s, siginfo_t *i, void *c) {
  (void)s; (void)i; if (np >= N) return;
  greg_t *g = ((ucontext_t *)c)->uc_mcontext.gregs; unsigned long *f = pc[np++], fp = g[REG_RBP], sp = g[REG_RSP]; memset(f, 0, sizeof pc[0]);
  f[0] = g[REG_RIP];
  for (int k = 1; k < D && fp >= sp && fp + 16 <= top && !(fp & 7); k++) { f[k] = ((unsigned long *)fp)[1]; unsigned long n = ((unsigned long *)fp)[0]; if (n <= fp) break; fp = n; }
}
static int cb(struct dl_phdr_info *in, size_t sz, void *d) { (void)sz; (void)d; if (!base && in->dlpi_name[0] == 0) base = in->dlpi_addr; return 0; }
static void fin(void) {
  struct itimerval z = {{0, 0}, {0, 0}}; setitimer(ITIMER_PROF, &z, 0);
  FILE *o = fopen(getenv("SAMP_OUT"), "a"); if (!o) return;
  for (long k = 0; k < np; k++) { for (int j = 0; j < D && pc[k][j]; j++) {
    Dl_info di; unsigned long a = pc[k][j];
    if (dladdr((void *)a, &di) && (unsigned long)di.dli_fbase != base && strstr(di.dli_fname, ".so")) fprintf(o, "lib:%s ", di.dli_sname ? di.dli_sname : "?"); else fprintf(o, "%lx ", a - base); }
    fprintf(o, "\n"); }
  fclose(o);
}
__attribute__((constructor)) static void init(void) {
  dl_iterate_phdr(cb, 0); top = (unsigned long)__builtin_frame_address(0) + (1 << 20);
  FILE *m = fopen("/proc/self/maps", "r"); char l[512]; unsigned long a, b; while (m && fgets(l, sizeof l, m)) if (strstr(l, "[stack]") && sscanf(l, "%lx-%lx", &a, &b) == 2) top = b; if (m) fclose(m);
  struct sigaction sa; memset(&sa, 0, sizeof sa); sa.sa_sigaction = on; sa.sa_flags = SA_SIGINFO | SA_RESTART; sigaction(SIGPROF, &sa, 0);
  struct itimerval t = {{0, 1000}, {0, 1000}}; setitimer(ITIMER_PROF, &t, 0); atexit(fin);
}
C
cat > $P/rep.py <<'PY'
import bisect, collections, re, subprocess, sys
exe, samples, top = sys.argv[1], sys.argv[2], int(sys.argv[3])
nm = dict(re.findall(r"^TSN2_FNSYM\(([0-9a-f]{16}), \"([^\"]*)\"", open(sys.argv[4], errors="replace").read(), re.M))
syms = []
for l in subprocess.run(["nm", "-n", exe], stdout=subprocess.PIPE, text=True).stdout.split("\n"):
    t = l.split()
    if len(t) == 3 and t[1] in "tTwW": syms.append((int(t[0], 16), t[2]))
ad = [s[0] for s in syms]
def sym(x):
    if x.startswith("lib:"): return x[4:]
    k = bisect.bisect_right(ad, int(x, 16)) - 1
    if k < 0: return "?"
    m = re.match(r"[a-z]_([0-9a-f]{16})", syms[k][1])
    return "%s[%s]" % (nm[m.group(1)], syms[k][1]) if m and m.group(1) in nm else syms[k][1]
self_, callers, pcs, n, incl = collections.Counter(), collections.defaultdict(collections.Counter), collections.Counter(), 0, collections.Counter()
for l in open(samples):
    f = l.split()
    if not f: continue
    n += 1; s = [sym(x) for x in f]; self_[s[0]] += 1
    callers[s[0]][" < ".join(s[1:3])] += 1
    if not f[0].startswith("lib:"): pcs[f[0]] += 1
print("samples %d" % n)
for k, c in self_.most_common(top): print("%6.2f%%  %-50s %s" % (100.0 * c / n, k, "; ".join("%s %.1f" % (a[:60], 100.0 * x / n) for a, x in callers[k].most_common(3))))
u = list(pcs)
out = subprocess.run(["addr2line", "-f", "-e", exe] + ["0x" + p for p in u], stdout=subprocess.PIPE, text=True).stdout.split("\n") if u else []
inl, lines = collections.Counter(), collections.Counter()
for k, p in enumerate(u): inl[out[2 * k]] += pcs[p]; lines[out[2 * k + 1].split("/")[-1].split(" (")[0]] += pcs[p]
print("-- innermost (inlined helpers as themselves): " + ", ".join("%s %.1f" % (k, 100.0 * c / n) for k, c in inl.most_common(top)))
print("-- lines: " + ", ".join("%s %.1f" % (k, 100.0 * c / n) for k, c in lines.most_common(top)))
PY
cat > $P/nrep.py <<'PY'
import collections, glob, json, sys
self_, tot = collections.Counter(), 0
for p in glob.glob(sys.argv[1] + "/*.cpuprofile"):
    d = json.load(open(p)); nm = {}
    for n in d["nodes"]:
        c = n["callFrame"]; nm[n["id"]] = "%s %s:%d" % (c["functionName"] or "(anonymous)", c["url"].split("/")[-1], c["lineNumber"] + 1)
    for i, t in zip(d["samples"], d["timeDeltas"]): self_[nm[i]] += t; tot += t
print("total %.1f ms" % (tot / 1000))
for k, c in self_.most_common(int(sys.argv[2])): print("%6.2f%% %9.1f ms  %s" % (100.0 * c / tot, c / 1000, k))
PY
cat > $P/gct.py <<'PY'
# gct.py <B> <node> <bundle>: the collector's statistics and allocation histogram of B, peak RSS of B and Node, Node's --trace-gc totals
import os, re, subprocess, sys
def run(a, **e):
    r = subprocess.Popen(a, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=dict(os.environ, **e)); o = r.stdout.read().decode(errors="replace"); _, _, u = os.wait4(r.pid, 0); return o, u.ru_maxrss / 1024
o, _ = run([sys.argv[1]], TSN2_GC_STATS="2"); _, rss = run([sys.argv[1]])
for l in o.split("\n"):
    if l.startswith("gc:"): print("   " + l)
if os.path.exists(sys.argv[3]):
    o, _ = run([sys.argv[2], "--trace-gc", sys.argv[3]]); _, nrss = run([sys.argv[2], sys.argv[3]]); last, al, n, ms = None, 0.0, {}, {}
    for m in re.finditer(r"ms: (Scavenge|Mark-Compact)[^\n]*? ([0-9.]+) \([0-9.]+\) -> ([0-9.]+) \([0-9.]+\) MB[^\n]*?, ([0-9.]+) / ", o):
        k, a, b, t = m.group(1), float(m.group(2)), float(m.group(3)), float(m.group(4)); al += a - (last or 0); last = b; n[k] = n.get(k, 0) + 1; ms[k] = ms.get(k, 0) + t
    print("   node gc: %s; allocated %.1f MB (until the last collection)" % (", ".join("%d %s %.1f ms" % (n[k], k, ms[k]) for k in n) or "none", al))
    print("   rss: B %.1f MB, node %.1f MB" % (rss, nrss))
else: print("   rss: B %.1f MB" % rss)
# A against B (A under ENVA, B under ENVB): peak RSS (the median of 3 runs: with transparent huge pages a run now and then
# has much less), system and user CPU time and minor page faults (the least of the 3); the runs in turns
if len(sys.argv) > 4 and os.path.exists(sys.argv[4]):
    ea, eb = (dict(kv.split("=", 1) for kv in os.environ.get(k, "").split() if "=" in kv) for k in ("GCT_ENVA", "GCT_ENVB"))
    def use(x, e):
        r = subprocess.Popen([x], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict({k: v for k, v in os.environ.items() if k not in eb}, **e)); _, _, u = os.wait4(r.pid, 0); return (u.ru_maxrss / 1024, u.ru_stime * 1e3, u.ru_utime * 1e3, u.ru_minflt)
    m = {4: [], 1: []}
    for i in range(3):
        for k in (4, 1): m[k].append(use(sys.argv[k], ea if k == 4 else eb))
    m = {k: (sorted(x[0] for x in v)[1],) + tuple(min(x[j] for x in v) for j in (1, 2, 3)) for k, v in m.items()}
    print("   mem: A rss %.1f MB sys %.0f ms user %.0f ms faults %d; B rss %.1f MB sys %.0f ms user %.0f ms faults %d; B/A rss %.3f" % (m[4] + m[1] + (m[1][0] / m[4][0],)))
PY
cat > $P/fcnt.c <<'C'
// FCNT=1: function entry counts (-finstrument-functions), written as `<address %016lx> <count>` lines to $FCNT_OUT at exit
#include <stdio.h>
#include <stdlib.h>
#define FN __attribute__((no_instrument_function))
#define N (1 << 17)
static void *key[N]; static unsigned long cnt[N];
FN void __cyg_profile_func_enter(void *f, void *c) {
  unsigned long h = ((unsigned long)f >> 4) * 0x9E3779B97F4A7C15ul >> 47;
  for (;; h = (h + 1) & (N - 1)) { if (key[h] == f) { cnt[h]++; return; } if (!key[h]) { key[h] = f; cnt[h] = 1; return; } }
}
FN void __cyg_profile_func_exit(void *f, void *c) {}
FN static void dump(void) { const char *p = getenv("FCNT_OUT"); FILE *o = p ? fopen(p, "w") : 0; if (!o) return;
  for (int i = 0; i < N; i++) if (key[i]) fprintf(o, "%016lx %lu\n", (unsigned long)key[i], cnt[i]); fclose(o); }
FN __attribute__((constructor)) static void init(void) { atexit(dump); }
C
cat > $P/pmatch.py <<'PY'
# gcc's -fprofile-use warnings of the runtime unit (stdin), counted by function: how much of the profile was usable
import re, sys
k = {"used with moved lines": set(), "control flow changed (profile dropped)": set(), "no profile": set()}
for l in sys.stdin:
    m = re.search(r"function ‘([^’]*)’", l)
    if not m: continue
    if "source locations" in l: k["used with moved lines"].add(m.group(1))
    elif "control flow of function" in l or "number of counters" in l: k["control flow changed (profile dropped)"].add(m.group(1))
    elif "not found in profile data" in l: k["no profile"].add(m.group(1))
print("profile match: " + ", ".join("%s %d" % (a, len(b)) for a, b in k.items()))
PY
cat > $P/build.sh <<'SH'
# build.sh <id> <dir> <tsconfig> <entry>
R=$PWD; ID=${1#lib-}; D=$R/w/$1; case $1 in x-*) export TSN_NO_TYPECHECK=1;; esac; O=$D/o; mkdir -p $O; cd $D/$2; C=/data/home/v2ab-cache; mkdir -p $C
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
[ "$NODE" = 0 ] || bun build $4 --target=node --format=esm --outfile $O/bundle.mjs > $O/bun.log 2>&1
one() { # one <variant> <opt> <out> <flags>
  T=$R/$1; local be=BENV$1; be=${!be:-}; [ $1 = P ] && be=${BENVB:-}
  if [ -n "$SPLIT" ] || { [ -n "$RTPGO" ] && [ $1 = B ]; }; then   # (no cache: make and its variables decide; RTPGO: B only)
    local mk=MK$1
    env $be TSN_V2_HINTS=$([ -d $R/hints$1 ] && echo $R/hints$1) TSN_V2_AGO=$(cat $R/ago$1 2>/dev/null) TSN_LIB=$T/lib TSN_V2=1 TSN_V2_OPT="$2" TSN_OUT=$O/$1.c TSN_V2_SPLIT=$O/$1s timeout 600 $T/target/release/tsn build $CONF > $O/$1.log 2>&1 || { echo "$1: build: $(grep -v '^$' $O/$1.log | head -2)" >> $O/fail; return; }
    if [ -n "$RTPGO" ] && [ $1 = B ]; then   # RTPGO: the instrumented runtime unit, shared by the programs of its fold
      local Sd=$O/Bs libs=$(echo $(bash $T/tools/v2-libs.sh $O/$1.c))
      local cmd=$(cd $Sd && make -n -B rt.o RT=$T/rt CFLAGS="-O2 $ABCF ${RTOPT:-}" | grep -- '-c .*tsn2_rt[.]c')
      local key=$(echo "$cmd" | sha1sum | cut -c1-12) f=$(( $(echo $ID | cksum | cut -d' ' -f1) % 2 )); [ "$RTPGO" = same ] && f=0
      local K=$R/rtpgo/$key.$f; mkdir -p $K; echo "$cmd" > $R/rtpgo/$key.cmd; echo "$ID $key $f" >> $R/rtpgo/members
      ( flock 9; [ -f $K/rt.o ] || (cd $K && eval "$cmd -ffunction-sections -fdata-sections $([ "$RTPGO" = none ] || echo -fprofile-generate -fprofile-update=atomic)") > $K/gen.log 2>&1 ) 9> $K.lock
      [ -f $K/rt.o ] || { echo "B: rtpgo gen: $(head -3 $K/gen.log)" >> $O/fail; return; }
      cp $K/rt.o $Sd/rt.o; touch $Sd/rt.o
      make -s -C $Sd -j4 RT=$T/rt CFLAGS="-O2 $ABCF ${RTUCF:-}" LIBS="$libs" LDFLAGS="-fprofile-generate -Wl,--gc-sections" prog > $O/Bcc.log 2>&1 || { echo "B: cc: $(head -3 $O/Bcc.log)" >> $O/fail; return; }
      [ "$RTPGO" = none ] || timeout 300 $Sd/prog > $O/rtpgo-train.out 2>&1 || echo "B: rtpgo-train rc=$?" >> $O/fail
      ln -sf $Sd/prog $O/$3; return
    fi
    make -s -C $O/$1s -j4 RT=$T/rt CFLAGS="-O2 $ABCF" LIBS="$(echo $(bash $T/tools/v2-libs.sh $O/$1.c))" "${!mk:-NONE=}" > $O/$1cc.log 2>&1 || { echo "$1: cc: $(head -3 $O/$1cc.log)" >> $O/fail; return; }
    ln -sf $O/$1s/prog $O/$3; return
  fi
  [ -f $O/$1.c ] || env $be TSN_V2_HINTS=$([ -d $R/hints$1 ] && echo $R/hints$1) TSN_V2_AGO=$(cat $R/ago$1 2>/dev/null) TSN_LIB=$T/lib TSN_V2=1 TSN_V2_OPT="$2" TSN_OUT=$O/$1.c TSN_DEPFILE=$O/$1.deps timeout 600 $T/target/release/tsn build $CONF > $O/$1.log 2>&1 || { rm -f $O/$1.c; echo "$1: build: $(grep -v '^$' $O/$1.log | head -2)" >> $O/fail; return; }
  [ -f $O/$1.c ] && [ -f $R/tail$1/$ID.h ] && ! grep -q '^// ago-rtheat tail' $O/$1.c && { echo '// ago-rtheat tail'; cat $R/tail$1/$ID.h; } >> $O/$1.c
  if [ -n "$RTM" ] && [ $1 = B ] && [ -f $O/B.c ]; then   # RTM: the runtime unit of B's configuration (instrumented: + its training run)
    # RTMCFG="net ossl ...": B gets these link sets too (training a larger runtime configuration with a program that needs less)
    for l in $RTMCFG; do grep -q "^#define TSN2_${l^^} 1$" $O/B.c || sed -i "1i // tsn2-link: $l\n#define TSN2_${l^^} 1" $O/B.c; done
    local defs=$(grep -E '^#define TSN2_[A-Z0-9_]+ 1$' $O/B.c | awk '{ print "-D" $2 "=1" }' | LC_ALL=C sort -u | tr '\n' ' ')
    local key=$(echo "$defs" | md5sum | cut -c1-12) f=$(( $(echo $ID | cksum | cut -d' ' -f1) % 2 )) libs=$(bash $T/tools/v2-libs.sh $O/B.c)
    case $RTM in 2fold) ;; k[0-9]*) f=$(( $(echo $ID | cksum | cut -d' ' -f1) % ${RTM#k} ));; *) f=0;; esac
    local K=$R/rtm/$key.$f gen="-fprofile-generate -fprofile-update=atomic"; case $RTM in none|ext) gen=;; esac
    mkdir -p $K; echo "$defs" > $R/rtm/$key.defs; echo "$ID $key $f" >> $R/rtm/members
    ( flock 9; [ -f $K/rtg.o ] || { cd $K && ln -sfn $T/rt v2 && gcc -O2 -w $defs -DTSN2_MULTI -DTSN2_RT_IMPL -I v2 -ffunction-sections -fdata-sections $gen -c v2/tsn2_rt.c -o rt.o && gcc -r -nostdlib -o rtg.o rt.o $([ -n "$gen" ] && gcc -print-file-name=libgcov.a); } > $K/gen.log 2>&1 ) 9> $K.lock
    [ -f $K/rtg.o ] || { echo "B: rtm gen: $(head -3 $K/gen.log)" >> $O/fail; return; }
    [ -n "$gen" ] || return
    timeout 900 gcc -O2 -w $ABCF -DTSN2_MULTI -I $T/rt -o $O/Bgen $O/B.c $K/rtg.o $libs -lm > $O/Bgen.log 2>&1 || { echo "B: rtm cc: $(head -3 $O/Bgen.log)" >> $O/fail; return; }
    # RTMPER=1: the program's own profile ($O/gp/rt.gcda, GCOV_PREFIX), not added to its fold's: any subset is merged later (tools/v2-rtprof.sh)
    if [ -n "$RTMPER" ]; then rm -rf $O/gp; GCOV_PREFIX=$O/gp timeout 300 $O/Bgen > /dev/null 2>&1 || echo "B: rtm train rc=$?" >> $O/fail; [ -f $O/gp$K/rt.gcda ] && mv $O/gp$K/rt.gcda $O/gp/rt.gcda; return; fi
    timeout 300 $O/Bgen > /dev/null 2>&1 || echo "B: rtm train rc=$?" >> $O/fail
    return
  fi
  if [ -n "$RTPROF" ] && [ $1 = B ] && [ -f $O/B.c ]; then   # RTPROF: the runtime-only instrumented build and its run
    local f=$(( $(echo $ID | cksum | cut -d' ' -f1) % 2 )) libs=$(bash $T/tools/v2-libs.sh $O/B.c); [ "$RTPROF" = same ] && f=0
    mkdir -p $R/rtprof $R/cc; echo "$ID $f" >> $R/rtprof/members
    ( flock 9; cp $O/B.c $R/cc/B.c && cd $R/cc && timeout 900 gcc -O2 -w $ABCF -I $T/rt -fprofile-exclude-files='/cc/B[.]c$' -fprofile-generate=$R/rtprof/$ID -fprofile-update=atomic -c B.c -o B.o && gcc -fprofile-generate -o $O/Bgen B.o $libs -lm ) 9> $R/cc.lock > $O/Bgen.log 2>&1 || { echo "B: rtprof gen: $(head -3 $O/Bgen.log)" >> $O/fail; return; }
    timeout 300 $O/Bgen > /dev/null 2>&1 || echo "B: rtprof train rc=$?" >> $O/fail
    return
  fi
  local fl=FL$1 pg=PGO$1; fl=${!fl:--O2}; pg=${!pg:-}
  local h=$( (sed "s#$R/$1/##g" $O/$1.c; cat $T/rt/*.h $T/rt/*.c 2>/dev/null; echo "$ABCF $4 $fl $pg $PGOPART") | sha1sum | cut -c1-24); local e=$C/$h
  [ -x $e ] || {
    local t=$e.$BASHPID libs=$(bash $T/tools/v2-libs.sh $O/$1.c)
    if [ -n "$pg" ]; then   # PGO (w-ccflags): instrumented build, one run of the workload, build with the profile. PGOx=rt: only the
      # runtime's functions (rt headers) instrumented, =prog: only the program's (the generated .c); PGOPART=1: -fprofile-partial-training
      local pd=$O/pgo$1 sel=; rm -rf $pd
      case $pg in rt) sel="-fprofile-exclude-files=/o/[AB][.]c\$";; prog) sel="-fprofile-filter-files=/o/[AB][.]c\$";; esac
      timeout 900 gcc $fl -w $ABCF $4 $sel -fprofile-generate=$pd -fprofile-update=atomic -I $T/rt -o $t $O/$1.c $libs -lm > $O/$1cc.log 2>&1 || { echo "$1: pgo-gen: $(head -3 $O/$1cc.log)" >> $O/fail; return; }
      timeout 300 $t > $O/pgo$1.out 2> $O/pgo$1.err || { echo "$1: pgo-train rc=$?" >> $O/fail; rm -f $t; return; }
      rm -f $t; fl="$fl -fprofile-use=$pd -fprofile-correction -Wno-missing-profile ${PGOPART:+-fprofile-partial-training}"
    fi
    timeout 900 gcc $fl -w $ABCF $4 -I $T/rt -o $t $O/$1.c $libs -lm > $O/$1cc.log 2>&1 && mv $t $e || { echo "$1: cc: $(head -3 $O/$1cc.log)" >> $O/fail; return; }
  }
  if [ -n "$FCNT" ] && [ $1 = B ] && [ "$3" = B ]; then   # FCNT=1: the runtime's function entry counts of one run
    timeout 900 gcc -O1 -w $ABCF -no-pie -finstrument-functions -finstrument-functions-exclude-file-list=/o/A.c,/o/B.c,fcnt.c -I $T/rt -o $O/fc $O/$1.c $R/fcnt.c $(bash $T/tools/v2-libs.sh $O/$1.c) -lm > $O/fccc.log 2>&1 && FCNT_OUT=$O/fc.raw timeout 900 $O/fc > /dev/null 2>&1
    [ -f $O/fc.raw ] && nm $O/fc | awk 'NR == FNR { c[$1] = $2; next } $2 ~ /^[tTwW]$/ && $3 ~ /tsn2/ { print $3, ($1 in c) ? c[$1] : 0 }' $O/fc.raw - > $O/fcnt.txt
  fi
  touch $e; ln -sf $e $O/$3
}
CONF=$3
one A "$OPTA" A "" & one B "$OPTB" B "" & [ -n "$PROF" ] && { wait; one B "$OPTB" P "-g -fno-omit-frame-pointer"; }
wait
SH
cat > $P/run.sh <<'SH'
export PATH=/data/home/.local/bin:/data/home/.bun/bin:$PATH
NJ=node; [ -x /data/home/node24/bin/node ] && NJ=/data/home/node24/bin/node
find /data/home/v2ab-cache -type f -mtime +1 -delete 2>/dev/null
xargs -P 5 -L 1 bash build.sh < list
if [ -n "$RTM" ] && [ -d rtm ] && [ -z "$RTMONLY" ]; then   # the runtime units with their profiles, then every B linked with its own
  for K in rtm/*.[0-9]; do b=$(basename $K); key=${b%.*}; defs=$(cat rtm/$key.defs); prof=
    # (the unit is compiled as v2/tsn2_rt.c -> rt.o with the profile rt.gcda next to it, in training and in use alike: gcc keys the
    # profile of a static function by the file name as written and the output's name)
    rm -rf $K/u; mkdir -p $K/u; ln -sfn $R0/B/rt $K/u/v2
    case $RTM in none) ;; ext) g=rtmprof/$key.gcda; [ -f $g ] || g=rtmprof/$key/rt.gcda; [ -f $g ] || g=rtmprof/rt.gcda; if [ -f $g ]; then cp $g $K/u/rt.gcda; prof=1; else echo "rtm: no corpus profile for the configuration '$defs' ($key)"; fi;; *) [ -f $K/rt.gcda ] && { cp $K/rt.gcda $K/u/rt.gcda; prof=1; };; esac
    (cd $K/u && gcc -O2 ${RTOPT:-} $defs -DTSN2_MULTI -DTSN2_RT_IMPL -I v2 -ffunction-sections -fdata-sections ${prof:+-fprofile-use -fprofile-correction -Wmissing-profile -Wno-error=coverage-mismatch} ${prof:+${RTPART:+-fprofile-partial-training}} -c v2/tsn2_rt.c -o rt.o > ../use.log 2>&1 && cp rt.o ../rtu.o) || echo "rtm use $K: $(grep -m3 error $K/use.log)"
    [ -n "$prof" ] && echo "rtm $b: $(python3 $R0/pmatch.py < $K/use.log)"
      done
  case $RTM in k[0-9]*)   # kN: per fold u the merged profile of the other folds (rtm/<key>.c<u>)
    for K in rtm/*.[0-9]; do b=$(basename $K); key=${b%.*}; u=${b##*.}; C=rtm/$key.c$u; m=; rm -rf $C; defs=$(cat rtm/$key.defs)
      for V in rtm/$key.[0-9]; do [ "$V" = "$K" ] && continue; [ -f $V/rt.gcda ] || continue; rm -rf $V.g; mkdir -p $V.g; cp $V/rt.gcda $V.g/
        if [ -z "$m" ]; then mkdir -p $C; cp $V/rt.gcda $C/; m=1; else rm -rf $C.t; gcov-tool merge -o $C.t $C $V.g > /dev/null 2>&1 && cp $C.t/rt.gcda $C/rt.gcda; fi
      done
      [ -n "$m" ] || continue; ln -sfn $R0/B/rt $C/v2
      (cd $C && gcc -O2 ${RTOPT:-} -w $defs -DTSN2_MULTI -DTSN2_RT_IMPL -I v2 -ffunction-sections -fdata-sections -fprofile-use -fprofile-correction -Wno-missing-profile ${RTPART:+-fprofile-partial-training} -c v2/tsn2_rt.c -o rt.o > use.log 2>&1 && cp rt.o rtu.o) || echo "rtm use $C: $(head -3 $C/use.log)"
    done;;
  esac
  while read id dir rest; do id=${id#lib-}; O=$PWD/w/lib-$id/o; [ -d $O ] || O=$PWD/w/$id/o; read _ key f < <(grep "^$id " rtm/members | head -1); [ -n "$key" ] || continue
    u=$f; [ "$RTM" = 2fold ] && [ -f rtm/$key.$((1 - f))/rtu.o ] && u=$((1 - f)); K=$PWD/rtm/$key.$u
    case $RTM in k[0-9]*) [ -f rtm/$key.c$f/rtu.o ] && { K=$PWD/rtm/$key.c$f; u=c$f; };; esac
    [ -f $K/rtu.o ] || { echo "B: no rtu.o" >> $O/fail; rm -f $O/B; continue; }
    libs=$(bash $R0/B/tools/v2-libs.sh $O/B.c); la=$(bash $R0/A/tools/v2-libs.sh $O/A.c 2>/dev/null)
    /usr/bin/time -f %e -o $O/tb gcc -O2 -w $ABCF ${RTUCF:-} -DTSN2_MULTI -I $R0/B/rt -o $O/Bm $O/B.c $K/rtu.o $libs -lm -Wl,--gc-sections > $O/Bm.log 2>&1 || { echo "B: rtm link: $(head -3 $O/Bm.log)" >> $O/fail; rm -f $O/B; continue; }
    ln -sf $O/Bm $O/B; /usr/bin/time -f %e -o $O/ta gcc -O2 -w $ABCF -I $R0/A/rt -o $O/Ax $O/A.c $la -lm > /dev/null 2>&1; rm -f $O/Ax
    echo "$id $(tail -1 $O/ta) $(tail -1 $O/tb) $([ $u = $f ] && echo same || echo other)" >> rtm/cctime
  done < list
fi
if [ -n "$RTMKEEP" ] && [ -d rtm ]; then   # RTMKEEP=<name>: the training profiles stay on the machine (/data/home/<name>/<key>/)
  mkdir -p /data/home/$RTMKEEP
  [ -n "$RTMPER" ] && while read id key f; do g=w/lib-$id/o/gp/rt.gcda; [ -f $g ] || g=w/$id/o/gp/rt.gcda; [ -f $g ] && mkdir -p /data/home/$RTMKEEP/per/$id && cp $g /data/home/$RTMKEEP/per/$id/$key.gcda && cp rtm/$key.defs /data/home/$RTMKEEP/; done < rtm/members
  case $RTM in
    k[0-9]*) while read id key f; do [ -f rtm/$key.c$f/rt.gcda ] && mkdir -p /data/home/$RTMKEEP/lib/$id && cp rtm/$key.c$f/rt.gcda /data/home/$RTMKEEP/lib/$id/$key.gcda; done < rtm/members;;
    *) for K in rtm/*.0; do k=$(basename $K .0); [ -f $K/rt.gcda ] && cp $K/rt.gcda /data/home/$RTMKEEP/$k.gcda && cp rtm/$k.defs /data/home/$RTMKEEP/; done;;
  esac
  echo "rtm profiles kept in /data/home/$RTMKEEP: $(ls /data/home/$RTMKEEP | tr '\n' ' ')"
fi
[ -f rtm/members ] && while read id key f; do echo "config $id $key $(cat rtm/$key.defs)"; done < rtm/members
# a training workload (x-*) that loads a table library, directly or through a dependency (the files tsn read: TSN_DEPFILE, and the
# paths named in the C): `overlap <id> <libraries>`; tools/v2-rtprof.sh refuses to train on a set with such a line
[ -f table ] && while read id rest; do case $id in x-*) ;; *) continue;; esac
  o=$(cat w/$id/o/*.deps w/$id/o/*.c 2>/dev/null | grep -oE 'node_modules/(@[A-Za-z0-9_.-]+/)?[A-Za-z0-9_.-]+' | sed 's,^node_modules/,,' | sort -u | grep -Fxf table | tr '\n' ' ')
  [ -n "$o" ] && echo "overlap $id $o"; done < list
[ -n "$RTMONLY" ] && { while read id rest; do f=w/$id/o/fail; [ -f $f ] && { echo "== ${id#lib-}"; head -6 $f | cut -c1-300; }; done < list; exit 0; }
if [ -n "$RTPROF" ] && [ -d rtprof ]; then   # merge per fold, then every B rebuilt with its fold's profile (serially, in cc/)
  for f in 0 1; do m=; for id in $(awk -v f=$f '$2 == f { print $1 }' rtprof/members); do [ -d rtprof/$id ] || continue
      if [ -z "$m" ]; then cp -r rtprof/$id rtprof/m$f; m=1; else gcov-tool merge -o rtprof/t$f rtprof/m$f rtprof/$id > /dev/null 2>&1 && rm -rf rtprof/m$f && mv rtprof/t$f rtprof/m$f; fi
    done; done
  ls -R rtprof/m0 rtprof/m1 2>/dev/null | head -4
  while read id dir rest; do id=${id#lib-}; O=$PWD/w/lib-$id/o; [ -d $O ] || O=$PWD/w/$id/o; f=$(awk -v i=$id '$1 == i { print $2; exit }' rtprof/members); [ -n "$f" ] || continue
    u=$f; [ "$RTPROF" = 2fold ] && [ -d rtprof/m$((1 - f)) ] && u=$((1 - f)); P=$PWD/rtprof/m$u; libs=$(bash $PWD/B/tools/v2-libs.sh $O/B.c)
    (cp $O/B.c cc/B.c && cd cc && timeout 900 gcc -O2 -w $ABCF -I $R0/B/rt -fprofile-use=$P -fprofile-correction -Wno-error=coverage-mismatch -Wno-missing-profile -fprofile-partial-training -c B.c -o B.o && gcc -o $O/Bprof B.o $libs -lm) > $O/Buse.log 2>&1 && ln -sf $O/Bprof $O/B || { echo "B: rtprof use: $(grep -m3 error $O/Buse.log)" >> $O/fail; rm -f $O/B; }
    grep -c "coverage mismatch\|profile count data file not found" $O/Buse.log | sed "s/^/rtprof $id fold $u warnings /"
  done < list
fi
if [ -n "$RTPGO" ] && [ -d rtpgo ]; then   # the runtime units with the profiles, then every B relinked with its fold's
  for K in rtpgo/*.[01]; do key=$(basename $K .0); key=${key%.1}; (cd $K && mv rt.o gen.o && eval "$(cat ../$key.cmd) -ffunction-sections -fdata-sections $([ "$RTPGO" = none ] && echo -DTSN2_NOPROF ||echo -fprofile-use) -fprofile-correction -Wno-missing-profile ${RTPART:+-fprofile-partial-training}" > use.log 2>&1) || echo "rtpgo use $K: $(head -3 $K/use.log)"; done
  while read id dir rest; do id=${id#lib-}; O=$PWD/w/lib-$id/o; [ -d $O ] || O=$PWD/w/$id/o; read _ key f < <(grep "^$id " rtpgo/members | head -1); [ -n "$key" ] || continue
    u=$f; [ "$RTPGO" = 2fold ] && [ -f rtpgo/$key.$((1 - f))/rt.o ] && u=$((1 - f)); [ -f rtpgo/$key.$u/rt.o ] || { echo "B: no rt.o" >> $O/fail; rm -f $O/B; continue; }
    cp rtpgo/$key.$u/rt.o $O/Bs/rt.o; touch $O/Bs/rt.o; rm -f $O/Bs/prog
    find $O/Bs -name '*.o' ! -name rt.o -delete; libs=$(echo $(bash $PWD/B/tools/v2-libs.sh $O/B.c))
    /usr/bin/time -f %e -o $O/tb make -s -C $O/Bs -j1 RT=$PWD/B/rt CFLAGS="-O2 $ABCF ${RTUCF:-}" LIBS="$libs" LDFLAGS=-Wl,--gc-sections prog > $O/Bcc2.log 2>&1; tb=$(tail -1 $O/tb)
    [ -x $O/Bs/prog ] || { echo "B: relink: $(head -3 $O/Bcc2.log)" >> $O/fail; rm -f $O/B; continue; }
    ln -sf $O/Bs/prog $O/B; /usr/bin/time -f %e -o $O/ta gcc -O2 -w $ABCF -I A/rt -c $O/A.c -o /dev/null 2>/dev/null; ta=$(tail -1 $O/ta)
    echo "$id $ta $tb $([ $u = $f ] && echo same || echo other)" >> rtpgo/cctime
  done < list
fi
t1() { local s=$(date +%s%N); timeout 120 "$@" > $OUT 2>$OUT.err; local rc=$? e=$(date +%s%N); [ $rc = 0 ] && T=$(( (e - s) / 10000 )) || T=rc$rc; }
min() { case $1 in "") echo $2;; rc*) echo $1;; *) case $2 in rc*) echo $2;; *) [ $2 -lt $1 ] && echo $2 || echo $1;; esac;; esac; }
printf "%-20s %9s %9s %9s %7s %7s %7s\n" program A B node B/A A/node B/node
while read id dir conf entry; do
  O=$PWD/w/$id/o; cd w/$id/$dir; a=; b=; n=
  for r in $(seq $RUNS); do
    # ORDER=alt (default): AB, BA, AB, ... so each side gets both parities of the run sequence (see the header); ab: A then B every round; ba: B first
    case "${ORDER:-alt}" in ba) fst=B;; alt) [ $((r % 2)) = 0 ] && fst=B || fst=A;; *) fst=A;; esac
    for s in $([ $fst = A ] && echo A B || echo B A); do
      if [ $s = A ] && [ -x $O/A ]; then OUT=$O/A.out; t1 env $ENVA $O/A; a=$(min "$a" $T); fi
      if [ $s = B ] && [ -x $O/B ]; then OUT=$O/B.out; t1 env $ENVB $O/B; b=$(min "$b" $T); fi
    done
    if [ "$NODE" != 0 ] && [ -f $O/bundle.mjs ] && [ $r -le 2 ]; then OUT=$O/N.out; t1 $NJ $O/bundle.mjs; n=$(min "$n" $T); fi
    case "$a$b" in *rc*) break;; esac; [ ${#a} -gt 6 ] && [ $r -ge 2 ] && break   # (10 s and more: two runs)
  done
  gc=$(grep -m14 '^gc:\|^contract\|TypeError\|^type mismatch' $O/B.out.err); ga=; [ -f $O/A.out.err ] && ga=$(grep -m3 '^gc:' $O/A.out.err | sed 's/^gc:/A gc:/'); cd $OLDPWD; note=; [ -f $O/N.out ] && [ -f $O/B.out ] && ! cmp -s $O/N.out $O/B.out && note=DIFF
  awk -v id=${id#lib-} -v a="$a" -v b="$b" -v n="$n" -v note="$note" 'function r(x, y) { return (x ~ /^[0-9]+$/ && y ~ /^[0-9]+$/ && y > 0) ? sprintf("%.3f", x / y) : "-" } function m(x) { return x ~ /^[0-9]+$/ ? sprintf("%.1f", x / 100) : (x == "" ? "-" : x) } BEGIN { printf "%-20s %9s %9s %9s %7s %7s %7s %s\n", id, m(a), m(b), m(n), r(b, a), r(a, n), r(b, n), note; print r(b, a), r(a, n), r(b, n) >> "rows" }'
  [ -z "$gc" ] || echo "$gc"
  [ -z "$ga" ] || echo "$ga"   # (A's statistics: ENVA=TSN2_GC_STATS=1)
  [ -z "$GCT" ] || [ ! -x $O/B ] || (cd w/$id/$dir; GCT_ENVA="$ENVA" GCT_ENVB="$ENVB" env $ENVB python3 $R0/gct.py $O/B $NJ $O/bundle.mjs $O/A)
done < list
awk '{ for (i = 1; i <= 3; i++) if ($i != "-") { s[i] += log($i); c[i]++ } } END { for (i = 1; i <= 3; i++) g[i] = c[i] ? exp(s[i] / c[i]) : 0; printf "geomean B/A %.3f (%d), A/node %.3f, B/node %.3f (%d)\n", g[1], c[1], g[2], g[3], c[3] }' rows
# .text of the executables (bytes): per program (`text` lines), the geometric mean of B/A and the totals
while read id rest; do O=w/$id/o; [ -x $O/A ] && [ -x $O/B ] && echo "${id#lib-} $(size -A $(readlink -f $O/A) | awk '$1==".text"{print $2}') $(size -A $(readlink -f $O/B) | awk '$1==".text"{print $2}')"; done < list > text.txt
awk '{ printf "text %-20s %10d %10d %7.3f\n", $1, $2, $3, $3 / $2 }' text.txt   # (one line a program: `text <lib> A B B/A`)
awk '{ a += $2; b += $3; s += log($3 / $2); n++ } END { if (n) printf ".text total A %d B %d (B/A of the totals %.3f, geomean per program %.3f, %d programs)\n", a, b, b / a, exp(s / n), n }' text.txt
while read id rest; do f=w/$id/o/fail; [ -f $f ] && { echo "== ${id#lib-}"; head -6 $f | cut -c1-300; }; done < list
if [ -n "$PROF" ]; then gcc -O2 -shared -fPIC -o samp.so samp.c -ldl; while read id dir rest; do O=$PWD/w/$id/o; [ -x $O/P ] || continue; echo "== profile ${id#lib-}"; rm -f $O/s.txt
  (cd w/$id/$dir; for r in 1 2 3; do [ -f $O/s.txt ] && [ $(wc -l < $O/s.txt) -gt 1500 ] && break; SAMP_OUT=$O/s.txt LD_PRELOAD=$R0/samp.so $O/P > /dev/null 2>&1; done); python3 rep.py $(readlink -f $O/P) $O/s.txt $TOP $O/B.c
  [ -f $O/bundle.mjs ] && { echo "== node profile ${id#lib-}"; rm -rf $O/np; (cd w/$id/$dir; timeout 120 $NJ --cpu-prof --cpu-prof-interval 200 --cpu-prof-dir $O/np $O/bundle.mjs > /dev/null 2>&1); python3 nrep.py $O/np $TOP; }; done < list; fi
if [ -n "$KEEPC" ]; then while read id dir rest; do mkdir -p /data/home/$KEEPC/${id#lib-}; K=/data/home/$KEEPC/${id#lib-}; cp w/$id/o/B.c /data/home/$KEEPC/${id#lib-}/; rm -rf $K/rt $K/proj; cp -r B/rt $K/rt; mkdir -p $K/proj; cp -rL w/$id/. $K/proj/ 2>/dev/null; rm -rf $K/proj/o; echo "proj/$dir" > $K/dir; cp w/$id/o/bundle.mjs $K/ 2>/dev/null; cp w/$id/o/B.out $K/ref.out; bash B/tools/v2-libs.sh w/$id/o/B.c > $K/libs; for L in $(grep -o "[^ ]*\.a" $K/libs); do cp -L $L $K/; done; sed -i "s#[^ ]*/\(lib[a-z_]*\.a\)#$K/\1#g" $K/libs; [ -x w/$id/o/P ] && cp -L w/$id/o/P /data/home/$KEEPC/${id#lib-}/; done < list; fi
[ -f rtpgo/cctime ] && sed 's/^/cctime /' rtpgo/cctime
[ -f rtm/cctime ] && sed 's/^/cctime /' rtm/cctime
[ -n "${LOGB:-}" ] && while read id rest; do [ -f w/$id/o/B.log ] && grep -a -- "$LOGB" w/$id/o/B.log | sed "s/^/LOGB ${id#lib-} /"; done < list
[ -n "$FCNT" ] && while read id rest; do [ -f w/$id/o/fcnt.txt ] && sed "s/^/FCNT ${id#lib-} /" w/$id/o/fcnt.txt; done < list
exit 0
SH
sed -i 's#^NJ=node;#R0=$PWD; NJ=node;#' $P/run.sh
if [ "${LOCAL:-}" = 1 ] || [ ! -f "$TSN/tools/ibx.py" ]; then echo "v2-libab: local mode requires TSN_BENCH_MACHINE / remote runner or local adaptation" >&2; fi
D=ab-$$; IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:-$($IBX default-machine ab)}; K=/data/home/.tsn-active/$D
tar czf $W/$D.tgz -C $P .
$IBX put $M $W/$D.tgz /data/home/$D.tgz
set +e
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $K; trap 'rm -f $K' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && RUNS=${RUNS:-5} ORDER=${ORDER:-alt} NODE=${NODE:-1} PROF=${PROF:-} TOP=${TOP:-25} OPTA='${OPTA:-}' OPTB='${OPTB:-}' KEEPC='${KEEPC:-}' GCT='${GCT:-}' SPLIT='${SPLIT:-}' MKA='${MKA:-}' MKB='${MKB:-}' ENVA='${ENVA:-}' ENVB='${ENVB:-}' BENVA='${BENVA:-}' BENVB='${BENVB:-}' LOGB='${LOGB:-}' ABCF='${ABCF:-}' FLA='${FLA:-}' FLB='${FLB:-}' PGOA='${PGOA:-}' PGOB='${PGOB:-}' PGOPART='${PGOPART:-}' FCNT='${FCNT:-}' RTPGO='${RTPGO:-}' RTPART='${RTPART:-}' RTOPT='${RTOPT:-}' RTPROF='${RTPROF:-}' RTUCF='${RTUCF:-}' RTM='${RTM:-}' RTMKEEP='${RTMKEEP:-}' RTMONLY='${RTMONLY:-}' RTMPER='${RTMPER:-}' RTMCFG='${RTMCFG:-}' bash -c 'export ORDER RTMPER RTMCFG RTMONLY RTMKEEP RTM RTUCF RTPROF RTPGO RTPART RTOPT FCNT FLA FLB PGOA PGOB PGOPART SPLIT MKA MKB ABCF RUNS NODE PROF TOP OPTA OPTB KEEPC GCT ENVA ENVB BENVA BENVB LOGB; flock /tmp/tsn-bench.lock bash run.sh' 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-5400}
rc=$?
[ $rc = 0 ] || $IBX exec $M "rm -rf $K /data/home/$D /data/home/$D.tgz" 60
$IBX idle-suspend $M
exit $rc
