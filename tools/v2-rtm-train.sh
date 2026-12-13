#!/bin/bash
# v2-rtm-train.sh — the training profile of the runtime unit (rt/tsn2_rt.c) from our own corpus, for the prebuilt PGO
# runtime (docs/ago-v2.md "Runtime PGO"; measured with tools/v2-libab.sh RTM=ext RTMPROF=<out>).
#
#   TSN_BENCH_MACHINE=<pool machine> tools/v2-rtm-train.sh <out dir>
#
# tests/v2 as tools/v2-try.sh runs it (one unit per program, -DTSN2_MULTI, linked with the runtime's unit), but without
# -DTSN2_VERIFY and GC stress, and with V2_RTPGO_GEN (tools/v2-rt-obj.sh): the runtime unit of each configuration is built
# instrumented once, every test program run adds to its profile. Result: <out dir>/<configuration key>/{rt.gcda,defs,funcs.txt} (funcs.txt: `<function> <% of its lines executed>`, gcov).
set -u
TSN=$(cd "$(dirname "$0")/.." && pwd)
OUT=${1:?usage: v2-rtm-train.sh <out dir>}; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
M=${TSN_BENCH_MACHINE:?TSN_BENCH_MACHINE: the machine}
W=$(mktemp -d)
trap 'rm -rf $W' EXIT
V2_TRY_PREPARE=$W bash "$TSN/tools/v2-try.sh" > "$OUT/prepare.log" 2>&1 || { echo "prepare failed:"; tail -5 "$OUT/prepare.log"; exit 1; }
G=/data/home/rtmtrain-$$
TSN_RR_NOLOCK=1 TSN_RR_TIMEOUT=${TSN_RR_TIMEOUT:-3600} TSN_BENCH_MACHINE=$M bash "$TSN/tools/remote-run.sh" $W \
  "rm -rf $G; export V2_RTPGO_GEN=$G; MULTI=1 STRESS=0 OPT='' VFLAG='' bash par.sh > par.out 2>&1; tail -1 par.out; for k in $G/*/; do (cd \$k && gcov -f -n rt.gcda 2>/dev/null | awk '/^Function/ { f = \$2; gsub(/\x27/, \"\", f) } /^Lines executed/ { split(\$2, a, \":\"); print f, a[2] + 0 }' > funcs.txt); done; tar czf $G.tgz -C $G .; rm -rf $G" || exit 1
python3 "$TSN/tools/ibx.py" get $M $G.tgz "$OUT/train.tgz" || exit 1
python3 "$TSN/tools/ibx.py" exec $M "rm -f $G.tgz" 60 > /dev/null
tar xzf "$OUT/train.tgz" -C "$OUT" && rm -f "$OUT/train.tgz"
for d in "$OUT"/*/; do [ -f "$d/rt.gcda" ] && echo "configuration $(basename $d): $(cat $d/defs 2>/dev/null) — $(wc -c < $d/rt.gcda) bytes of profile"; done
