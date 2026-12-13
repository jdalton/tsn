#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): is pi's v2 build reproducible across thread counts, and how much do the
# predictions depend on the solver's worklist order (docs/design-v2-ir.md §3.4 rule 5; docs/REPORT-v2pi.md §14)?
#   tools/remote-pi.sh tools/pi/v2-predict-order.sh
# Builds packages/coding-agent/src/cli.ts with split emission (no emission cache) four times and compares the C files:
#   base   default order, all threads
#   t1     default order, RAYON_NUM_THREADS=1      → must be identical to base (the build's contract)
#   rev    TSN_V2_PREDICT_ORDER=rev                → diagnostic: what a different worklist order changes
#   fifo   TSN_V2_PREDICT_ORDER=fifo               → diagnostic
# Exit 1 when t1 differs from base.
set -u
O=/data/home/census/v2order; rm -rf $O; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
BUILD_ENV="TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_OPT=${V2_OPT:-}"
build() { # name, extra env...
  local n=$1; shift
  mkdir -p $O/$n
  /usr/bin/time -f "%e s, %M KB" -o $O/$n.time env $BUILD_ENV "$@" TSN_PROF=1 TSN_V2_SPLIT=$O/$n TSN_OUT=$O/$n/main.c $TSN build tsconfig.tsn-cli.json > $O/$n.log 2>&1
  echo "$n: exit $?, $(tail -1 $O/$n.time); $(grep -a 'v2: predictions' $O/$n.log | head -1 | sed 's/^ *//')"
}
cmpdir() { # a b → "N files differ, M changed lines"
  local f=$(diff -rq $O/$1 $O/$2 | wc -l)
  local l=$(diff -r $O/$1 $O/$2 | grep -c '^[<>]')
  echo "$1 vs $2: $f files differ, $l changed lines (of $(ls $O/$1/*.c | wc -l) files)"
}
build base
build t1 RAYON_NUM_THREADS=1
build rev TSN_V2_PREDICT_ORDER=rev
build fifo TSN_V2_PREDICT_ORDER=fifo
cmpdir base t1; r=$?
cmpdir base rev
cmpdir base fifo
cmpdir rev fifo
for n in rev fifo; do
  echo "== $n: first differing files"
  diff -rq $O/base $O/$n | head -5
done
[ "$(diff -rq $O/base $O/t1 | wc -l)" = 0 ] || { echo "FAIL: the build depends on the thread count"; exit 1; }
echo "OK: identical across thread counts"
