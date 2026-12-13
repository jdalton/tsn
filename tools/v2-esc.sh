#!/bin/bash
# v2-esc.sh — the escape census of the library workloads (bench/compare, group lib): how many allocations never leave the frame
# that made them (design-v2-ir.md §12.4 step 1; rt/tsn2_esc.h, src/esccount.rs; docs/REPORT-v2stack.md).
#   TSN_BENCH_MACHINE=<m> tools/v2-esc.sh <out dir> [names...]      (without names: every library but the variants)
# For each library: built with TSN_V2_ESC_COUNT=1 twice — as it is (scalar replacement on) and with TSN_V2_OPT=-sr — and run;
# <out>/<lib>.sr.esc and <lib>.nosr.esc are the raw dumps (ESC_KINDS=sr: the first only), <lib>.rc the exit statuses. tools/v2-esc.py summarizes.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd); M=${TSN_BENCH_MACHINE:?}; IBX="python3 $TSN/tools/ibx.py"
OUT=$1; shift; mkdir -p $OUT; W=$(mktemp -d); trap 'rm -rf $W' EXIT
if [ $# -eq 0 ]; then set -- $(python3 -c 'import json, sys; print(*[l["name"] for l in json.load(open(sys.argv[1])) if not l["name"].endswith(("-hinted", "-perf", "-ago"))])' "$TSN/bench/compare/libs/libs.json"); fi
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
cat > $P/one.sh <<'SH'
# one.sh <id> <dir> <tsconfig>
R=$PWD; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2; T=$R/B; CONF=$3; N=${1#lib-}
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
tsn() { TSN_LIB=$T/lib TSN_V2=1 TSN_OUT=$1 timeout 900 $T/target/release/tsn build $CONF > $1.log 2>&1 || { rm -f $1; echo "build $1: $(grep -v '^$' $1.log | head -2)" >> $O/fail; return 1; }; }
cc() { timeout 900 gcc -O1 -w -I $T/rt -o $2 $1 $(bash $T/tools/v2-libs.sh $1) -lm > $2.log 2>&1 || { echo "cc $2: $(grep error $2.log | head -3)" >> $O/fail; return 1; }; }
export TSN_V2_ESC_COUNT=1 TSN_V2_STACK_WHY=1   # (the second: with ESC_OPT=stack, why each literal is not on the stack: <lib>.why)
for k in sr nosr; do
  ( export TSN_V2_OPT=@ESC_OPT@; [ $k = nosr ] && export TSN_V2_OPT=-sr; tsn $O/$k.c && cc $O/$k.c $O/$k ) &
done; wait
for k in sr nosr; do
  [ -x $O/$k ] || continue
  s=$(date +%s%N); TSN_V2_ESC_OUT=$O/$k.esc timeout 1200 $O/$k > $O/$k.out 2> $O/$k.err; rc=$?; t=$(( ($(date +%s%N) - s) / 1000000 ))
  echo "$k rc=$rc ms=$t" >> $O/rc
done
mkdir -p $R/res; for k in sr nosr; do [ -f $O/$k.esc ] && cp $O/$k.esc $R/res/$N.$k.esc; done
grep -a '^v2 stackwhy' $O/sr.c.log > $R/res/$N.why 2>/dev/null
cat $O/rc $O/fail > $R/res/$N.rc 2>/dev/null; true
SH
sed -i "s/for k in sr nosr/for k in ${ESC_KINDS:-sr nosr}/" $P/one.sh   # ESC_KINDS=sr: only the build as it is
# ESC_OPT=...: TSN_V2_OPT of the first build (e.g. `stack`: what stack allocation leaves on the heap)
sed -i "s/@ESC_OPT@/${ESC_OPT:-}/" $P/one.sh
cat > $P/run.sh <<'SH'
xargs -P ${PAR:-6} -L 1 bash one.sh < list
tar czf ../$1-res.tgz -C res .
SH
D=esc-$$; tar czf $W/$D.tgz -C $P .; $IBX put $M $W/$D.tgz /data/home/$D.tgz; A=/data/home/.tsn-active/$D
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -rf $A /data/home/$D /data/home/$D.tgz' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && bash run.sh $D 2>&1" ${TSN_RR_TIMEOUT:-5400}
$IBX get $M /data/home/$D-res.tgz $W/r.tgz && tar xzf $W/r.tgz -C $OUT; $IBX exec $M "rm -f /data/home/$D-res.tgz" 60
