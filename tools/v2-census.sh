#!/bin/bash
# v2-census.sh — the origin census of the library workloads (docs/REPORT-v2census.md): each library built with
# TSN_V2_ACC_COUNT=1 TSN_V2_ACC_ORIGIN=1 (src/acccount.rs, rt/tsn2_acccnt.h) and run once; <out>/<lib>.acc is the dump
# (access sites with their receivers' hidden classes and origins; `@org` lines: the places that made the objects).
#   TSN_BENCH_MACHINE=<m> tools/v2-census.sh <out dir> <libs...>
# Then tools/v2-census.py reads the dumps with the perf profile of tools/v2-gap.sh (KEEPC=1) and the library sources.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd); M=${TSN_BENCH_MACHINE:?}; IBX="python3 $TSN/tools/ibx.py"
OUT=$1; shift; mkdir -p $OUT; W=$(mktemp -d); trap 'rm -rf $W' EXIT
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib --libs "$(IFS=,; echo "$*")" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; }
P=$W/pkg; rm -rf $P/tsnative $P/tsn/target $P/tsn/rt $P/tsn/lib
mkdir -p $P/B/target/release $P/B/lib $P/B/tools; cp "$TSN/target/release/tsn" $P/B/target/release/; cp -r "$TSN/rt" $P/B/rt; cp -r "$TSN/lib/." $P/B/lib/
cp "$TSN/tools/v2-libs.sh" "$TSN/tools/rt-libs.sh" $P/B/tools/
for l in icu net; do [ -f "$TSN/$l/target/release/libtsn_$l.a" ] && { mkdir -p $P/B/$l/target/release; cp "$TSN/$l/target/release/libtsn_$l.a" $P/B/$l/target/release/; }; done
python3 - $P <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    for w in json.load(open(p + "/manifest.json"))["workloads"]: f.write("%s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"]))
PY
cat > $P/one.sh <<'SH2'
R=$PWD; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2; T=$R/B
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
export TSN_V2_ACC_COUNT=1 TSN_V2_ACC_ORIGIN=1
TSN_LIB=$T/lib TSN_V2=1 TSN_OUT=$O/N.c timeout 900 $T/target/release/tsn build $3 > $O/build.log 2>&1 || { echo "build failed: $(tail -3 $O/build.log)" > $O/fail; exit 0; }
timeout 900 gcc -O1 -no-pie -w -I $T/rt -o $O/N $O/N.c $(bash $T/tools/v2-libs.sh $O/N.c) -lm > $O/cc.log 2>&1 || { echo "cc failed: $(grep error $O/cc.log | head -3)" > $O/fail; exit 0; }
s=$(date +%s%N); TSN_V2_ACC_OUT=$O/acc timeout 1800 $O/N > $O/N.out 2> $O/N.err || echo "run rc $?" >> $O/fail; echo "$(( ($(date +%s%N) - s) / 1000000 )) ms" > $O/time
SH2
cat > $P/run.sh <<'SH2'
xargs -P 4 -L 1 bash one.sh < list
mkdir res; while read id rest; do n=${id#lib-}; for x in acc fail time N.out; do [ -f w/$id/o/$x ] && cp w/$id/o/$x res/$n.$x; done; done < list; tar czf ../$1-res.tgz -C res .
SH2
D=census-$$; tar czf $W/$D.tgz -C $P .; $IBX put $M $W/$D.tgz /data/home/$D.tgz; A=/data/home/.tsn-active/$D
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -rf $A /data/home/$D /data/home/$D.tgz' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && bash run.sh $D 2>&1" ${TSN_RR_TIMEOUT:-5400}
$IBX get $M /data/home/$D-res.tgz $W/r.tgz && tar xzf $W/r.tgz -C $OUT; $IBX exec $M "rm -f /data/home/$D-res.tgz" 60
ls $OUT
