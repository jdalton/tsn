#!/bin/bash
# v2-gap.sh — where the time goes, v2 and Node side by side: times, perf stacks of both, Node's --trace-gc (docs/REPORT-v2gap.md).
#   TSN_BENCH_MACHINE=<m> tools/v2-gap.sh [libs...]    library workloads of bench/compare (group lib); all 29 without names
#   OUT=gap-out: local directory, one subdirectory per library: times (v2 and Node wall ms, each run), v2.folded / node.folded
#   (tools/v2-gap-fold.py), gc.txt (Node --trace-gc), v2.fnsym (the TSN2_FNSYM lines: C name -> JS name, file), with KEEPC=1
#   also v2.c.gz and bundle.mjs.gz (what tools/v2-gap-sites.py and the table-3 comparisons read)
#   RUNS=6: runs of each program, v2 and Node alternating (noise: best of the odd runs against best of the even runs)
#   FREQ=4000: perf sampling rate (cpu-clock, Hz). The profiled v2 program is the timed one rebuilt with -g -fno-omit-frame-pointer.
#   Then: tools/v2-gap-class.py <OUT> (the category tables).
#   BUN=1: Bun too: `bun` rows in times (interleaved), bun.cpuprofile.gz / bun.md (bun --cpu-prof, 100 us), and OUT/startup: a one-line
#   program's wall time (v2, Bun, Node; best and median of 21) — the fixed cost. NODEPROF=0: no Node perf / --trace-gc. Runs under the bench lock.
#   TSN_V2_OPT=...: the v2 build's optimizations (src/predict.rs Opts), e.g. `stack`
# perf: the machine has none installed; the Debian trixie linux-perf .deb and its libraries are unpacked (not installed) into
# /data/home/v2gap-perf on first use; perf record runs under sudo (perf_event_paranoid=2 forbids call chains otherwise), the
# programs themselves run as the normal user.
#   tools/v2-gap.sh --pi: pi's workloads instead (tools/pi/v2-gap-pi.sh through tools/remote-pi.sh, on TSN_BENCH_MACHINE): pi-version,
#   pi-print, pi-tui; `times` there are main-thread CPU times, not wall times. NODE=1: Node too (slow: a profiled `cli.ts --version` through the source resolver took ~6 min); REPS_VERSION / REPS_PRINT /
#   REPS_TUI; BUILD_EXTRA (environment of tsn build, e.g. 'TSN_V2_OPT=-capval'); SKIP_BUILD=1 reuses the last build on that machine.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd); IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:?set TSN_BENCH_MACHINE}
OUT=$(mkdir -p ${OUT:-gap-out} && cd ${OUT:-gap-out} && pwd)
if [ "${1:-}" = --pi ]; then
  W=$(mktemp -d); trap 'rm -rf $W' EXIT
  TSN_PI_MACHINE=$M bash "$TSN/tools/remote-pi.sh" -c "NODE='${NODE:-0}' FREQ='${FREQ:-4000}' REPS_VERSION='${REPS_VERSION:-20}' REPS_PRINT='${REPS_PRINT:-10}' REPS_TUI='${REPS_TUI:-3}' SKIP_BUILD='${SKIP_BUILD:-}' BUILD_EXTRA='${BUILD_EXTRA:-}' bash \$TSN_HOME/tools/pi/v2-gap-pi.sh" | tee $W/log
  grep -q '^__GAPPI__' $W/log || exit 1
  $IBX get $M "$(sed -n 's/^__GAPPI__ //p' $W/log)" $W/res.tgz && tar xzf $W/res.tgz -C $W && cp -r $W/res/. $OUT/
  echo "results in $OUT: $(ls $OUT | tr '\n' ' ')"; exit 0
fi
W=$(mktemp -d); trap 'rm -rf $W' EXIT
if [ $# -eq 0 ]; then set -- $(python3 -c 'import json, sys; print(*[l["name"] for l in json.load(open(sys.argv[1]))])' "$TSN/bench/compare/libs/libs.json"); fi
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib --libs "$(IFS=,; echo "$*")" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; }
P=$W/pkg; rm -rf $P/tsnative
cp "$TSN/tools/v2-libs.sh" "$TSN/tools/v2-gap-fold.py" $P/tsn/tools/
python3 - $P <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    for w in json.load(open(p + "/manifest.json"))["workloads"]:
        f.write("%s %s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"], w["bundle_src"]))
PY
cat > $P/getperf.sh <<'SH'
# unpack linux-perf (Debian trixie) and the libraries it needs into $1 (no installation)
set -e; mkdir -p $1; cd $1; [ -x x/usr/bin/perf ] && exit 0
curl -s -m 120 https://deb.debian.org/debian/dists/trixie/main/binary-amd64/Packages.xz | xz -dc > P
fn() { awk -v p="$1" '$1=="Package:"{cur=$2} $1=="Filename:" && cur==p {print $2; exit}' P; }
for p in linux-perf libbabeltrace1 libdebuginfod1t64 libdw1t64 libelf1t64 libnuma1 libopencsd1 libperl5.40 libpython3.13 libslang2 \
         libtraceevent1 libunwind8 libtracefs1 libjson-c5 libglib2.0-0t64 libpcre2-8-0; do
  f=$(fn $p); curl -s -m 120 -O https://deb.debian.org/debian/$f; dpkg -x $(basename $f) x; rm -f $(basename $f); done
rm -f P; find $PWD/x -name '*.so*' -printf '%h\n' | sort -u | tr '\n' ':' > ldpath
SH
cat > $P/build.sh <<'SH'
# build.sh <id> <dir> <tsconfig> <entry>
R=$PWD; T=$R/tsn; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
bun build $4 --target=node --format=esm --outfile $O/bundle.mjs > $O/bun.log 2>&1 || cp $O/bun.log $O/fail.node
if ! TSN_V2=1 TSN_OUT=$O/v2.c timeout 600 $T/target/release/tsn build $3 > $O/v2.log 2>&1; then { echo build; grep -v '^$' $O/v2.log; } > $O/fail.v2; exit 0; fi
L=$(bash $T/tools/v2-libs.sh $O/v2.c)
timeout 900 gcc -O2 -w -I $T/rt -o $O/v2 $O/v2.c $L -lm > $O/v2cc.log 2>&1 || { { echo cc; cat $O/v2cc.log; } > $O/fail.v2; exit 0; }
timeout 900 gcc -O2 -w -g -fno-omit-frame-pointer -I $T/rt -o $O/v2p $O/v2.c $L -lm > $O/v2pcc.log 2>&1 || { echo ccp > $O/fail.v2; }
exit 0
SH
cat > $P/run.sh <<'SH'
export PATH=/data/home/.local/bin:/data/home/.bun/bin:$PATH
NJ=node; [ -x /data/home/node24/bin/node ] && NJ=/data/home/node24/bin/node
R0=$PWD; PD=/data/home/v2gap-perf; bash getperf.sh $PD > /dev/null 2>&1 || echo "perf: unpacking failed"
PF="env LD_LIBRARY_PATH=$(cat $PD/ldpath) $PD/x/usr/bin/perf"; U=$(id -un)
xargs -P 6 -L 1 bash build.sh < list
if [ -n "$BUN" ]; then   # fixed cost: a program that prints one line (v2, Bun, Node), best and median of 21 runs, in res/startup
  mkdir -p w/empty/p res; printf 'console.log("x");\n' > w/empty/p/cmp-bench.ts
  printf '{"compilerOptions":{"strict":true,"target":"esnext","module":"nodenext","noEmit":true,"allowImportingTsExtensions":true},"files":["cmp-bench.ts"]}\n' > w/empty/p/tsconfig.json
  (cd w/empty/p && TSN_V2=1 TSN_OUT=v2.c $R0/tsn/target/release/tsn build tsconfig.json > /dev/null 2>&1 && gcc -O2 -w -I $R0/tsn/rt -o v2 v2.c $(bash $R0/tsn/tools/v2-libs.sh v2.c) -lm && cp cmp-bench.ts e.mjs)
  for k in v2 bun node; do case $k in v2) c=w/empty/p/v2;; bun) c="bun run w/empty/p/e.mjs";; node) c="$NJ w/empty/p/e.mjs";; esac
    for r in $(seq 21); do s=$(date +%s%N); $c > /dev/null 2>&1; e=$(date +%s%N); echo $(( (e - s) / 1000 )); done | sort -n | awk -v k=$k '{a[NR]=$1} END {printf "%s best_us %d median_us %d\n", k, a[1], a[11]}' >> res/startup; done
fi
while read id dir conf entry; do
  O=$PWD/w/$id/o; L=${id#lib-}; mkdir -p res/$L; cd w/$id/$dir
  [ -f $O/fail.v2 ] && cp $O/fail.v2 $R0/res/$L/
  for r in $(seq $RUNS); do
    if [ -x $O/v2 ] && [ ! -f $O/fail.v2 ]; then s=$(date +%s%N); timeout 300 $O/v2 > $O/v2.out 2>/dev/null; rc=$?; e=$(date +%s%N); echo "v2 $r $rc $(( (e - s) / 1000 ))" >> $R0/res/$L/times; fi
    if [ -f $O/bundle.mjs ]; then s=$(date +%s%N); timeout 300 $NJ $O/bundle.mjs > $O/node.out 2>/dev/null; rc=$?; e=$(date +%s%N); echo "node $r $rc $(( (e - s) / 1000 ))" >> $R0/res/$L/times; fi
    if [ -n "$BUN" ] && [ -f $O/bundle.mjs ]; then s=$(date +%s%N); timeout 300 bun run $O/bundle.mjs > $O/bun.out 2>/dev/null; rc=$?; e=$(date +%s%N); echo "bun $r $rc $(( (e - s) / 1000 ))" >> $R0/res/$L/times; fi
  done
  if [ -n "$BUN" ] && [ -f $O/bundle.mjs ]; then   # Bun's side: its sampling profiler (self time by function, JSC names), 100 us interval
    rm -rf $O/bp; timeout 300 bun --cpu-prof --cpu-prof-interval=100 --cpu-prof-dir=$O/bp --cpu-prof-name=bun.cpuprofile run $O/bundle.mjs > /dev/null 2>&1
    [ -f $O/bp/bun.cpuprofile ] && gzip -c $O/bp/bun.cpuprofile > $R0/res/$L/bun.cpuprofile.gz
    timeout 300 bun --cpu-prof-md --cpu-prof-interval=100 --cpu-prof-dir=$O/bp --cpu-prof-name=bun.md run $O/bundle.mjs > /dev/null 2>&1; [ -f $O/bp/bun.md ] && cp $O/bp/bun.md $R0/res/$L/bun.md
  fi
  [ -f $O/v2.out ] && [ -f $O/node.out ] && { cmp -s $O/v2.out $O/node.out && echo same > $R0/res/$L/outcmp || echo DIFF > $R0/res/$L/outcmp; }
  if [ -x $O/v2p ]; then
    sudo -n $PF record -q -e cpu-clock -F $FREQ -g -o $O/v2.data -- sudo -n -u $U $O/v2p > /dev/null 2>$O/perf2.err
    sudo -n chown $U $O/v2.data; $PF script -i $O/v2.data -F comm,pid,tid,ip,sym,symoff,dso > $O/v2.script 2>/dev/null
    python3 $R0/tsn/tools/v2-gap-fold.py $O/v2.script $O/v2p $R0/res/$L/v2.folded
    grep '^TSN2_FNSYM(' $O/v2.c > $R0/res/$L/v2.fnsym
    [ -n "$KEEPC" ] && { gzip -c $O/v2.c > $R0/res/$L/v2.c.gz; [ -f $O/bundle.mjs ] && gzip -c $O/bundle.mjs > $R0/res/$L/bundle.mjs.gz; }
    rm -f $O/v2.data $O/v2.script
  fi
  if [ -f $O/bundle.mjs ] && [ "$NODEPROF" != 0 ]; then
    sudo -n $PF record -q -e cpu-clock -F $FREQ -g -o $O/node.data -- sudo -n -u $U $NJ --perf-basic-prof $O/bundle.mjs > /dev/null 2>$O/perfn.err
    sudo -n chown $U $O/node.data; $PF script -i $O/node.data -F comm,pid,tid,ip,sym,symoff,dso > $O/node.script 2>/dev/null
    python3 $R0/tsn/tools/v2-gap-fold.py $O/node.script - $R0/res/$L/node.folded
    rm -f $O/node.data $O/node.script /tmp/perf-*.map
    $NJ --trace-gc $O/bundle.mjs 2>&1 | grep -E 'ms: (Scavenge|Mark-Compact|Minor)' > $R0/res/$L/gc.txt
  fi
  cd $R0
done < list
SH
D=v2gap-$$; K=/data/home/.tsn-active/$D
tar czf $W/$D.tgz -C $P .
$IBX put $M $W/$D.tgz /data/home/$D.tgz
set +e
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $K; trap 'rm -f $K' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && RUNS=${RUNS:-6} FREQ=${FREQ:-4000} KEEPC='${KEEPC:-}' BUN='${BUN:-}' NODEPROF='${NODEPROF:-1}' TSN_V2_OPT='${TSN_V2_OPT:-}' flock /tmp/tsn-bench.lock bash run.sh 2>&1 && tar czf /data/home/$D.res.tgz res; cd / && rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-7200}
rc=$?
if $IBX get $M /data/home/$D.res.tgz $W/res.tgz; then tar xzf $W/res.tgz -C $W && cp -r $W/res/. $OUT/; fi
$IBX exec $M "rm -rf $K /data/home/$D /data/home/$D.tgz /data/home/$D.res.tgz" 60
echo "results in $OUT: $(ls $OUT | tr '\n' ' ')"
exit $rc
