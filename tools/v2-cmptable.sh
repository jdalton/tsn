#!/bin/bash
# v2-cmptable.sh — v2's whole-program comparison tables beside the library table (tools/v2-libbench.sh), on the bench machine:
#   tools/v2-cmptable.sh size [names...]   startup / memory / size: bench/compare's hello world (group startup) and the library
#                                          workloads (group lib): peak RSS (ru_maxrss) of v2, Node, Bun and `bun build --compile`
#                                          (bunc), the stripped v2 executable against bunc's; hello also: start-up time and Go
#   tools/v2-cmptable.sh algo [names...]   the algorithmic programs (bench/<name>/main.ts with a main.go, the v1 gate set):
#                                          wall time of v2, v1, Node, Bun and Go
#   names: library names (size) or bench/ names (algo); all of them when none.
#   RUNS=3 (best of RUNS wall-clock; RSS is the median over the runs), HELLO_RUNS=30 (hello: median and best), LIMIT=60 (s a run)
#   TSN_BENCH_MACHINE (timing machine), BIN=<tsn> (default target/release/tsn)
# Builds as tools/v2-libbench.sh: v2 = TSN_V2=1 tsn build, gcc -O2 one file + tools/v2-libs.sh; v1 = the non-collecting build
# (gcc -O2 -fno-strict-aliasing -ffp-contract=off); Node and Bun run the same `bun build --target=node` bundle (libraries) or
# main.ts (--experimental-strip-types / bun run; algo, hello); bunc compiles the TS entry. Every side's stdout must be Node's:
# a cell says DIFF when it is not, rc<n> when the run failed, fail:<step> when v2 cannot build / compile.
# Everything (builds too) runs under the machine's bench lock (/tmp/tsn-bench.lock), as v2-libbench.sh.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
MODE=${1:?size or algo}; shift
W=$(mktemp -d); trap 'rm -rf $W' EXIT
case $MODE in
  size) G=lib,startup; libs=(); [ $# -gt 0 ] && libs=(--libs "$(IFS=,; echo "$*")")
        python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups $G "${libs[@]}" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; };;
  algo) [ $# -gt 0 ] || set -- $(for d in "$TSN"/bench/*/; do [ -f $d/main.ts ] && [ -f $d/main.go ] && basename $d; done)
        only=$(for n in "$@"; do printf "algo-%s," $n; done)
        python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups algo --only "${only%,}" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; };;
  *) echo "mode: size or algo"; exit 2;;
esac
P=$W/pkg
[ -n "${BIN:-}" ] && cp "$BIN" $P/tsn/target/release/tsn
cp "$TSN/tools/v2-libs.sh" $P/tsn/tools/
echo "$MODE" > $P/mode
echo "$(git -C "$TSN" rev-parse --short=9 HEAD)$(git -C "$TSN" status --porcelain --untracked-files=no -- src rt lib | grep -q . && echo +dirty)" > $P/commit
python3 - $P <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    ws = json.load(open(p + "/manifest.json"))["workloads"]
    ws.sort(key=lambda w: w["group"] != "startup")        # hello first
    for w in ws:
        f.write("%s %s %s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"], w.get("bundle_src", "-"), w["group"]))
PY
cat > $P/meas.c <<'C'
// meas RUNS LIMIT OUT cmd...: runs cmd RUNS times (stdout to OUT, stderr to OUT.err); prints "best_ms median_ms rss_kb" (rss: the
// median of the runs' ru_maxrss from wait4) or "rc<n>" when a run fails. A small C launcher: Linux keeps ru_maxrss across execve,
// so a child forked from a big process (python) would report at least that process's size.
#include <fcntl.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/resource.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>
static int cmpd(const void *a, const void *b) { double x = *(double *)a, y = *(double *)b; return x < y ? -1 : x > y; }
static int cmpl(const void *a, const void *b) { long x = *(long *)a, y = *(long *)b; return x < y ? -1 : x > y; }
static pid_t kid; static void kill_kid(int s) { (void)s; if (kid > 0) kill(kid, SIGKILL); }
int main(int argc, char **argv) {
  int runs = atoi(argv[1]); unsigned limit = (unsigned)atoi(argv[2]); const char *out = argv[3];
  char err[4096]; snprintf(err, sizeof err, "%s.err", out);
  double *ts = calloc(runs, sizeof *ts); long *rs = calloc(runs, sizeof *rs);
  signal(SIGALRM, kill_kid);
  for (int i = 0; i < runs; i++) {
    struct timespec a, b; clock_gettime(CLOCK_MONOTONIC, &a);
    kid = fork();
    if (kid == 0) {
      int o = open(out, O_WRONLY | O_CREAT | O_TRUNC, 0644), e = open(err, O_WRONLY | O_CREAT | O_TRUNC, 0644);
      dup2(o, 1); dup2(e, 2); close(o); close(e); execvp(argv[4], argv + 4); _exit(127);
    }
    alarm(limit); int st; struct rusage ru; wait4(kid, &st, 0, &ru); alarm(0);
    clock_gettime(CLOCK_MONOTONIC, &b);
    int rc = WIFEXITED(st) ? WEXITSTATUS(st) : 128 + WTERMSIG(st);
    if (rc) { printf("rc%d\n", rc); return 0; }
    ts[i] = (b.tv_sec - a.tv_sec) * 1e3 + (b.tv_nsec - a.tv_nsec) / 1e6; rs[i] = ru.ru_maxrss;
  }
  double best = ts[0]; for (int i = 1; i < runs; i++) if (ts[i] < best) best = ts[i];
  qsort(ts, runs, sizeof *ts, cmpd); qsort(rs, runs, sizeof *rs, cmpl);
  double med = runs % 2 ? ts[runs / 2] : (ts[runs / 2 - 1] + ts[runs / 2]) / 2;
  printf("%.2f %.2f %ld\n", best, med, rs[runs / 2]);
  return 0;
}
C
cat > $P/build.sh <<'SH'
# build.sh <id> <dir> <tsconfig> <entry> <group>
R=$PWD; T=$R/tsn; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2; M=$(cat $R/mode)
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
[ $4 != - ] && { bun build $4 --target=node --format=esm --outfile $O/bundle.mjs > $O/bun.log 2>&1 || cp $O/bun.log $O/fail.node; }
E=$4; [ $E = - ] && E=main.ts
if ! TSN_V2=1 TSN_OUT=$O/v2.c timeout 600 $T/target/release/tsn build $3 > $O/v2.log 2>&1; then { echo build; grep -v '^$' $O/v2.log; } > $O/fail.v2
elif ! timeout 900 gcc -O2 -w -I $T/rt -o $O/v2 $O/v2.c $(bash $T/tools/v2-libs.sh $O/v2.c) -lm > $O/v2cc.log 2>&1; then { echo cc; cat $O/v2cc.log; } > $O/fail.v2
else strip -o $O/v2.stripped $O/v2; fi
if [ $M = algo ] && TSN_OUT=$O/v1.c timeout 600 $T/target/release/tsn build $3 > $O/v1.log 2>&1; then
  timeout 900 gcc -O2 -w -fno-strict-aliasing -ffp-contract=off -I $T/rt -o $O/v1 $O/v1.c $(bash $T/tools/rt-libs.sh $O/v1.c) -lm > $O/v1cc.log 2>&1; fi
[ $M = size ] && { timeout 600 bun build --compile $E --outfile $O/bunc > $O/bunc.log 2>&1 || rm -f $O/bunc; }
[ -f $D/main.go ] && command -v go > /dev/null && { cp $D/main.go $O/main.go; (cd $O && GO111MODULE=off timeout 600 go build -o go main.go > go.log 2>&1); }
exit 0
SH
cat > $P/run.sh <<'SH'
export PATH=/data/home/.local/bin:/data/home/.bun/bin:$PATH
NODE=node; [ -x /data/home/node24/bin/node ] && NODE=/data/home/node24/bin/node
M=$(cat mode)
gcc -O2 -o meas meas.c || exit 1
xargs -P 6 -L 1 bash build.sh < list
m() { # m <side> <runs> <cmd...>: "best median rss" or rc<n> / DIFF (stdout differs from node's)
  local s=$1 n=$2; shift 2; local r=$($R/meas $n $LIMIT $O/$s.out "$@")
  case $r in rc*) echo $r; return;; esac
  [ $s = node ] || cmp -s $O/$s.out $O/node.out || { echo DIFF; return; }
  echo $r
}
R=$PWD
echo "tsn $(cat commit) ($M)  $(uname -n)  $(date -u +%Y-%m-%dT%H:%MZ)  node $($NODE --version)  bun $(bun --version)  $(go version 2>/dev/null | cut -d' ' -f3)"
echo "node binary $(stat -L -c %s $NODE) bytes, bun binary $(stat -L -c %s $(command -v bun)) bytes"
: > rows
while read id dir conf entry group; do
  O=$PWD/w/$id/o; cd w/$id/$dir
  n=$RUNS; [ $group = startup ] && n=$HELLO_RUNS
  if [ $entry = - ]; then NC="$NODE --experimental-strip-types --no-warnings main.ts"; BC="bun run main.ts"; else NC="$NODE $O/bundle.mjs"; BC="bun run $O/bundle.mjs"; fi
  echo "$id node $(m node $n $NC)" >> $R/rows
  if [ -f $O/fail.v2 ]; then echo "$id v2 fail:$(head -1 $O/fail.v2)" >> $R/rows
  else echo "$id v2 $(m v2 $n $O/v2)" >> $R/rows; echo "$id size:v2 $(stat -c %s $O/v2.stripped) $(size -A $O/v2 | awk '$1 == ".text" { print $2 }')" >> $R/rows; fi
  echo "$id bun $(m bun $n $BC)" >> $R/rows
  [ -x $O/v1 ] && echo "$id v1 $(m v1 $n $O/v1)" >> $R/rows
  [ -x $O/bunc ] && { echo "$id bunc $(m bunc $n $O/bunc)" >> $R/rows; echo "$id size:bunc $(stat -c %s $O/bunc)" >> $R/rows; }
  [ -x $O/go ] && { echo "$id go $(m go $n $O/go)" >> $R/rows; echo "$id size:go $(stat -c %s $O/go)" >> $R/rows; }
  cd $R
done < list
python3 -I $R/table.py $M rows
echo "__ROWS__"; cat rows; echo "__END__"   # the raw measurements (table.py can be run on them again locally)
while read id rest; do f=w/$id/o/fail.v2; [ -f $f ] && { echo "== ${id#*-}"; head -6 $f | cut -c1-240; }; done < list
exit 0
SH
cat > $P/table.py <<'PY'
import sys, math, os
mode, rows = sys.argv[1], sys.argv[2]
d = {}; order = []
for l in open(rows):
    f = l.split()
    if len(f) < 3: f += ["-"]
    if f[0] not in d: d[f[0]] = {}; order.append(f[0])
    d[f[0]][f[1]] = f[2:]
def num(x):
    try: return float(x)
    except: return None
def cell(id, side, i):            # i: 0 best ms, 1 median ms, 2 rss kb
    v = d[id].get(side)
    if not v: return "-"
    if len(v) < 3: return v[0]
    return v[i]
def rat(a, b):
    a, b = num(a), num(b)
    return ("%.2f" if a / b >= 0.1 else "%.4f") % (a / b) if a and b else "-"   # (fib: v2 0.0029x Node)
def gm(xs):
    xs = [num(x) for x in xs if num(x)]
    return (math.exp(sum(map(math.log, xs)) / len(xs)), len(xs)) if xs else (0, 0)
def worst(pairs, k=5):
    p = sorted([(num(r), n) for n, r in pairs if num(r)], reverse=True)[:k]
    return ", ".join("%s %.2f" % (n, r) for r, n in p)
name = lambda id: id.split("-", 1)[1]
if mode == "algo":
    S = ["v2", "v1", "node", "bun", "go"]
    print("best of RUNS wall-clock ms (whole process, start-up included)")
    print("%-14s" % "program" + "".join("%9s" % s for s in S) + "".join("%9s" % r for r in ("v2/node", "v2/bun", "v2/v1", "v1/node", "v2/go")))
    R = {k: [] for k in ("n", "b", "1", "v1n", "g")}
    for id in order:
        c = {s: cell(id, s, 0) for s in S}
        r = (rat(c["v2"], c["node"]), rat(c["v2"], c["bun"]), rat(c["v2"], c["v1"]), rat(c["v1"], c["node"]), rat(c["v2"], c["go"]))
        for k, x in zip(R, r): R[k].append((name(id), x))
        print("%-14s" % name(id) + "".join("%9s" % (c[s][:8]) for s in S) + "".join("%9s" % x for x in r))
    for k, lab in (("n", "v2/node"), ("b", "v2/bun"), ("1", "v2/v1"), ("v1n", "v1/node"), ("g", "v2/go")):
        g, n = gm([x for _, x in R[k]]); print("geomean %s %.2f (%d)%s" % (lab, g, n, ("; worst: " + worst(R[k])) if k in ("n", "b") else ""))
else:
    S = ["v2", "node", "bun", "bunc", "go"]
    h = [i for i in order if i.startswith("startup-")]
    for id in h:
        print("hello world (%s runs)       %s" % (os.environ.get("HELLO_RUNS", "?"), "  ".join("%9s" % s for s in S)))
        print("  start-up ms, median        " + "  ".join("%9s" % cell(id, s, 1) for s in S))
        print("  start-up ms, best          " + "  ".join("%9s" % cell(id, s, 0) for s in S))
        print("  peak RSS KB (ru_maxrss)    " + "  ".join("%9s" % cell(id, s, 2) for s in S))
        sz = lambda s: (d[id].get("size:" + s) or ["-"])[0]
        print("  executable bytes           " + "  ".join("%9s" % x for x in [sz("v2"), "(node)", "(bun)", sz("bunc"), sz("go")]) + "   (v2 stripped; node / bun: the runtime binary, line 2)")
        print()
    print("libraries: peak RSS KB (median of RUNS runs' ru_maxrss), executable bytes (v2 stripped; bunc = bun build --compile)")
    cols = ["rss:v2", "rss:node", "rss:bun", "rss:bunc", "v2/node", "v2/bun", "v2/bunc", "size:v2", "size:bunc", "sz:v2/bunc", "v2.text"]
    print("%-22s" % "program" + "".join("%11s" % c for c in cols))
    R = {k: [] for k in ("n", "b", "c", "s")}
    for id in order:
        if id in h: continue
        c = {s: cell(id, s, 2) for s in ("v2", "node", "bun", "bunc")}
        s2 = (d[id].get("size:v2") or ["-", "-"]); sc = (d[id].get("size:bunc") or ["-"])[0]
        r = (rat(c["v2"], c["node"]), rat(c["v2"], c["bun"]), rat(c["v2"], c["bunc"]), rat(s2[0], sc))
        for k, x in zip(R, r): R[k].append((name(id), x))
        print("%-22s" % name(id) + "".join("%11s" % x[:10] for x in [c["v2"], c["node"], c["bun"], c["bunc"], *r[:3], s2[0], sc, r[3], s2[1] if len(s2) > 1 else "-"]))
    for k, lab in (("n", "RSS v2/node"), ("b", "RSS v2/bun"), ("c", "RSS v2/bunc"), ("s", "size v2/bunc")):
        g, n = gm([x for _, x in R[k]]); print("geomean %s %.3f (%d); highest: %s" % (lab, g, n, worst(R[k])))
PY
D=ct-$$; IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:-$($IBX default-machine bench)}; A=/data/home/.tsn-active/$D
tar czf $W/$D.tgz -C $P .
$IBX put $M $W/$D.tgz /data/home/$D.tgz
set +e
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -f $A' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && RUNS=${RUNS:-3} HELLO_RUNS=${HELLO_RUNS:-30} LIMIT=${LIMIT:-60} flock /tmp/tsn-bench.lock bash run.sh 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-7200}
rc=$?
[ $rc = 0 ] || $IBX exec $M "rm -rf $A /data/home/$D /data/home/$D.tgz" 60
$IBX idle-suspend $M
