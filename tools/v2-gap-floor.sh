#!/bin/bash
# v2-gap-floor.sh — time the hand-written "ideal static" C programs of bench/floor (docs/REPORT-v2gap.md, table 4) and their
# ablations on the bench machine.
#   TSN_BENCH_MACHINE=<m> tools/v2-gap-floor.sh [lru html ...]       (default: every bench/floor/*.c)
#   RUNS=9: runs of each variant, all variants interleaved; best and noise (best of odd runs vs best of even runs) per variant
#   VARIANTS="base BOX HC CALLS ALLOC STR ALL": base is the ideal program, the others `-D<name>` (see each file's header)
# Each output is compared with bench/floor/<name>.expected (Node's output of the library benchmark): `DIFF` when it differs.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd); IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:?}
W=$(mktemp -d); trap 'rm -rf $W' EXIT
[ $# -gt 0 ] || set -- $(cd $TSN/bench/floor && ls *.c | sed 's/\.c$//')
mkdir -p $W/p; for n in "$@"; do cp $TSN/bench/floor/$n.c $TSN/bench/floor/$n.expected $W/p/; done
cat > $W/p/go.sh <<'SH'
RUNS=$1; VARIANTS=$2; shift 2
for n in "$@"; do for v in $VARIANTS; do f=; [ $v = base ] || f=-D$v; gcc -O2 -w $f -o $n.$v $n.c -lm || echo "$n $v: cc failed"; done; done
for r in $(seq $RUNS); do for n in "$@"; do for v in $VARIANTS; do [ -x $n.$v ] || continue
  s=$(date +%s%N); ./$n.$v > $n.$v.out 2>/dev/null; e=$(date +%s%N); echo $(( (e - s) / 1000 )) >> $n.$v.t; done; done; done
for n in "$@"; do for v in $VARIANTS; do [ -f $n.$v.t ] || continue
  note=; cmp -s $n.$v.out $n.expected || note=DIFF
  awk -v n=$n -v v=$v -v x="$note" '{ t[NR] = $1 } END { b = 1e18; o = 1e18; e = 1e18; for (i = 1; i <= NR; i++) { if (t[i] < b) b = t[i]; if (i % 2 && t[i] < o) o = t[i]; if (!(i % 2) && t[i] < e) e = t[i] }
    d = o > e ? o - e : e - o; printf "%-6s %-6s %9.1f ms  noise %4.1f%%  %s\n", n, v, b / 1000, 100 * d / b, x }' $n.$v.t; done; done
SH
D=floor-$$; tar czf $W/$D.tgz -C $W/p .
$IBX put $M $W/$D.tgz /data/home/$D.tgz
$IBX run $M /data/home/$D.run "mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && bash go.sh ${RUNS:-9} '${VARIANTS:-base BOX HC CALLS ALLOC STR ALL}' $* 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.tgz" 1800
