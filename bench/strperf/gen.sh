#!/bin/bash
# gen.sh <label> <lib> [tsn worktree]: build bench/libs/<lib>'s driver with the worktree's tsn; pack out.c + rt + cc scripts into $S/pk/<lib>-<label>/
set -eu
S=${STRPERF_DIR:-${TMPDIR:-/tmp}/strperf}
R=$(cd "$(dirname "$0")/../../.." && pwd)
L=$1; LIB=$2; WT=${3:?usage: gen.sh <label> <lib> <tsn worktree>}
BL=$(cd "$(dirname "$0")/../libs" && pwd)   # drivers from my branch (same everywhere)
read -r name dir cfg envs <<< "$(grep "^$LIB " $BL/libs.txt)"
W=$S/work/$LIB; if [ ! -d $W ]; then mkdir -p $W; (cd $R/tsnative/$dir && tar cf - --exclude=./node_modules .) | tar xf - -C $W; ln -s $R/tsnative/$dir/node_modules $W/node_modules; fi
cp $BL/$LIB/bench.ts $W/__tsnbench.ts
echo "{\"extends\": \"./$cfg\", \"files\": [\"__tsnbench.ts\"]}" > $W/__tsnbench.json
P=$S/pk/$LIB-$L; rm -rf $P; mkdir -p $P/tsn/tools $P/tsn/target
(cd $W && TSN_OUT=$P/out.c $WT/target/release/tsn build __tsnbench.json > $P/build.log 2>&1) || { echo "build failed"; tail -5 $P/build.log; exit 1; }
(cd $WT && tar cf - --exclude=./rt/tests --exclude='./rt/.work*' ./rt) | tar xf - -C $P/tsn
cp $WT/tools/cc-gc.sh $WT/tools/rt-libs.sh $P/tsn/tools/
for f in $P/tsn/rt/gc/*.o; do mv $f ${f}bj; done
echo "$LIB-$L: $(wc -c < $P/out.c) bytes C"
if [ ! -d $P/tsn/rt/gc/whippet ]; then mkdir -p $P/tsnative/gc/whippet; for d in api benchmarks; do (cd $R/tsnative/gc/whippet && tar cf - --exclude='*.o' --exclude='*.a' $d) | tar xf - -C $P/tsnative/gc/whippet; done; echo "+whippet headers from tsnative"; fi
