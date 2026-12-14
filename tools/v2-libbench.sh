#!/bin/bash
# v2-libbench.sh — the library workloads of bench/compare (group lib) built by tsn, timed against Node and Bun on the bench machine.
#   tools/v2-libbench.sh [names...]       e.g. tools/v2-libbench.sh marked yaml    (all of them when no names)
#   RUNS=3: best of RUNS wall-clock times; LIMIT=60: seconds one run may take; BIN=<tsn>: the compiler (default target/release/tsn)
#   PERF=1: after the table, the 25 hottest functions of each tsn program (perf)
#   The program is compiled by tools/v2-rtpgo-cc.sh: with the shipped runtime profile of its configuration (rt/prof/) when
#   there is one, else as one file. HOLDOUT=<dir>: each library's held-out profile instead, <dir>/lib/<library>/<key>.gcda
#   (tools/v2-libab.sh RTM=k<N> RTMKEEP=: the library measured with a profile trained without it); RTPGO=0: one file always.
#   The table says which: after it, `profile: <library> <shipped|held-out|none> (<configuration key>)`.
# The library sources are upstream's, unchanged (tools/libs-pristine.py check runs first and refuses a table otherwise).
# Every program is built first (in parallel), all under the bench lock. Node and Bun run the same single-file bundle bench/compare uses
# (`bun build`; `bun run` for the Bun column), timed the same way (RUNS, LIMIT). A row says `fail:<step>` when tsn cannot build, compile or run the program, DIFF when its output is not Node's (a Bun column that differs from Node's says DIFF too);
# the reason is printed after the table.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
libs=(); [ $# -gt 0 ] && libs=(--libs "$(IFS=,; echo "$*")")
# the table's claim is "the library sources are not changed": no table when a library tree is not the recorded upstream source
python3 "$TSN/tools/libs-pristine.py" check "$@" || { echo "v2-libbench: refused (tools/libs-pristine.py check failed; tools/libs-pristine.py fetch <name> restores a tree)"; exit 1; }
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib --v2-only "${libs[@]}" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; }
grep '^warning: no AGO hints ' "$W/prep.log" >&2 || true
P=$W/pkg
[ -n "${BIN:-}" ] && cp "$BIN" $P/tsn/target/release/tsn
cp "$TSN/tools/v2-libs.sh" "$TSN/tools/v2-rtpgo-cc.sh" $P/tsn/tools/
[ -d "$TSN/rt/prof" ] && { mkdir -p $P/tsn/rt; cp -r "$TSN/rt/prof" $P/tsn/rt/; }
[ -n "${HOLDOUT:-}" ] && cp -r "$HOLDOUT" $P/holdout
python3 - $P <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    for w in json.load(open(p + "/manifest.json"))["workloads"]:
        f.write("%s %s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"], w["bundle_src"].split("/")[-1]))
PY
cat > $P/build.sh <<'SH'
# build.sh <id> <dir> <tsconfig> <entry>
R=$PWD; T=$R/tsn; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
bun build $4 --target=node --format=esm --outfile $O/bundle.mjs > $O/bun.log 2>&1 || cp $O/bun.log $O/fail.node
if ! TSN_OUT=$O/v2.c timeout 600 $T/target/release/tsn build $3 > $O/v2.log 2>&1; then { echo build; grep -v '^$' $O/v2.log; } > $O/fail.v2
else
  k=$(echo "$(grep -E '^#define TSN2_[A-Z0-9_]+ 1$' $O/v2.c | awk '{ print "-D" $2 "=1" }' | LC_ALL=C sort -u | tr '\n' ' ')" | md5sum | cut -c1-12)
  pd=$T/rt/prof; src=shipped; [ -d $R/holdout ] && { pd=$R/holdout/lib/${1#lib-}; src=held-out; }
  if ! V2_RTPGO=$RTPGO V2_RTPROF=$pd V2_RTCACHE=$R/rtcache V2_RTPGO_SAY=$O/said timeout 900 bash $T/tools/v2-rtpgo-cc.sh $O/v2.c $O/v2 > $O/v2cc.log 2>&1; then { echo cc; cat $O/v2cc.log; } > $O/fail.v2; fi
  [ "$(cat $O/said 2>/dev/null)" = none ] && src=none; echo "${1#lib-} $src ($k)" > $O/prof
fi
exit 0
SH
cat > $P/run.sh <<'SH'
export PATH=/data/home/.local/bin:/data/home/.bun/bin:$PATH
NODE=node; [ -x /data/home/node24/bin/node ] && NODE=/data/home/node24/bin/node
xargs -P 6 -L 1 bash build.sh < list
best() { # best <out> <command...>: milliseconds, or the exit status as "rc<n>"
  local o=$1 b="" r; shift
  for r in $(seq $RUNS); do
    local s=$(date +%s%N); timeout $LIMIT "$@" > $o 2>$o.err; local rc=$?; local e=$(date +%s%N)
    [ $rc = 0 ] || { echo rc$rc; return; }
    local t=$(( (e - s) / 1000000 )); if [ -z "$b" ] || [ $t -lt $b ]; then b=$t; fi
  done
  echo $b
}
echo "bun $(bun --version)  node $($NODE --version)"
printf "%-28s %8s %8s %8s %8s %8s %10s\n" program tsn node bun tsn/node tsn/bun .text
rat() { awk -v a=$1 -v b=$2 'BEGIN { if (a ~ /^[0-9]+$/ && b ~ /^[0-9]+$/ && b > 0) printf "%.2f", a / b; else print "-" }'; }
: > rows
while read id dir conf entry; do
  O=$PWD/w/$id/o; cd w/$id/$dir
  tn=$(best $O/node.out $NODE $O/bundle.mjs); tb=$(best $O/bun.out bun run $O/bundle.mjs); t2=-; x=-
  if [ -f $O/fail.v2 ]; then t2=fail:$(head -1 $O/fail.v2)
  else
    x=$(size -A $O/v2 | awk '$1 == ".text" { print $2 }')
    t2=$(best $O/v2.out $O/v2)
    case $t2 in rc*) { echo "run $t2"; tail -5 $O/v2.out.err; } > $O/fail.v2;; *) cmp -s $O/v2.out $O/node.out || { { echo "output differs"; diff $O/v2.out $O/node.out | head -8; } > $O/fail.v2; t2=DIFF; };; esac
  fi
  case $tb in rc*) ;; *) cmp -s $O/bun.out $O/node.out || tb=DIFF;; esac
  case $tn in rc*) { echo "node: run $tn"; grep -v '^$' $O/node.out.err | grep -v '^ *at ' | head -5; } >> $O/fail.node;; esac
  cd $OLDPWD
  b=$(rat $t2 $tn); c=$(rat $t2 $tb); printf "%-28s %8s %8s %8s %8s %8s %10s\n" ${id#lib-} $t2 $tn $tb $b $c $x
  echo "$t2 $tn $tb" >> rows
done < list
# Derive counts and geometric means from integer milliseconds. A loss such as
# 297 ms vs 296 ms can round to 1.00 in the display column.
awk '
  function ms(x) { return x ~ /^[0-9]+$/ }
  {
    if (ms($1) && ms($2) && $2 > 0) {
      if ($1 == 0) zero_n = 1; else b += log($1 / $2)
      m++; if ($1 > $2) s++
    }
    if (ms($1) && ms($3) && $3 > 0) {
      if ($1 == 0) zero_b = 1; else c += log($1 / $3)
      k++; if ($1 > $3) u++
    }
    if (ms($2) && ms($3)) {
      if ($3 < $2) bf++; else if ($3 > $2) bs++
    }
  }
  END {
    if (m || k) printf "geomean tsn/node %.2f (%d; %d slower than Node), tsn/bun %.2f (%d; %d slower than Bun)\nbun vs node: bun faster on %d, slower on %d\n",
      m && !zero_n ? exp(b / m) : 0, m, s, k && !zero_b ? exp(c / k) : 0, k, u, bf, bs
  }' rows
cat w/*/o/prof 2>/dev/null | sort | sed 's/^/profile: /'
while read id rest; do for f in w/$id/o/fail.v2 w/$id/o/fail.node; do [ -f $f ] && { echo "== ${id#lib-}"; head -6 $f | cut -c1-240; }; done; done < list
if [ -n "$PERF" ]; then while read id dir rest; do O=$PWD/w/$id/o; [ -x $O/v2 ] || continue; echo "== perf ${id#lib-}"
  (cd w/$id/$dir; perf record -o $O/perf.data $O/v2 > /dev/null 2>&1; perf report -i $O/perf.data --stdio -g none 2>/dev/null | grep -E '^ +[0-9]' | head -25 | cut -c1-130); done < list; fi
exit 0
SH
if [ "${LOCAL:-}" = 1 ] || [ ! -f "$TSN/tools/ibx.py" ]; then (cd "$P" && RUNS=${RUNS:-3} LIMIT=${LIMIT:-60} PERF=${PERF:-} RTPGO=${RTPGO:-1} flock /tmp/tsn-bench.lock bash run.sh); exit $?; fi
D=lb-$$; IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:-$($IBX default-machine bench)}; A=/data/home/.tsn-active/$D
# not tools/remote-run.sh: it leaves node_modules out, and the programs need theirs
tar czf $W/$D.tgz -C $P .
$IBX put $M $W/$D.tgz /data/home/$D.tgz
set +e
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -f $A' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && RUNS=${RUNS:-3} LIMIT=${LIMIT:-60} PERF=${PERF:-} RTPGO=${RTPGO:-1} flock /tmp/tsn-bench.lock bash run.sh 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-5400}
rc=$?
[ $rc = 0 ] || $IBX exec $M "rm -rf $A /data/home/$D /data/home/$D.tgz" 60
$IBX idle-suspend $M
exit $rc
