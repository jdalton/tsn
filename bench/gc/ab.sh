#!/bin/bash
# A/B timing of GC-linked builds (tools/cc-gc.sh style, Whippet mmc) on the remote bench machine.
#   bench/gc/ab.sh <runs> <A-tsn> <A-rt> <B-tsn> <B-rt> <name>=<dir>[:<tsconfig>] ...
# Each program is compiled locally to C with both compilers (A = before, B = after), shipped with both rt
# directories (each with its own rt/gc/*.o) and the Whippet headers, built remotely with zig's clang (the
# compiler cc-gc.sh uses; `pip install ziglang==0.17.1` on the machine), then run <runs> times alternating A and B.
# Prints per program: min / median wall seconds and max peak RSS (MB) of A and B, whether outputs agree, and the
# GC counters of the last run (Whippet basic stats). Extra env for the runs: GC_ENV (e.g. TSN_GC_OPTIONS=...).
set -eu
RUNS=$1 TA=$2 RA=$(cd "$3" && pwd) TB=$4 RB=$(cd "$5" && pwd); shift 5
TSN=$(cd "$(dirname "$0")/../.." && pwd)
ROOT=$(cd "$TSN/.." && pwd); WH=${TSN_WHIPPET:-$ROOT/tsnative/gc/whippet}
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
mkdir -p $W/p/wh $W/p/progs
cp -r $WH/api $W/p/wh/api; mkdir -p $W/p/wh/benchmarks; cp $WH/benchmarks/*.h $W/p/wh/benchmarks/
cp -r $RA $W/p/rtA; cp -r $RB $W/p/rtB; rm -rf $W/p/rtA/tests $W/p/rtB/tests
# remote-run.sh does not ship *.o: rename the prebuilt collector objects
for r in rtA rtB; do for o in $W/p/$r/gc/*.o; do mv $o ${o%.o}.gco; done; done
for spec in "$@"; do
  n=${spec%%=*}; rest=${spec#*=}; d=${rest%%:*}; cfg=tsconfig.json; [[ $rest == *:* ]] && cfg=${rest#*:}
  mkdir -p $W/p/progs/$n
  (cd $d && TSN_OUT=$W/p/progs/$n/A.c $TA build $cfg > /dev/null 2>$W/err) || { echo "A does not compile $n" >&2; cat $W/err >&2; exit 1; }
  (cd $d && TSN_OUT=$W/p/progs/$n/B.c $TB build $cfg > /dev/null 2>$W/err) || { echo "B does not compile $n" >&2; cat $W/err >&2; exit 1; }
done
cat > $W/p/go.sh <<'GO'
set -u
export PATH=$HOME/.local/bin:$PATH
H=$(pwd)
for o in rtA/gc/*.gco rtB/gc/*.gco; do mv $o ${o%.gco}.o; done
cc1() { # cc1 <rt> <src> <out>
  python3 -m ziglang cc -target x86_64-linux-gnu -flto=thin -fno-strict-aliasing -fvisibility=hidden -w -O2 -ffp-contract=off -DTSN_GC -I$1 -I$H/wh/api -I$H/wh/benchmarks \
    -DGC_CONSERVATIVE_ROOTS=1 -DGC_CONSERVATIVE_TRACE=0 -DGC_ATTRS=\"$H/wh/api/mmc-attrs.h\" -c $2 -o $3.obj && \
  python3 -m ziglang cc -target x86_64-linux-gnu -flto=thin -o $3 $1/gc/*.o $3.obj -lpthread -lm
}
cat > $H/meas.py <<'PY'
import os, sys, time, resource, subprocess
t = time.time(); p = subprocess.run(sys.argv[2:], stdout=open(sys.argv[1] + ".out", "wb"), stderr=open(sys.argv[1] + ".err", "wb"), env=dict(os.environ))
print("%.4f %d %d" % (time.time() - t, resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss // 1024, p.returncode))
PY
for d in progs/*/; do
  n=$(basename $d); cd $H/$d
  cc1 $H/rtA A.c progA 2> ccA.log || { echo "$n: A build failed"; head -5 ccA.log; continue; }
  cc1 $H/rtB B.c progB 2> ccB.log || { echo "$n: B build failed"; head -5 ccB.log; continue; }
  for i in $(seq $RUNS); do
    for v in A B; do echo "$v $(env $GC_ENV python3 $H/meas.py run$v ./prog$v)" >> times.txt; done
  done
  python3 - $n <<'PY'
import sys, statistics as st
r = {"A": [], "B": []}
for l in open("times.txt"):
    v, t, m, rc = l.split(); r[v].append((float(t), int(m), int(rc)))
same = open("runA.out", "rb").read() == open("runB.out", "rb").read()
def f(v): x = r[v]; return "%.3f/%.3f s %d MB rc=%s" % (min(t for t, _, _ in x), st.median(t for t, _, _ in x), max(m for _, m, _ in x), ",".join(sorted({str(c) for _, _, c in x})))
print("%-14s A %s | B %s | same output: %s" % (sys.argv[1], f("A"), f("B"), same))
PY
  for v in A B; do echo "  $v gc: $(grep -E 'collections|stopped|Heap' run$v.err | tr '\n' ';' | tr -s ' ' | cut -c1-400)"; done
  cd $H
done
GO
sed -i "1i RUNS=$RUNS; GC_ENV='${GC_ENV:-TSN_STATS=1}'" $W/p/go.sh
M=${TSN_BENCH_MACHINE:-m_agrdzri3vw33jfhjhwba2guy5m}; "$TSN/bench/gc/wake.sh" $M; "$TSN/tools/remote-suspend.sh" mark $M ab-$$
trap '"$TSN/tools/remote-suspend.sh" release $M ab-$$; rm -rf "$W"' EXIT
"$TSN/tools/remote-run.sh" $W/p 'bash go.sh'
