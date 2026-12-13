#!/bin/bash
# v2-guards.sh — the guard census (TSN_V2_STATS=guards, src/predict_census.rs) of the v2 benchmarks, remotely: per program
# and summed, how many dynamic operations LIR emits proven / guarded / generic, by the solver's fact about the receiver / callee.
#   tools/v2-guards.sh [names...]      (default: every tests/v2/bench/*.ts)   OPT=... sets TSN_V2_OPT
# Machine: TSN_BENCH_MACHINE; no bench lock.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
mkdir -p $W/t $W/lib
cp "$TSN/target/release/tsn" $W/tsn
cp -r "$TSN/lib/." $W/lib/
if [ $# -eq 0 ]; then cp "$TSN"/tests/v2/bench/*.ts $W/t/; else for n in "$@"; do if [ -f "$n" ]; then cp "$n" $W/t/; else cp "$TSN/tests/v2/bench/$n.ts" $W/t/; fi; done; fi
cat > $W/run.sh <<'SH'
for f in t/*.ts; do
  n=$(basename $f .ts); d=w/$n; mkdir -p $d; cp $f $d/main.ts
  echo '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "es2022", "noEmit": true }, "files": ["main.ts"] }' > $d/tsconfig.json
  echo "== $n"
  (cd $d && TSN_LIB=$PWD/../../lib TSN_V2=1 TSN_V2_OPT="$OPT" TSN_V2_STATS=guards TSN_V2_GUARDS_OUT=g.txt TSN_OUT=v2.c ../../tsn build tsconfig.json > b.log 2>&1; cat g.txt)
done
SH
TSN_RR_NOLOCK=1 TSN_BENCH_MACHINE=${TSN_BENCH_MACHINE:-$(python3 "$TSN/tools/ibx.py" default-machine guards)} bash "$TSN/tools/remote-run.sh" $W "OPT='${OPT:-}' bash run.sh"
