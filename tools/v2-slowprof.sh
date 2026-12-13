#!/bin/bash
# v2-slowprof.sh — perf profile of bench/train workloads built by v2 (default: the ones in bench/train/_slow; docs/REPORT-v2slow.md).
#   TSN_BENCH_MACHINE=<pool machine> tools/v2-slowprof.sh [names...]
#   DIR=bench/train/_slow  OUT=slowprof-out (one <name>.folded per program, tools/v2-gap-fold.py format; <name>.fnsym)
#   PLIMIT=25: seconds the profiled run may take (a slower program is cut there: the profile is of its first PLIMIT seconds)
#   LIMIT=120: seconds of the timed runs (v2 and Node, one each); TOP=25 rows; FREQ=2000; TSN_V2_OPT passes through
#   EXTRA=<dir>: more programs, <dir>/<name>.ts single files (no node_modules needed)
# Not a timing tool (no bench lock): the times are one run each, for orientation.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd); IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:?set TSN_BENCH_MACHINE}
SRC=${DIR:-$TSN/bench/train/_slow}; SRC=$(cd "$SRC" && pwd); OUT=$(mkdir -p ${OUT:-slowprof-out} && cd ${OUT:-slowprof-out} && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
P=$W/pkg; T=$P/tsn; mkdir -p $T/target/release $T/tools $T/lib $P/w
cp "${BIN:-$TSN/target/release/tsn}" $T/target/release/tsn
cp -r "$TSN/rt" $T/rt; rm -rf $T/rt/tests; cp -r "$TSN/lib/." $T/lib/; cp "$TSN/tools/v2-libs.sh" "$TSN/tools/v2-gap-fold.py" $T/tools/
for l in icu net; do [ -f "$TSN/$l/target/release/libtsn_$l.a" ] && { mkdir -p $T/$l/target/release; cp "$TSN/$l/target/release/libtsn_$l.a" $T/$l/target/release/; }; done
cp -r "$TSN/bench/train/node_modules" $P/node_modules
[ $# -gt 0 ] || set -- $(cd "$SRC" && ls */bench.ts | cut -d/ -f1)
: > $P/list
for n in "$@"; do
  g=$P/w/x-$n/p; mkdir -p $g
  if [ -n "${EXTRA:-}" ] && [ -f "$EXTRA/$n.ts" ]; then cp "$EXTRA/$n.ts" $g/bench.ts; else [ -f "$SRC/$n/bench.ts" ] || { echo "no $SRC/$n/bench.ts"; exit 1; }; cp "$SRC/$n"/*.ts $g/; fi
  ln -s ../../../node_modules $g/node_modules; cp "$TSN/bench/train/tsconfig.json" $g/
  echo "x-$n p tsconfig.json bench.ts" >> $P/list; done
sed -n '/^cat > \$P\/getperf.sh/,/^SH$/p' "$TSN/tools/v2-gap.sh" | sed '1d;$d' > $P/getperf.sh
cat > $P/build.sh <<'SH'
R=$PWD; T=$R/tsn; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2
bun build $4 --target=node --format=esm --outfile $O/bundle.mjs > $O/bun.log 2>&1
if ! TSN_NO_TYPECHECK=1 TSN_V2=1 TSN_LIB=$T/lib TSN_OUT=$O/v2.c timeout 600 $T/target/release/tsn build $3 > $O/v2.log 2>&1; then { echo build; grep -v '^$' $O/v2.log; } > $O/fail.v2; exit 0; fi
L=$(bash $T/tools/v2-libs.sh $O/v2.c)
timeout 900 gcc -O2 -w -I $T/rt -o $O/v2 $O/v2.c $L -lm > $O/v2cc.log 2>&1 || { echo cc; grep -m5 error $O/v2cc.log; } > $O/fail.v2
timeout 900 gcc -O2 -w -g -fno-omit-frame-pointer -I $T/rt -o $O/v2p $O/v2.c $L -lm > $O/v2pcc.log 2>&1
exit 0
SH
cat > $P/run.sh <<'SH'
export PATH=/data/home/.local/bin:/data/home/.bun/bin:$PATH
NJ=node; [ -x /data/home/node24/bin/node ] && NJ=/data/home/node24/bin/node
R0=$PWD; PD=/data/home/v2gap-perf; bash getperf.sh $PD > /dev/null 2>&1 || echo "perf: unpacking failed"
PF="env LD_LIBRARY_PATH=$(cat $PD/ldpath) $PD/x/usr/bin/perf"; U=$(id -un); mkdir -p res
xargs -P 6 -L 1 bash build.sh < list
ms() { local s=$(date +%s%N); timeout $LIMIT "$@" > $O/$1x.out 2>/dev/null; local rc=$?; local e=$(date +%s%N); [ $rc = 0 ] && echo $(( (e - s) / 1000000 )) || echo "rc$rc(>$(( (e - s) / 1000000 )))"; }
while read id dir conf entry; do
  O=$PWD/w/$id/o; L=${id#x-}; cd w/$id/$dir
  if [ -f $O/fail.v2 ]; then echo "== $L FAIL"; head -8 $O/fail.v2; cd $R0; continue; fi
  s=$(date +%s%N); timeout $LIMIT $O/v2 > $O/v2.out 2>/dev/null; rc=$?; e=$(date +%s%N); t2=$(( (e - s) / 1000000 )); [ $rc = 0 ] || t2="rc$rc(>$t2)"
  s=$(date +%s%N); timeout $LIMIT $NJ $O/bundle.mjs > $O/node.out 2>/dev/null; e=$(date +%s%N); tn=$(( (e - s) / 1000000 ))
  c=DIFF; cmp -s $O/v2.out $O/node.out && c=same
  echo "== $L v2 $t2 ms  node $tn ms  output $c  text $(size -A $O/v2 | awk '$1 == ".text" { print $2 }')"
  sudo -n $PF record -q -e cpu-clock -F $FREQ -g -o $O/v2.data -- sudo -n -u $U timeout $PLIMIT $O/v2p > /dev/null 2>$O/perf2.err
  sudo -n chown $U $O/v2.data; $PF script -i $O/v2.data -F comm,pid,tid,ip,sym,symoff,dso > $O/v2.script 2>/dev/null
  python3 $R0/tsn/tools/v2-gap-fold.py $O/v2.script $O/v2p $R0/res/$L.folded
  grep '^TSN2_FNSYM(' $O/v2.c > $R0/res/$L.fnsym
  [ -n "$KEEPC" ] && gzip -c $O/v2.c > $R0/res/$L.c.gz
  python3 - $R0/res/$L.folded $R0/res/$L.fnsym $TOP <<'PY'
import sys, collections, re
self_, incl = collections.Counter(), collections.Counter(); tot = 0
names = {}
for l in open(sys.argv[2], errors="replace"):
    m = re.match(r'TSN2_FNSYM\((\w+),\s*"((?:[^"\\]|\\.)*)"(?:,\s*"((?:[^"\\]|\\.)*)")?', l)
    if m: names[m.group(1)] = m.group(2) + (" " + m.group(3).split("node_modules/")[-1] if m.group(3) else "")
def nm(f):
    f = re.sub(r"@v2p?\.c(:\d+)?$", "", f); m = re.search(r"[0-9a-f]{16}", f)
    return f + (" [" + names[m.group(0)] + "]" if m and m.group(0) in names else "")
for l in open(sys.argv[1], errors="replace"):
    p = l.rstrip("\n").split("\t")
    if len(p) < 3: continue
    n = int(p[1]); fr = p[2].split(";"); tot += n
    # self: the innermost non-inlined frame's function (inlined helpers shown separately below)
    self_[nm(fr[0])] += n
    for f in set(nm(x) for x in fr): incl[f] += n
print("  samples %d" % tot)
print("  -- self (leaf frame, inlined helpers as ~name)")
for f, n in self_.most_common(int(sys.argv[3])): print("  %5.1f%%  %s" % (100.0 * n / max(tot, 1), f[:150]))
print("  -- inclusive")
for f, n in incl.most_common(int(sys.argv[3])): print("  %5.1f%%  %s" % (100.0 * n / max(tot, 1), f[:150]))
PY
  rm -f $O/v2.data $O/v2.script; cd $R0
done < list
SH
D=sp-$$; K=/data/home/.tsn-active/$D
tar czf $W/$D.tgz -C $P .
$IBX wake $M > /dev/null 2>&1 || true
$IBX put $M $W/$D.tgz /data/home/$D.tgz
set +e
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $K; trap 'rm -f $K' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && LIMIT=${LIMIT:-120} PLIMIT=${PLIMIT:-25} TOP=${TOP:-25} FREQ=${FREQ:-2000} KEEPC='${KEEPC:-}' TSN_V2_OPT='${TSN_V2_OPT:-}' bash run.sh 2>&1 && tar czf /data/home/$D.res.tgz res; cd / && rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-7200}
rc=$?
if $IBX get $M /data/home/$D.res.tgz $W/res.tgz 2>/dev/null; then tar xzf $W/res.tgz -C $W && cp -r $W/res/. $OUT/; fi
$IBX exec $M "rm -rf $K /data/home/$D /data/home/$D.tgz /data/home/$D.res.tgz" 60
$IBX idle-suspend $M
exit $rc
