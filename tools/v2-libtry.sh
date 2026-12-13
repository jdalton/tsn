#!/bin/bash
# v2-libtry.sh — the library programs of bench/compare under several settings of one compiler: solver census and run time of
# each, on a pool machine (a quick look while working on the solver; tools/v2-libbench.sh is the measurement).
#   tools/v2-libtry.sh <lib>...          VARIANTS="base= x=TSN_V2_OPT=-pic": one column per name=environment (A=1,B=2)
#   RUNS=1 best of RUNS; RUNS=0: census only; LIMIT=60; CENSUS=1 prints the whole census of each; PERF=<rows> profiles (tools/v2-prof.sh's sampler);
#   KEEP=1 leaves the job's directory on the machine (o/<lib>.<variant>/v2.c, v2);
#   BIN=<tsn>; M=<machine>; RTS="base=<dir> x=<dir>": another checkout's rt/ for a variant
# Columns: operations of the program on Top / all; functions escaped / all; milliseconds; `!` when the output differs from
# the first variant's.
# The libraries' sources stay on the machine (/data/home/v2libtry); FRESH=1 sends them again.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
IBX="python3 $TSN/tools/ibx.py"; M=${M:-$($IBX default-machine libtry)}; R=/data/home/v2libtry
W=$(mktemp -d); trap 'rm -rf $W' EXIT
$IBX wake $M
if [ -n "${FRESH:-}" ] || ! $IBX exec $M "test -f $R/list" 60 > /dev/null 2>&1; then
  python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; }
  python3 - $W/pkg <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    for w in json.load(open(p + "/manifest.json"))["workloads"]:
        f.write("%s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"]))
PY
  tar czf $W/p.tgz -C $W/pkg list w types
  $IBX put $M $W/p.tgz /data/home/v2libtry.tgz
  $IBX exec $M "rm -rf $R && mkdir -p $R && cd $R && tar xzf ../v2libtry.tgz && rm ../v2libtry.tgz" 300
fi
J=job-$$; T=$W/t; mkdir -p $T/target/release $T/tools
cp "${BIN:-$TSN/target/release/tsn}" $T/target/release/tsn
cp -r "$TSN/rt" $T/rt; mkdir -p $T/lib; cp -r "$TSN/lib/." $T/lib/; cp "$TSN/tools/v2-libs.sh" $T/tools/
for x in ${RTS:-}; do cp -r "${x#*=}" $T/rt-${x%%=*}; done
mkdir -p $T/icu/target/release $T/net/target/release; cp "$TSN/icu/target/release/libtsn_icu.a" $T/icu/target/release/; cp "$TSN/net/target/release/libtsn_net.a" $T/net/target/release/
cat > $T/one.sh <<'SH'
# one.sh <lib> <variant> <env>: build and compile
R=/data/home/v2libtry; T=$PWD; read id dir conf < <(grep "^lib-$1 " $R/list); O=$T/o/$1.$2; mkdir -p $O; cd $R/w/$id/$dir
RT=$T/rt; [ -d $T/rt-$2 ] && RT=$T/rt-$2
env $(tr , ' ' <<< "$3") TSN_V2=1 TSN_V2_STATS=guards TSN_V2_GUARDS_OUT=$O/g.txt TSN_LIB=$T/lib TSN_OUT=$O/v2.c timeout 600 $T/target/release/tsn build $conf > $O/log 2>&1 || { echo build > $O/fail; exit 0; }
[ "$RUNS" = 0 ] && exit 0
gcc -O2 -w ${PERF:+-g -fno-omit-frame-pointer} -I $RT -o $O/v2 $O/v2.c $(bash $T/tools/v2-libs.sh $O/v2.c) -lm > $O/cclog 2>&1 || echo cc > $O/fail
exit 0
SH
cat > $T/run.sh <<'SH'
T=$PWD
for l in $LIBS; do for v in $VARIANTS; do echo $l ${v%%=*} "${v#*=}"; done; done > jobs
xargs -P 6 -I{} bash -c 'bash one.sh {}' < jobs
printf "%-24s" program; for v in $VARIANTS; do printf " %34s" ${v%%=*}; done; echo
for l in $LIBS; do
  read id dir conf < <(grep "^lib-$l " /data/home/v2libtry/list); printf "%-24s" $l; first=
  for v in $VARIANTS; do v=${v%%=*}; O=$T/o/$l.$v; first=${first:-$O}
    if [ -f $O/fail ]; then c="fail:$(cat $O/fail)"; else
      c=$(awk '/^-- program/ { p = 1 } /^-- lib/ { p = 0 } p && $1 == "all" { top += $7; all += $9 } /^functions of the program that escape/ { } END { printf "%d/%d", top, all }' $O/g.txt)
      c="$c $(grep -oE "Escaped functions of the program: [0-9]+ of [0-9]+" $O/g.txt | sed "s/.*: //; s/ of /\//")"
      if [ "$RUNS" != 0 ]; then b=
        for r in $(seq $RUNS); do s=$(date +%s%N); (cd /data/home/v2libtry/w/$id/$dir; timeout ${LIMIT:-60} $O/v2 > $O/out 2> $O/err); rc=$?; e=$(date +%s%N); t=$(( (e - s) / 1000000 )); [ $rc = 0 ] || t=rc$rc; if [ -z "$b" ] || [ "$t" -lt "$b" ] 2>/dev/null; then b=$t; fi; done
        cmp -s $O/out $first/out || b="$b!"; c="$c $b"
      fi
    fi
    printf " %34s" "$c"
  done; echo
done
for l in $LIBS; do for v in $VARIANTS; do v=${v%%=*}; O=$T/o/$l.$v; [ -f $O/fail ] && { echo "== $l $v"; tail -4 $O/log $O/cclog 2>/dev/null | cut -c1-300; }; [ -n "$CENSUS" ] && { echo "== census $l $v"; cat $O/g.txt; }
  if [ -n "$PERF" ] && [ -x $O/v2 ]; then echo "== perf $l $v"; read id dir conf < <(grep "^lib-$l " /data/home/v2libtry/list); (cd /data/home/v2libtry/w/$id/$dir; gcc -O2 -shared -fPIC -o $T/samp.so $T/samp.c -ldl; rm -f $O/samples.txt; SAMP_OUT=$O/samples.txt LD_PRELOAD=$T/samp.so $O/v2 > /dev/null 2>&1; python3 $T/rep.py $O/v2 $O/samples.txt $PERF); fi; done; done
exit 0
SH
awk "/^cat > .W.samp.c/ { p = 1; next } /^C\$/ { p = 0 } p" "$TSN/tools/v2-prof.sh" > $T/samp.c
awk "/^cat > .W.rep.py/ { p = 1; next } /^PY\$/ { p = 0 } p" "$TSN/tools/v2-prof.sh" > $T/rep.py
tar czf $W/j.tgz -C $T .
$IBX put $M $W/j.tgz /data/home/$J.tgz
$IBX run $M /data/home/$J.run "mkdir -p /data/home/.tsn-active /data/home/$J; touch /data/home/.tsn-active/$J; cd /data/home/$J && tar xzf ../$J.tgz && LIBS='$*' VARIANTS='${VARIANTS:-base=}' RUNS=${RUNS:-1} LIMIT=${LIMIT:-60} CENSUS='${CENSUS:-}' PERF='${PERF:-}' bash run.sh 2>&1; cd /; [ -n '${KEEP:-}' ] && echo kept /data/home/$J || rm -rf /data/home/$J; rm -rf /data/home/$J.tgz /data/home/.tsn-active/$J" 3600
