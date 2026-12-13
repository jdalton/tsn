#!/bin/bash
# v2 collector vs v1 GC build on allocation-heavy programs (docs/REPORT-v2gc.md), on the remote bench machine.
#   bench/v2gc/run.sh [runs] [prog.ts ...]        default: 5 runs of bench/v2gc/*.ts
# Each program is compiled remotely with this worktree's target/release/tsn twice: v1 (default codegen) linked to the Whippet
# collector like tools/cc-gc.sh, and v2 (TSN_V2=1, rt, gcc -O2). Prints min / median wall seconds and peak RSS of each,
# whether both outputs equal Node's, and the v2 collector's statistics (TSN2_GC_STATS=1).
set -eu
TSN=$(cd "$(dirname "$0")/../.." && pwd)
RUNS=${1:-5}; shift || true
[ $# -eq 0 ] && set -- "$TSN"/bench/v2gc/*.ts
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
mkdir -p $W/p/progs
cp "$TSN/target/release/tsn" $W/p/tsn
cp -r "$TSN/rt" $W/p/rt; rm -rf $W/p/rt/tests
mkdir -p $W/p/lib && cp -r "$TSN/lib/." $W/p/lib/   # v2's built-in modules (TSN_LIB)
for o in $W/p/rt/gc/*.o; do mv $o ${o%.o}.gco; done   # remote-run.sh does not ship *.o
for f in "$@"; do n=$(basename $f .ts); mkdir -p $W/p/progs/$n; cp $f $W/p/progs/$n/main.ts; done
cat > $W/p/go.sh <<'GO'
set -u
export PATH=$HOME/.local/bin:$PATH
H=$(pwd); WH=$H/rt/gc/whippet
for o in rt/gc/*.gco; do mv $o ${o%.gco}.o; done
NODE=node; [ -x /data/home/node24/bin/node ] && NODE=/data/home/node24/bin/node
cat > $H/meas.py <<'PY'
import os, sys, time, resource, subprocess
t = time.time(); p = subprocess.run(sys.argv[2:], stdout=open(sys.argv[1] + ".out", "wb"), stderr=open(sys.argv[1] + ".err", "wb"), env=dict(os.environ))
print("%.4f %d %d" % (time.time() - t, resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss // 1024, p.returncode))
PY
for d in progs/*/; do
  n=$(basename $d); cd $H/$d
  echo '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "es2022", "noEmit": true }, "files": ["main.ts"] }' > tsconfig.json
  $NODE --experimental-strip-types --no-warnings main.ts > node.out 2>&1
  TSN_OUT=v1.c $H/tsn build tsconfig.json > v1build.log 2>&1 || { echo "$n: v1 does not compile"; head -5 v1build.log; }
  TSN_V2=1 TSN_LIB=$H/lib TSN_OUT=v2.c $H/tsn build tsconfig.json > v2build.log 2>&1 || { echo "$n: v2 does not compile"; head -5 v2build.log; continue; }
  python3 -m ziglang cc -target x86_64-linux-gnu -flto=thin -fno-strict-aliasing -fvisibility=hidden -w -O2 -ffp-contract=off -DTSN_GC -I$H/rt -I$WH/api -I$WH/benchmarks \
    -DGC_CONSERVATIVE_ROOTS=1 -DGC_CONSERVATIVE_TRACE=0 -DGC_ATTRS=\"$WH/api/mmc-attrs.h\" -c v1.c -o v1.obj 2> v1cc.log && \
    python3 -m ziglang cc -target x86_64-linux-gnu -flto=thin -o p1 $H/rt/gc/*.o v1.obj -lpthread -lm 2>> v1cc.log || { echo "$n: v1 cc failed"; head -5 v1cc.log; }
  gcc -O2 -w -I $H/rt -o p2 v2.c -lm -ldl -lpthread 2> v2cc.log || { echo "$n: v2 cc failed"; head -5 v2cc.log; continue; }
  for i in $(seq $RUNS); do
    [ -x p1 ] && echo "v1 $(python3 $H/meas.py run1 ./p1)" >> times.txt
    echo "v2 $(python3 $H/meas.py run2 ./p2)" >> times.txt
  done
  TSN2_GC_STATS=1 ./p2 > /dev/null 2> v2stats.txt
  for e in ${V2GC_VARIANTS:-}; do echo "  variant $e: $(env $e TSN2_GC_STATS=1 /usr/bin/time -f "%es %MKB" ./p2 2>&1 >/dev/null | tr "\n" " ")"; done
  python3 - $n <<'PY'
import sys, statistics as st
r = {"v1": [], "v2": []}
for l in open("times.txt"):
    v, t, m, rc = l.split(); r[v].append((float(t), int(m), int(rc)))
node = open("node.out", "rb").read()
def f(v):
    x = r[v]
    if not x: return "-"
    same = open("run%s.out" % v[1], "rb").read() == node
    return "%.3f/%.3f s %d MB rc=%s node-equal=%s" % (min(t for t, _, _ in x), st.median(t for t, _, _ in x), max(m for _, m, _ in x), ",".join(sorted({str(c) for _, _, c in x})), same)
print("%-8s v1(whippet) %s | v2 %s" % (sys.argv[1], f("v1"), f("v2")))
PY
  echo "  v2 $(cat v2stats.txt | tr '\n' ' ')"
  # Node's collector on the same program: --trace-gc lines ("Scavenge ... MB, <pause> / <...> ms"), wall time with tracing on
  t0=$(date +%s%N); $NODE --trace-gc --experimental-strip-types --no-warnings main.ts 2>&1 >/dev/null | cat > /dev/null; $NODE --trace-gc --experimental-strip-types --no-warnings main.ts > nodegc.txt 2>&1; t1=$(date +%s%N)
  python3 - $(( (t1 - t0) / 2000000 )) <<'PY'
import re, sys
kinds = {}
for l in open("nodegc.txt", errors="replace"):
    m = re.search(r"ms: (Scavenge|Mark-Compact|Minor Mark-Sweep|Mark-Compact \(reduce\))\b.*?MB, (?:pooled: [\d.]+ MB, )?([\d.]+) / [\d.]+ ms", l)
    if m: kinds.setdefault(m.group(1), []).append(float(m.group(2)))
tot = sum(sum(v) for v in kinds.values())
print("  node gc: " + ", ".join("%d %s (%.1f ms, max %.2f ms)" % (len(v), k, sum(v), max(v)) for k, v in kinds.items()) + "; total %.1f ms of ~%s ms wall (%.1f%%)" % (tot, sys.argv[1], 100 * tot / max(1, int(sys.argv[1]))))
PY
  cd $H
done
GO
sed -i "1i RUNS=$RUNS; V2GC_VARIANTS='${V2GC_VARIANTS:-}'" $W/p/go.sh
TSN_BENCH_MACHINE=${TSN_BENCH_MACHINE:-m_agrdzri3vw33jfhjhwba2guy5m} "$TSN/tools/remote-run.sh" $W/p 'bash go.sh'
