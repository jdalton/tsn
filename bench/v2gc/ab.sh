#!/bin/bash
# A/B the v2 runtime (rt) on the same generated C, on the remote bench machine (docs/REPORT-v2gc.md round 3).
#   bench/v2gc/ab.sh [names...]          a .ts path, tests/v2/bench/<name>.ts or bench/v2gc/<name>.ts (default: arrays objects closures churn)
#   BASE=<git rev> (default: master)     the "base" runtime is rt at that revision; "new" is this worktree's rt
#   RUNS=7                               best-of runs per column
#   CFLAGS_NEW="-DFOO"                   extra flags for the "new" build only (variants of one runtime)
#   ENVS="TSN2_GC_NURSERY=4194304 ..."   extra columns: the "new" build run with each environment setting
# Prints per program: best wall seconds of each column and TSN2_GC_STATS of base and new; outputs must equal Node's.
set -eu
TSN=$(cd "$(dirname "$0")/../.." && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
mkdir -p $W/t $W/base
cp "$TSN/target/release/tsn" $W/tsn
cp -r "$TSN/rt" $W/rt; rm -rf $W/rt/tests
mkdir -p $W/base; git -C "$TSN" archive "${BASE:-master}" rt | tar x -C $W/base
mkdir -p $W/lib && cp -r "$TSN/lib/." $W/lib/
[ $# -eq 0 ] && set -- arrays objects closures churn
for n in "$@"; do
  if [ -f "$n" ]; then cp "$n" $W/t/; elif [ -f "$TSN/tests/v2/bench/$n.ts" ]; then cp "$TSN/tests/v2/bench/$n.ts" $W/t/; else cp "$TSN/bench/v2gc/$n.ts" $W/t/; fi
done
cat > $W/run.sh <<'SH'
NODE=node; [ -x /data/home/node24/bin/node ] && NODE=/data/home/node24/bin/node
best() { local b=""; for r in $(seq $RUNS); do local s=$(date +%s%N); "$@" > out.txt 2>/dev/null; local e=$(date +%s%N); local t=$(( (e - s) / 1000000 )); if [ -z "$b" ] || [ $t -lt $b ]; then b=$t; fi; done; printf "%d.%03d" $((b / 1000)) $((b % 1000)); }
for f in t/*.ts; do
  n=$(basename $f .ts); d=w/$n; mkdir -p $d; cp $f $d/main.ts
  echo '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "es2022", "noEmit": true }, "files": ["main.ts"] }' > $d/tsconfig.json
  (cd $d && $NODE --experimental-strip-types --no-warnings main.ts > exp.txt 2>&1)
  (cd $d && TSN_LIB=$PWD/../../lib TSN_V2=1 TSN_OUT=v2.c ../../tsn build tsconfig.json > b.log 2>&1) || { echo "$n: build failed"; head -3 $d/b.log; continue; }
  gcc -O2 -w -I base/rt -o $d/pb $d/v2.c -lm || { echo "$n: base cc failed"; continue; }
  gcc -O2 -w $CFLAGS_NEW -I rt -o $d/pn $d/v2.c -lm || { echo "$n: new cc failed"; continue; }
  row="$(printf "%-10s" $n) base $(cd $d && best ./pb) new $(cd $d && best ./pn)"
  cmp -s $d/out.txt $d/exp.txt || row="$row NEW-OUTPUT-DIFFERS"
  for e in $ENVS; do row="$row  $e base $(cd $d && best env $e ./pb) new $(cd $d && best env $e ./pn)"; done
  echo "$row"
  echo "  base: $(cd $d && TSN2_GC_STATS=1 ./pb 2>&1 >/dev/null | tr '\n' ' ')"
  echo "  new:  $(cd $d && TSN2_GC_STATS=1 ./pn 2>&1 >/dev/null | tr '\n' ' ')"
done
SH
TSN_BENCH_MACHINE=${TSN_BENCH_MACHINE:-$(python3 "$TSN/tools/ibx.py" default-machine bench)} bash "$TSN/tools/remote-run.sh" $W "RUNS=${RUNS:-7} CFLAGS_NEW='${CFLAGS_NEW:-}' ENVS='${ENVS:-}' bash run.sh"
