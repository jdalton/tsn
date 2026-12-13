#!/bin/bash
# The steady-state soak (bench/v2gc/soak.ts) on a pool machine: the v2 program with the runtime of BASE (default master) and
# with this worktree's rt, and Node; per run the memory trace (every 10 rounds), the collector's statistics and the CPU time.
#   TSN_BENCH_MACHINE=<m> bench/v2gc/soak.sh            SOAK_ROUNDS / SOAK_PER / SOAK_WAIT pass through (default 240 / 400 / 300 ms)
#   ENVS="TSN2_GC_IDLE=0 ..."                           extra runs of the new build with each environment setting
#   BASE=<git rev>   CFLAGS_NEW="-DX"                   as bench/v2gc/ab.sh
set -eu
TSN=$(cd "$(dirname "$0")/../.." && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
mkdir -p $W/base $W/d
cp "$TSN/target/release/tsn" $W/tsn
cp -r "$TSN/rt" $W/rt; rm -rf $W/rt/tests
mkdir -p $W/base; git -C "$TSN" archive "${BASE:-master}" rt | tar x -C $W/base
mkdir -p $W/lib && cp -r "$TSN/lib/." $W/lib/
cp "${SOAK_TS:-$TSN/bench/v2gc/soak.ts}" $W/d/main.ts
cat > $W/run.sh <<'SH'
NODE=node; [ -x /data/home/node24/bin/node ] && NODE=/data/home/node24/bin/node
R=$PWD; d=$R/d; cd $d
echo '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "es2022", "noEmit": true, "types": [] }, "files": ["main.ts"] }' > tsconfig.json
TSN_NO_TYPECHECK=1 TSN_LIB=$R/lib TSN_V2=1 TSN_OUT=v2.c $R/tsn build tsconfig.json > b.log 2>&1 || { echo "build failed"; head -5 b.log; exit 1; }
gcc -O2 -w -I $R/base/rt -o pb v2.c -lm -ldl -lpthread || { echo "base cc failed"; exit 1; }
gcc -O2 -w $CFLAGS_NEW -I $R/rt -o pn v2.c -lm -ldl -lpthread || { echo "new cc failed"; exit 1; }
one() {   # one <label> <command...>
  local l=$1; shift
  /usr/bin/time -f "%U %S %M" -o t.txt env SOAK_TRACE=1 TSN2_GC_STATS=1 "$@" > out.txt 2> err.txt
  echo "== $l: $(cat out.txt | head -1)  user+sys $(awk '{printf "%.2f s, peak RSS %d MB", $1 + $2, $3 / 1024}' t.txt)"
  grep '^round' err.txt | awk 'NR % 4 == 0 || NR == 1' | tr '\n' ';' | sed 's/;$/\n/'
  grep '^gc:' err.txt | head -1
}
$NODE --experimental-strip-types --no-warnings main.ts > exp.txt 2>/dev/null
one node $NODE --experimental-strip-types --no-warnings main.ts
one base ./pb
one new ./pn
for e in $ENVS; do one "new $e" env $e ./pn; done
cmp -s out.txt exp.txt || echo "OUTPUT DIFFERS from Node"
SH
TSN_BENCH_MACHINE=${TSN_BENCH_MACHINE:?set TSN_BENCH_MACHINE} TSN_RR_TIMEOUT=${TSN_RR_TIMEOUT:-3600} bash "$TSN/tools/remote-run.sh" $W \
  "SOAK_ROUNDS=${SOAK_ROUNDS:-240} SOAK_PER=${SOAK_PER:-400} SOAK_WAIT=${SOAK_WAIT:-300} CFLAGS_NEW='${CFLAGS_NEW:-}' ENVS='${ENVS:-}' bash run.sh"
