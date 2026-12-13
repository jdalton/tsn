#!/bin/bash
# ago-profile.sh — AGO hints from one counting run, for an agent (docs/ago-v2.md, docs/ago-agent.md). Two forms:
#   tools/ago-profile.sh <out dir> --libs [names...]        the library workloads (bench/compare, group lib), on TSN_BENCH_MACHINE
#   tools/ago-profile.sh <out dir> <project dir> <tsconfig> <workload command...>     a project of this machine's file system
# A build of the program with every function's entry counted (TSN_V2_FN_COUNT=1), every dynamic point counted with its receivers'
# classes and call targets (TSN_V2_ACC_COUNT=1, the access census of tools/v2-acc.sh, extended to generic arithmetic and to
# parameters), the declaration paths (TSN_V2_DECLS) and no MIR inlining (TSN_V2_OPT=-inline: an entry count is an entry), runs the
# training workload once; tools/ago-profile.py turns the counts into <out>/<lib>/hints/<package>@<version>.tsn-hints, the
# dynamic-point list <out>/<lib>/points.tsv and <out>/<lib>/summary.txt. Use the hints with TSN_V2_HINTS=<out>/<lib>/hints (or
# all libraries at once: <out>/hints, every library's files).
# PROFOPT: TSN_V2_OPT of the counting build (default -inline; PROFOPT= : the ordinary pipeline, for the dynamic share of the program as
# it is built). Libraries: TRAIN=small (default) runs the benchmark with its loop bounds divided by 10 (a smaller input than the benchmark's:
# for-loop bounds >= 300 and `const N = ...` sizes); TRAIN=same runs the benchmark as it is.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd); IBX="python3 $TSN/tools/ibx.py"
OUT=$1; shift; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
if [ "${1:-}" != --libs ]; then
  # a local project
  PROJ=$(cd "$1" && pwd); CONF=$2; shift 2; R=$OUT/run; mkdir -p $R
  (cd $PROJ && TSN_V2=1 TSN_V2_OPT=${PROFOPT--inline} TSN_V2_FN_COUNT=1 TSN_V2_FN_TABLE=$R/fntable.tsv TSN_V2_ACC_COUNT=1 TSN_V2_DECLS=$R/decls.tsv TSN_OUT=$R/P.c "$TSN/target/release/tsn" build $CONF > $R/build.log 2>&1) || { tail -5 $R/build.log; exit 1; }
  gcc -O1 -no-pie -w -I "$TSN/rt" -o $R/P $R/P.c $(bash "$TSN/tools/v2-libs.sh" $R/P.c) -lm > $R/cc.log 2>&1 || { head -5 $R/cc.log; exit 1; }
  nm $R/P > $R/nm.txt
  (cd $PROJ && TSN_V2_FN_COUNT_OUT=$R/fn.txt TSN_V2_ACC_OUT=$R/acc.txt env TSN_PROG=$R/P "$@" > $R/run.out 2>&1) || echo "workload exit $?"
  python3 "$TSN/tools/ago-profile.py" $R $OUT; exit 0
fi
shift
M=${TSN_BENCH_MACHINE:?TSN_BENCH_MACHINE}; W=$(mktemp -d); trap 'rm -rf $W' EXIT
if [ $# -eq 0 ]; then set -- $(python3 -c 'import json, sys; print(*[l["name"] for l in json.load(open(sys.argv[1])) if not l["name"].endswith(("-hinted", "-perf", "-ago"))])' "$TSN/bench/compare/libs/libs.json"); fi
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib --libs "$(IFS=,; echo "$*")" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; }
P=$W/pkg; rm -rf $P/tsnative $P/tsn/target $P/tsn/rt $P/tsn/lib
mkdir -p $P/B/target/release $P/B/lib $P/B/tools; cp "$TSN/target/release/tsn" $P/B/target/release/; cp -r "$TSN/rt" $P/B/rt; cp -r "$TSN/lib/." $P/B/lib/
cp "$TSN/tools/v2-libs.sh" "$TSN/tools/rt-libs.sh" "$TSN/tools/ago-profile.py" $P/B/tools/
for l in icu net; do [ -f "$TSN/$l/target/release/libtsn_$l.a" ] && { mkdir -p $P/B/$l/target/release; cp "$TSN/$l/target/release/libtsn_$l.a" $P/B/$l/target/release/; }; done
python3 - $P <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    for w in json.load(open(p + "/manifest.json"))["workloads"]: f.write("%s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"]))
PY
cat > $P/shrink.py <<'PY'
# shrink.py <file>: the training input: for-loop bounds >= 300 and `const N = <int>` sizes divided by 10
import re, sys
p = sys.argv[1]; s = open(p).read()
def num(m):
    n = int(m.group(2).replace("_", "")); return m.group(1) + (str(max(n // 10, 30)) if n >= 300 else m.group(2))
def head(m): return re.sub(r"(<=?\s*)(\d[\d_]*)\b", num, m.group(0))
s = re.sub(r"for\s*\([^;]*;[^;]*;", head, s)
s = re.sub(r"(\bconst\s+(?:N|[A-Z_]*_N|ROUNDS|ITER[A-Z]*)\s*=\s*)(\d[\d_]*)\b", num, s)
open(p, "w").write(s)
PY
cat > $P/one.sh <<'SH'
# one.sh <id> <dir> <tsconfig>
R=$PWD; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2; T=$R/B; CONF=$3
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
[ "$TRAIN" = same ] || python3 $R/shrink.py cmp-bench.ts
TSN_LIB=$T/lib TSN_V2=1 TSN_V2_OPT="$PROFOPT" TSN_V2_FN_COUNT=1 TSN_V2_FN_TABLE=$O/fntable.tsv TSN_V2_ACC_COUNT=1 TSN_V2_DECLS=$O/decls.tsv TSN_OUT=$O/P.c timeout 900 $T/target/release/tsn build $CONF > $O/build.log 2>&1 || { echo "build: $(grep -v '^$' $O/build.log | head -2)" > $O/fail; exit 0; }
timeout 900 gcc -O1 -no-pie -w -I $T/rt -o $O/P $O/P.c $(bash $T/tools/v2-libs.sh $O/P.c) -lm > $O/cc.log 2>&1 || { echo "cc: $(grep error $O/cc.log | head -3)" > $O/fail; exit 0; }
nm $O/P > $O/nm.txt
TSN_V2_FN_COUNT_OUT=$O/fn.txt TSN_V2_ACC_OUT=$O/acc.txt timeout 900 $O/P > $O/run.out 2> $O/run.err || echo "run rc $?" >> $O/fail
python3 $T/tools/ago-profile.py $O $O/res > $O/res.log 2>&1 || echo "profile: $(tail -2 $O/res.log)" >> $O/fail
SH
cat > $P/run.sh <<'SH'
xargs -P 6 -L 1 bash one.sh < list
mkdir -p res/hints; while read id rest; do n=${id#lib-}; O=w/$id/o; mkdir -p res/$n; cp -r $O/res/. res/$n/ 2>/dev/null; cp $O/fail res/$n/ 2>/dev/null
  [ -d $O/res/hints ] && cp $O/res/hints/* res/hints/ 2>/dev/null; echo "== $n"; cat $O/fail 2>/dev/null; cat $O/res/summary.txt 2>/dev/null; done < list
tar czf ../$1-res.tgz -C res .
SH
D=agop-$$; tar czf $W/$D.tgz -C $P .; $IBX put $M $W/$D.tgz /data/home/$D.tgz; A=/data/home/.tsn-active/$D
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -rf $A /data/home/$D /data/home/$D.tgz' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && TRAIN=${TRAIN:-small} PROFOPT='${PROFOPT--inline}' bash -c 'export TRAIN PROFOPT; bash run.sh $D' 2>&1" ${TSN_RR_TIMEOUT:-5400}
$IBX get $M /data/home/$D-res.tgz $W/r.tgz && tar xzf $W/r.tgz -C $OUT; $IBX exec $M "rm -f /data/home/$D-res.tgz" 60
$IBX idle-suspend $M
