#!/bin/bash
# v2-rtvar.sh — variants of the prebuilt PGO runtime (profile, flags) on kept programs, all timed in one table against the
# one-file build (docs/ago-v2.md "Runtime PGO"; one hold of the bench lock for every variant).
#
#   tools/v2-rtvar.sh <keep name> <variants file>        TSN_BENCH_MACHINE: the machine; RUNS=5
#   BUILD_MACHINE=<another pool machine with the kept programs>: everything is compiled there, the executables (and the kept
#   project directories when the timing machine has none) are shipped, and the timing machine only times, under its lock
#
# <keep name>: /data/home/<keep name> on the machine, left by `KEEPC=<keep name> tools/v2-libab.sh [names...]` (per program its C,
# the runtime, the project directory, the link arguments, the expected output).
# Variants file, one a line: `<name>|<profile dir>|<runtime unit flags>|<program unit flags>` (# comments):
#   <profile dir>: local, <key>.gcda per runtime configuration (tools/v2-rtprof.sh) or rt.gcda for all (tools/v2-gcda.py);
#   <profile dir>/lib/<program>/ when there is one: that program's own profile (held-out: trained without it); `-`: the runtime
#   unit without a profile;
#   a program whose configuration has no profile there is built as one file in that variant (what tools/v2-rtpgo-cc.sh does) and
#   counts with ratio 1 — the table's `cov` says how many had a profile;
#   runtime unit flags: after `-O2 -fprofile-use -fprofile-correction` (e.g. -fprofile-partial-training);
#   program unit flags: after `-O2 -DTSN2_MULTI` (e.g. -DTSN2_MULTI_INLINE); `@NOINL=<share>@` there: -DTSN2_MULTI_INLINE with every
#   runtime function whose share of the profile's arc executions is below <share> redeclared noinline (only the hot ones inlined).
# A = the program as one file, gcc -O2. Output: per program A's ms and each variant's time / A (DIFF: its output is not A's
# reference), then per variant: geomean over all programs, over the programs with a profile, .text total / A's, `profile match`.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
KEEP=${1:?usage: v2-rtvar.sh <keep name> <variants file>}; VARS=${2:?usage: v2-rtvar.sh <keep name> <variants file>}
M=${TSN_BENCH_MACHINE:?TSN_BENCH_MACHINE: the machine}; IBX="python3 $TSN/tools/ibx.py"
W=$(mktemp -d); trap 'rm -rf $W' EXIT
mkdir -p $W/p/prof; : > $W/p/vars
grep -v '^ *#' "$VARS" | grep . | while IFS='|' read -r n pd rf uf; do
  [ "$pd" = - ] || { mkdir -p $W/p/prof/$n; cp -r "$pd"/. $W/p/prof/$n/; }
  echo "$n|$rf|$uf" >> $W/p/vars
done
cp "$TSN/tools/v2-gcda.py" $W/p/
cat > $W/p/pmatch.py <<'PY'
import re, sys
k = {"moved": set(), "dropped": set(), "none": set()}
for l in sys.stdin:
    m = re.search(r"function ‘([^’]*)’", l)
    if not m: continue
    if "source locations" in l: k["moved"].add(m.group(1))
    elif "control flow of function" in l or "number of counters" in l: k["dropped"].add(m.group(1))
    elif "not found in profile data" in l: k["none"].add(m.group(1))
print("profile match: used with moved lines %d, control flow changed (dropped) %d, no profile %d" % (len(k["moved"]), len(k["dropped"]), len(k["none"])))
PY
cat > $W/p/bl.sh <<'SH'
# bl.sh <program>: A and every variant's executable of one program
L=$1; K=/data/home/$KEEP/$L; O=$R/o/$L; mkdir -p $O; cd $K
libs=$(cat libs); defs=$(grep -E '^#define TSN2_[A-Z0-9_]+ 1$' B.c | awk '{ print "-D" $2 "=1" }' | LC_ALL=C sort -u | tr '\n' ' '); key=$(echo "$defs" | md5sum | cut -c1-12)
gcc -O2 -w -I rt -o $O/A B.c $libs -lm > $O/A.log 2>&1 || echo "$L A: cc failed" >> $R/fail
while IFS='|' read -r n rf uf; do
  U=$R/rt/$n/$key; PD=$R/prof/$n; [ -d $PD/lib/$L ] && { U=$U-$L; PD=$PD/lib/$L; }; mkdir -p $U
  ( flock 9
    if [ ! -f $U/done ]; then cd $U; ln -sfn $K/rt v2; pf=
      if [ -d $R/prof/$n ]; then g=$PD/$key.gcda; [ -f $g ] || g=$PD/rt.gcda; [ -f $g ] && { cp $g rt.gcda; pf="-fprofile-use -fprofile-correction -Wmissing-profile -Wno-error=coverage-mismatch"; } || touch noprof; fi
      [ -f noprof ] || gcc -O2 $pf $rf $defs -DTSN2_MULTI -DTSN2_RT_IMPL -I v2 -ffunction-sections -fdata-sections -c v2/tsn2_rt.c -o rt.o > use.log 2>&1 || echo "$n $key: runtime unit failed: $(grep -m2 error use.log)" >> $R/fail
      touch done
    fi ) 9> $U.lock
  if [ -f $U/noprof ]; then ln -sf A $O/$n; echo "$L" >> $R/noprof.$n
  else   # (the program's unit depends on its flags only: compiled once for the variants that share them)
    case "$uf" in *@NOINL=*)   # @NOINL=<share>@: -DTSN2_MULTI_INLINE with every runtime function below that share of the profile noinline
      sh=${uf#*@NOINL=}; sh=${sh%%@*}; H=$U/noinl-$sh.h
      ( flock 9; [ -f $H ] || { printf '#include "tsn2.h"\n#include "tsn2_node.h"\n' | gcc -w $defs -DTSN2_MULTI -DTSN2_MULTI_INLINE -I rt -x c - -fsyntax-only -aux-info $U/decls.txt 2> $U/decls.err
          grep -E ':[NO]F \*/ extern ' $U/decls.txt | sed -E 's#^/\*[^*]*\*/ ##; s#/\*.*##' | grep -oE '[A-Za-z_][A-Za-z0-9_]* \(' | awk '{ print $1 }' | grep -E '^_*tsn' | LC_ALL=C sort -u > $U/inl.txt
          python3 $R/v2-gcda.py hot $U/rt.gcda --share $sh < $U/inl.txt | LC_ALL=C sort -u > $U/hot-$sh.txt
          LC_ALL=C comm -23 $U/inl.txt $U/hot-$sh.txt | sed 's/.*/inline __typeof__(&) & __attribute__((noinline, noclone));/' > $H.t; mv $H.t $H; } ) 9> $U.lock
      uf="${uf%%@NOINL=*} -DTSN2_MULTI_INLINE $defs -include tsn2.h -include tsn2_node.h -include $H ${uf#*@NOINL=*@}"; echo "$n $key: $(wc -l < $U/inl.txt) inline runtime functions, $(wc -l < $U/hot-$sh.txt) stay inlinable" >> $R/noinl.log;;
    esac
    po=$O/u-$(echo "$uf" | md5sum | cut -c1-8).o
    [ -f $po ] || gcc -O2 -w $uf -DTSN2_MULTI -I rt -c B.c -o $po $(for f in $libs; do case $f in -g*|-f*) echo $f;; esac; done) > $O/$n.log 2>&1 || echo "$L $n: cc failed: $(grep -m2 error $O/$n.log)" >> $R/fail
    gcc -o $O/$n $po $U/rt.o $libs -lm -Wl,--gc-sections >> $O/$n.log 2>&1 || echo "$L $n: link failed: $(grep -m2 'error\|undefined' $O/$n.log)" >> $R/fail
  fi
done < $R/vars
SH
cat > $W/p/run.sh <<'SH'
export R=$PWD KEEP
if [ "$PHASE" != time ]; then ls /data/home/$KEEP > list || exit 1; xargs -P ${JOBS:-5} -L 1 bash bl.sh < list; fi
[ "$PHASE" = build ] && exit 0
names=$(cut -d'|' -f1 vars)
t1() { local s=$(date +%s%N); timeout 120 "$@" > $OUT 2> $OUT.err; local rc=$? e=$(date +%s%N); [ $rc = 0 ] && T=$(( (e - s) / 10000 )) || T=rc$rc; }
min() { case $1 in "") echo $2;; rc*) echo $1;; *) case $2 in rc*) echo $2;; *) [ $2 -lt $1 ] && echo $2 || echo $1;; esac;; esac; }
printf "%-16s %8s" program A; for n in $names; do printf " %9s" $n; done; echo
while read L; do K=/data/home/$KEEP/$L; O=$R/o/$L; [ -x $O/A ] || continue; cd $K/$(cat $K/dir)
  declare -A b=(); a=
  for r in $(seq $RUNS); do
    OUT=$O/A.out; t1 $O/A; a=$(min "$a" $T)
    for n in $names; do [ -x $O/$n ] || continue; if [ -L $O/$n ]; then b[$n]=same; continue; fi; OUT=$O/$n.out; t1 $O/$n; b[$n]=$(min "${b[$n]:-}" $T); done
    [ ${#a} -gt 6 ] && [ $r -ge 2 ] && break
  done
  cd $R; printf "%-16s %8s" $L $(awk -v a=$a 'BEGIN { if (a ~ /^[0-9]+$/) printf "%.1f", a / 100; else print a }'); row=
  for n in $names; do v=${b[$n]:-}; x=-
    case "$v" in same) x=1.000;; rc*|"") x=$v;; *) case $a in rc*) ;; *) x=$(awk -v a=$a -v b=$v 'BEGIN { printf "%.3f", b / a }'); cmp -s $O/$n.out $O/A.out || x=DIFF;; esac;; esac
    printf " %9s" "${x:--}"; row="$row ${x:--}"; done; echo; echo "$L$row" >> rows
  unset b
done < list
i=1; for n in $names; do i=$((i + 1))
  g=$(awk -v i=$i '$i ~ /^[0-9.]+$/ { s += log($i); c++ } END { if (c) printf "%.3f (%d)", exp(s / c), c; else print "-" }' rows)
  gp=$(awk -v i=$i 'NR == FNR { np[$1] = 1; next } $i ~ /^[0-9.]+$/ && !($1 in np) { s += log($i); c++ } END { if (c) printf "%.3f (%d)", exp(s / c), c; else print "-" }' $([ -f noprof.$n ] && echo noprof.$n || echo /dev/null) rows)
  tx=$(while read L; do [ -x o/$L/A ] && [ -x o/$L/$n ] && echo "$(size -A $(readlink -f o/$L/A) | awk '$1 == ".text" { print $2 }') $(size -A $(readlink -f o/$L/$n) | awk '$1 == ".text" { print $2 }')"; done < list | awk '{ a += $1; b += $2; s += log($2 / $1); c++ } END { if (c) printf "%.3f (per program %.3f)", b / a, exp(s / c) }')
  pm=; for u in $(ls rt/$n/*/use.log 2>/dev/null | head -3); do [ -s $u ] && pm="$pm [$(basename $(dirname $u)): $(python3 pmatch.py < $u | sed 's/profile match: //')]"; done
  echo "variant $n: geomean B/A $g, with a profile $gp, .text $tx$pm"
done
[ -f noinl.log ] && sort -u noinl.log
[ -f fail ] && { echo "== failures"; cat fail; }
exit 0
SH
D=rv-$$; A=/data/home/.tsn-active/$D
tar czf $W/$D.tgz -C $W/p .
set +e
if [ -n "${BUILD_MACHINE:-}" ]; then   # built there (no timing, no bench lock), the executables shipped to the timing machine
  B=$BUILD_MACHINE
  $IBX put $B $W/$D.tgz /data/home/$D.tgz
  $IBX run $B /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -f $A' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && KEEP=$KEEP PHASE=build JOBS=10 bash run.sh 2>&1; cd /data/home && tar czf $D.o.tgz --exclude='*.o' --exclude='*.gcda' --exclude=prof $D && tar czf $D.k.tgz --exclude='*.a' --exclude=B.c --exclude='$KEEP/*/rt' $KEEP; rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-7000} || { echo "build phase failed"; exit 1; }
  $IBX get $B /data/home/$D.o.tgz $W/o.tgz && $IBX get $B /data/home/$D.k.tgz $W/k.tgz || exit 1
  $IBX exec $B "rm -f /data/home/$D.o.tgz /data/home/$D.k.tgz" 60 > /dev/null; $IBX idle-suspend $B
  $IBX put $M $W/o.tgz /data/home/$D.o.tgz && $IBX put $M $W/k.tgz /data/home/$D.k.tgz || exit 1
  $IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -f $A' EXIT; cd /data/home && { [ -d $KEEP ] || tar xzf $D.k.tgz; } && tar xzf $D.o.tgz && cd $D && KEEP=$KEEP PHASE=time RUNS=${RUNS:-5} flock /tmp/tsn-bench.lock bash run.sh 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.o.tgz /data/home/$D.k.tgz" ${TSN_RR_TIMEOUT:-7000}
  rc=$?
  [ $rc = 0 ] || $IBX exec $M "rm -rf $A /data/home/$D /data/home/$D.o.tgz /data/home/$D.k.tgz" 60
  $IBX idle-suspend $M
  exit $rc
fi
$IBX put $M $W/$D.tgz /data/home/$D.tgz
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -f $A' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && KEEP=$KEEP PHASE=all RUNS=${RUNS:-5} flock /tmp/tsn-bench.lock bash run.sh 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-7000}
rc=$?
[ $rc = 0 ] || $IBX exec $M "rm -rf $A /data/home/$D /data/home/$D.tgz" 60
$IBX idle-suspend $M
exit $rc
