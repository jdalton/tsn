#!/bin/bash
# v2-acc.sh — the access census of the library workloads (bench/compare, group lib) and the ceilings of static access.
#   TSN_BENCH_MACHINE=<m> tools/v2-acc.sh <out dir> [names...]      (without names: every library but the variants)
#   ACCOPT=<list>: TSN_V2_OPT of every build (e.g. -pin,-arrcb: the census without those optimizations)
# For each library: built with TSN_V2_ACC_COUNT=1 and run (<out>/<lib>.acc: raw dump; <out>/<lib>.txt: table and top sites), then
# built as it is and with the known answers compiled in (TSN_V2_ACC_CEIL, src/acccount.rs; unsound, the output is compared with
# the ordinary build's): F own fields, #private and length; M methods (JS and built-in); A all. <out>/ceil.txt: best of RUNS=5, in turns.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd); M=${TSN_BENCH_MACHINE:?}; IBX="python3 $TSN/tools/ibx.py"
OUT=$1; shift; mkdir -p $OUT; W=$(mktemp -d); trap 'rm -rf $W' EXIT
if [ $# -eq 0 ]; then set -- $(python3 -c 'import json, sys; print(*[l["name"] for l in json.load(open(sys.argv[1])) if not l["name"].endswith(("-hinted", "-perf", "-ago"))])' "$TSN/bench/compare/libs/libs.json"); fi
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib --libs "$(IFS=,; echo "$*")" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; }
P=$W/pkg; rm -rf $P/tsnative $P/tsn/target $P/tsn/rt $P/tsn/lib
mkdir -p $P/B/target/release $P/B/lib $P/B/tools; cp "$TSN/target/release/tsn" $P/B/target/release/; cp -r "$TSN/rt" $P/B/rt; cp -r "$TSN/lib/." $P/B/lib/
cp "$TSN/tools/v2-libs.sh" "$TSN/tools/rt-libs.sh" "$TSN/tools/v2-acc.py" $P/B/tools/
for l in icu net; do [ -f "$TSN/$l/target/release/libtsn_$l.a" ] && { mkdir -p $P/B/$l/target/release; cp "$TSN/$l/target/release/libtsn_$l.a" $P/B/$l/target/release/; }; done
python3 - $P <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    for w in json.load(open(p + "/manifest.json"))["workloads"]: f.write("%s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"]))
PY
cat > $P/one.sh <<'SH'
# one.sh <id> <dir> <tsconfig>
R=$PWD; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2; T=$R/B; CONF=$3
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
tsn() { TSN_V2_OPT="$ACCOPT" TSN_LIB=$T/lib TSN_V2=1 TSN_OUT=$1 timeout 600 $T/target/release/tsn build $CONF > $1.log 2>&1 || { rm -f $1; echo "build $1: $(grep -v '^$' $1.log | head -2)" >> $O/fail; return 1; }; }
cc() { timeout 900 gcc $3 -w -I $T/rt -o $2 $1 $(bash $T/tools/v2-libs.sh $1) -lm > $2.log 2>&1 || { echo "cc $2: $(grep error $2.log | head -3)" >> $O/fail; return 1; }; }
export TSN_V2_ACC_COUNT=1; tsn $O/N.c && cc $O/N.c $O/N "-O1 -no-pie"; unset TSN_V2_ACC_COUNT
[ -x $O/N ] && { TSN_V2_ACC_OUT=$O/acc timeout 600 $O/N > $O/N.out 2> $O/N.err || echo "run N rc $?" >> $O/fail; nm $O/N > $O/nm; }
[ -s $O/acc ] && { python3 $T/tools/v2-acc.py table $O/acc 30 > $O/txt 2>&1; for k in F:fpl M:un A:fplun; do python3 $T/tools/v2-acc.py ceil $O/acc $O/nm ${k#*:} > $O/ceil.${k%%:*}; done; }
{ tsn $O/base.c && cc $O/base.c $O/base -O2; } & for k in F M A; do [ -s $O/ceil.$k ] && { (export TSN_V2_ACC_CEIL=$O/ceil.$k; tsn $O/$k.c && cc $O/$k.c $O/$k -O2) & }; done; wait
SH
cat > $P/run.sh <<'SH'
xargs -P 4 -L 1 bash one.sh < list
printf "%-20s %9s %7s %7s %7s\n" program base-ms F M A > ceil.txt
while read id dir conf; do O=$PWD/w/$id/o; (cd w/$id/$dir
  for r in $(seq $RUNS); do for k in base F M A; do [ -x $O/$k ] || continue
    s=$(date +%s%N); timeout 100 $O/$k > $O/$k.out 2>/dev/null; rc=$?; t=$(( ($(date +%s%N) - s) / 1000 )); [ $rc = 0 ] && echo $t >> $O/$k.t || echo $rc >> $O/$k.bad; done
    [ -f $O/base.t ] && [ $(head -1 $O/base.t) -gt 4000000 ] && [ $r -ge 2 ] && break; done
  python3 - $O ${id#lib-} <<'PY'
import os, sys
o, n = sys.argv[1:]
def best(k):
    try: return min(int(x) for x in open("%s/%s.t" % (o, k)))
    except Exception: return None
b = best("base"); r = "%-20s %9s" % (n, "%.1f" % (b / 1000) if b else "-")
for k in "FMA":
    t = best(k); ok = os.path.exists("%s/%s.out" % (o, k)) and open("%s/%s.out" % (o, k), "rb").read() == open(o + "/base.out", "rb").read()
    r += " %7s" % ("-" if not (t and b) else "%.3f" % (t / b) if ok and not os.path.exists("%s/%s.bad" % (o, k)) else "DIFF")
print(r + ("  " + open(o + "/fail").read().replace("\n", "; ")[:160] if os.path.exists(o + "/fail") else ""))
PY
  ) >> ceil.txt; done < list
python3 - >> ceil.txt <<'PY'
import math
for c, k in ((2, "F"), (3, "M"), (4, "A")):
    v = [float(l.split()[c]) for l in open("ceil.txt") if len(l.split()) > 4 and l.split()[c].replace(".", "").isdigit()]
    if v: print("geomean %s %.3f (%d)" % (k, math.exp(sum(map(math.log, v)) / len(v)), len(v)))
PY
mkdir res; cp ceil.txt res/; while read id rest; do for x in acc txt nm; do [ "$x" = nm ] || cp w/$id/o/$x res/${id#lib-}.$x 2>/dev/null; done; done < list; tar czf ../$1-res.tgz -C res .
cat ceil.txt
SH
D=acc-$$; tar czf $W/$D.tgz -C $P .; $IBX put $M $W/$D.tgz /data/home/$D.tgz; A=/data/home/.tsn-active/$D
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -rf $A /data/home/$D /data/home/$D.tgz' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && RUNS=${RUNS:-5} ACCOPT=${ACCOPT:-} bash run.sh $D 2>&1" ${TSN_RR_TIMEOUT:-5400}
$IBX get $M /data/home/$D-res.tgz $W/r.tgz && tar xzf $W/r.tgz -C $OUT; $IBX exec $M "rm -f /data/home/$D-res.tgz" 60
