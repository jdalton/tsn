#!/bin/bash
# v2-cexp.sh — try hand edits of a program's generated C / of the runtime headers: each edit is a patch, all are timed in turns.
#   first:  PROF=1 KEEPC=<keep> TSN_BENCH_MACHINE=<m> tools/v2-libab.sh <lib>   (leaves /data/home/<keep>/<lib> on the machine)
#   TSN_BENCH_MACHINE=<m> tools/v2-cexp.sh <keep> <lib> --get <dir>             B.c and rt/ into local <dir> (make edits in a copy of it)
#   TSN_BENCH_MACHINE=<m> tools/v2-cexp.sh <keep> <lib> a.patch b.patch ...     time base and base + each patch (unified diff, patch -p1
#       in the directory holding B.c and rt/: `diff -ru <dir> <copy> > a.patch` from their parent directory)
#   RUNS=7: best of RUNS, interleaved. CF=: more gcc flags of every build. Each row: ms, ratio to base, "DIFF" when the output changes
#   (a patch whose output differs proves nothing). "base2" is base again: its distance from 1.000 is the noise.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd); IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:?}
K=$1; L=$2; shift 2; R=/data/home/$K/$L
W=$(mktemp -d); trap 'rm -rf $W' EXIT
if [ "${1:-}" = --get ]; then
  $IBX exec $M "cd $R && tar czf /data/home/cexp-$$.tgz B.c rt" 120
  $IBX get $M /data/home/cexp-$$.tgz $W/g.tgz; $IBX exec $M "rm -f /data/home/cexp-$$.tgz" 60
  mkdir -p $2; tar xzf $W/g.tgz -C $2; exit 0
fi
mkdir $W/p; for f in "$@"; do cp "$f" $W/p/; done
cat > $W/p/go.sh <<'SH'
R=$1; RUNS=$2; CF=$3; X=$PWD; cd $R
one() { local n=$1 p=$2 d=$X/w/$1; mkdir -p $d; cp -r B.c rt $d/
  [ -z "$p" ] || (cd $d && patch -s -p1 < $p > patch.log 2>&1) || { echo "$n: patch failed: $(head -3 $d/patch.log)"; return; }
  gcc -O2 -w $CF -I $d/rt -o $d/e $d/B.c $(cat libs) -lm > $d/cc.log 2>&1 || echo "$n: cc failed: $(head -5 $d/cc.log)"; }
NS="base base2"; one base ""; mkdir -p $X/w/base2; cp $X/w/base/e $X/w/base2/e; 
for p in $X/*.patch; do [ -f "$p" ] || continue; n=$(basename $p .patch); NS="$NS $n"; while [ $(jobs -r | wc -l) -ge 5 ]; do wait -n; done; one $n $p & done; wait
cd $R/$(cat $R/dir)
for r in $(seq $RUNS); do for n in $NS; do e=$X/w/$n/e; [ -x $e ] || continue
  s=$(date +%s%N); timeout 120 $e > $X/w/$n/out 2>/dev/null; rc=$?; t=$(( ($(date +%s%N) - s) / 1000 )); [ $rc = 0 ] && echo $t >> $X/w/$n/t || echo rc$rc >> $X/w/$n/bad; done; done
B=$(sort -n $X/w/base/t | head -1)
for n in $NS; do [ -f $X/w/$n/t ] || { echo "$n: no time $(head -1 $X/w/$n/bad 2>/dev/null)"; continue; }
  note=; cmp -s $X/w/$n/out $R/ref.out || note=DIFF; [ -f $X/w/$n/bad ] && note="$note $(head -1 $X/w/$n/bad)"
  awk -v n=$n -v t=$(sort -n $X/w/$n/t | head -1) -v b=$B -v x="$note" 'BEGIN { printf "%-32s %10.2f ms  %.3f %s\n", n, t / 1000, t / b, x }'; done
SH
D=cexp-$$; tar czf $W/$D.tgz -C $W/p .
$IBX put $M $W/$D.tgz /data/home/$D.tgz
A=/data/home/.tsn-active/$D
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -rf $A /data/home/$D /data/home/$D.tgz' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && bash go.sh $R ${RUNS:-7} '${CF:-}' 2>&1" 1800
