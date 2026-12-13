#!/bin/bash
# v2-rtprof.sh — (re)train the shipped runtime profile rt/prof/rt.gcda (rt/prof/README.md), or check it against the runtime.
#
#   TSN_BENCH_MACHINE=<pool machine, not the timing one> tools/v2-rtprof.sh [--out FILE.gcda] [--keep DIR] [--pick FILE]
#       every training program outside the library table (tools/v2-libab.sh TRAINX=1: bench/train, the libtry benches) is built
#       against the instrumented runtime unit of its configuration and run once; the per-program profiles are fetched and
#       merged across configurations (tools/v2-gcda.py) into FILE (default rt/prof/rt.gcda; members.txt next to it lists
#       the programs). ~15 min. --keep DIR: the per-program profiles stay in DIR/per/<program>/<key>.gcda (subsets, other
#       weightings: tools/v2-gcda.py merge); --pick FILE: only the programs named in it (`x-t-<name>` / `x-<name>`, one a line).
#   TSN_BENCH_MACHINE=<m> tools/v2-rtprof.sh --check [FILE.gcda]
#       compiles the runtime unit (configuration CTR) with the profile and prints how many functions used it, how many lost it
#       (control flow changed since the training) and how many have none. Retrain when hot functions are in the lost list.
# Needs target/release/tsn of the current sources (tools/remote-build.sh --all) and gcc 14.2 on the machine (the profile's reader).
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
M=${TSN_BENCH_MACHINE:?TSN_BENCH_MACHINE: a pool machine}; IBX="python3 $TSN/tools/ibx.py"
W=$(mktemp -d); trap 'rm -rf $W' EXIT
if [ "${1:-}" = --check ]; then
  P=${2:-$TSN/rt/prof/rt.gcda}; N=rtprof-chk-$$
  mkdir -p $W/$N && cp -r "$TSN/rt" $W/$N/rt && cp "$P" $W/$N/rt.gcda
  cat > $W/$N/r.sh <<'SH'
cd $(dirname $0) && ln -s rt v2
gcc -O2 -DTSN2_CTR=1 -DTSN2_MULTI -DTSN2_RT_IMPL -I v2 -ffunction-sections -fdata-sections -fprofile-use -fprofile-correction -Wno-error=coverage-mismatch -Wmissing-profile -fprofile-partial-training -c v2/tsn2_rt.c -o rt.o 2> err.txt || { echo "the runtime unit does not compile:"; grep -m5 'error' err.txt; exit 1; }
f() { grep "$1" err.txt | grep -o "function ‘[^’]*’" | sed 's/function ‘//; s/’//' | sort -u; }
echo "profile match: used with moved lines $(f 'source locations' | wc -l), lost (control flow changed) $(f 'control flow of function\|number of counters' | wc -l), no profile $(f 'not found in profile data' | wc -l)"
echo "lost: $(f 'control flow of function\|number of counters' | tr '\n' ' ')"
SH
  tar czf $W/$N.tgz -C $W $N; $IBX put $M $W/$N.tgz /data/home/$N.tgz
  $IBX exec $M "cd /data/home && tar xzf $N.tgz && bash $N/r.sh; rc=\$?; rm -rf /data/home/$N /data/home/$N.tgz; exit \$rc" 600
  exit $?
fi
OUT=$TSN/rt/prof/rt.gcda; KEEP=; PICK=; DROP=
while [ $# -gt 0 ]; do case $1 in --out) OUT=$2; shift 2;; --keep) KEEP=$2; shift 2;; --pick) PICK=$2; shift 2;; --drop-overlap) DROP=1; shift;; *) echo "usage: v2-rtprof.sh [--out FILE.gcda] [--keep DIR] [--pick FILE] [--drop-overlap] | --check [FILE.gcda]"; exit 2;; esac; done
N=rtprof-$$
TSN_BENCH_MACHINE=$M RTM=same TRAINX=1 GATEONLY=1 RTMONLY=1 RTMPER=1 RTMKEEP=$N NODE=0 TRAINPICK=$PICK bash "$TSN/tools/v2-libab.sh" > $W/train.log 2>&1 || { echo "training failed:"; tail -5 $W/train.log; exit 1; }
# a workload whose program holds a file of a table library (tools/v2-libab.sh `overlap` lines): no training on that set;
# --drop-overlap: those workloads are left out (and named), the others train
if grep -q '^overlap ' $W/train.log; then
  if [ -z "$DROP" ]; then echo "refused: training workloads load libraries of the table (bench/compare/libs/libs.json):"; grep '^overlap ' $W/train.log; $IBX exec $M "rm -rf /data/home/$N" 300 > /dev/null; exit 1; fi
  echo "left out (they load libraries of the table):"; grep '^overlap ' $W/train.log
  $IBX exec $M "cd /data/home/$N/per && rm -rf $(grep '^overlap ' $W/train.log | awk '{ printf "%s ", $2 }')" 300 > /dev/null
fi
grep -A3 '^== ' $W/train.log | head -20 || true   # (programs that failed to build or run)
$IBX exec $M "cd /data/home && tar czf $N.tgz $N && rm -rf $N" 300 > /dev/null
$IBX get $M /data/home/$N.tgz $W/p.tgz; $IBX exec $M "rm -f /data/home/$N.tgz" 60 > /dev/null
tar xzf $W/p.tgz -C $W
[ -n "$(ls $W/$N/per 2>/dev/null)" ] || { echo "no profiles came back"; tail -5 $W/train.log; exit 1; }
python3 "$TSN/tools/v2-gcda.py" merge -o "$OUT" $W/$N/per/*/*.gcda
ls $W/$N/per | sed 's/^x-t-//; s/^x-//' | LC_ALL=C sort > "$(dirname "$OUT")/members.txt"
[ -n "$KEEP" ] && { mkdir -p "$KEEP"; rm -rf "$KEEP/per"; cp -r $W/$N/per "$KEEP/per"; }
echo "$(wc -l < "$(dirname "$OUT")/members.txt") training programs -> $OUT"
