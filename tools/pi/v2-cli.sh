#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): pi's entry packages/coding-agent/src/cli.ts end to end with v2 — build
# (TSN_V2=1), C compile, run `--help` / `--version` and compare with Node byte for byte; prints each stage's time and
# peak memory. One command, meant to run every hour (docs/REPORT-v2pi.md has the history):
#   tools/remote-pi.sh tools/pi/v2-cli.sh
# When the build is refused (some construct v2 does not support yet), the script still measures the stages after HIR:
#   1. collect mode (TSN_V2_COLLECT=1): the refused sites, tallied by reason (the table in docs/REPORT-v2pi.md)
#   2. through mode (TSN_V2_COLLECT=through, docs/design-v2-ir.md §9.1): MIR, predictions, LIR, C and link on what was
#      lowered, with TSN_PROF stage times; its partial C is compiled with `gcc -c` for the C compile time (never linked or run)
# Environment: OPT (C optimization, default -O1), CC_TIMEOUT (seconds, default 3000), V2_OPT (TSN_V2_OPT for the build),
# SKIP_PARTIAL_CC=1 (no gcc on the partial C), SPLIT=0 (no split-emission stage), JOBS (make -j, default 16).
# The real path compiles split emission (TSN_V2_SPLIT, src/emit_c_split.rs) in $S incrementally; TIMINGS=1 adds the
# warm-rebuild, one-unit, -O2 and startup measurements (timings_stage); PATHS=1 compares more of pi's command lines (no network).
# Output dir: /data/home/census/v2cli-out (build.log, out.c, prog, *.node, *.tsn).
set -u
O=/data/home/census/v2cli-out; rm -rf $O; mkdir -p $O
S=/data/home/census/v2cli-split; JOBS=${JOBS:-16}
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
OPT=${OPT:--O1}
T() { /usr/bin/time -f "%e s, %M KB" -o $O/time.txt "$@"; }
tm() { tail -1 $O/time.txt | awk '{ printf "%s s, %.0f MB", $1, $3 / 1024 }'; }
BUILD_ENV="TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_OPT=${V2_OPT:-}"

# linker arguments of the program's link set (as tools/v2-libs.sh: icu, net)
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
# TIMINGS=1, after a real build in $S: the incremental costs and -O2 (the -O1 objects in $S stay for the next run)
#   - tsn rebuild with nothing changed (warm emission cache: files written, wall, peak)
#   - one unit changed (the largest and a median one) → make at $OPT
#   - -O2 from scratch in a copy of the C ($S-O2): wall, largest compiler process, binary size
#   - startup: `--version` best of 5 runs, Node vs the $OPT and the -O2 binary
best5() { local b=; for i in 1 2 3 4 5; do /usr/bin/time -f "%e" -o $O/t1.txt "$@" > /dev/null 2>&1; t=$(tail -1 $O/t1.txt); b=$(echo "$t ${b:-$t}" | awk '{ print ($1 < $2) ? $1 : $2 }'); done; echo "$b s"; }
timings_stage() {
  T env $BUILD_ENV TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_V2_STATS=1 TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $O/split2.log 2>&1
  echo "timings: tsn rebuild (warm cache, nothing changed): $(tm); $(grep -a '^v2 split:' $O/split2.log)"
  grep -a '^\[prof\] .*v2: ' $O/split2.log | sed 's/^/  /'
  big=$(ls -S $S/*.c | grep -v main.c | head -1); med=$(ls -S $S/*.c | grep -v main.c | awk '{ a[NR] = $0 } END { print a[int((NR + 1) / 2)] }')
  for f in $big $med; do
    touch $f
    T make -s -k -C $S -j$JOBS RT=$TSN_HOME/rt CFLAGS="$OPT" LIBS="$(echo $(libs $S/main.c))" > $O/make-one.log 2>&1
    echo "timings: one unit changed ($(basename $f), $(wc -c < $f) bytes): make $OPT $(tm)"
  done
  rm -rf $S-O2; mkdir -p $S-O2; cp $S/*.c $S/*.h $S/Makefile $S-O2/ 2>/dev/null
  T make -s -k -C $S-O2 -j$JOBS RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $(libs $S/main.c))" > $O/make-O2.log 2>&1; r=$?
  echo "timings: make -j$JOBS -O2 from scratch: exit $r, $(tm)$([ -x $S-O2/prog ] && echo ", prog $(wc -c < $S-O2/prog) bytes")"
  [ $r != 0 ] && grep -a ' error: \|undefined reference' $O/make-O2.log | head -5
  echo "timings: --version startup, best of 5: node $(best5 $NODE --version); tsn $OPT $(best5 $S/prog --version)$([ -x $S-O2/prog ] && echo "; tsn -O2 $(best5 $S-O2/prog --version)")"
}
echo "== v2 pi cli $(date -u +%FT%TZ) tsn=$(sha1sum < $TSN | cut -c1-12)"

# 1. build
T env $BUILD_ENV TSN_PROF=1 TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1; rc=$?
echo "tsn build: exit $rc, $(tm)"
grep -a '^\[prof\] .*v2: ' $O/build.log | sed 's/^/  /'
if [ $rc != 0 ]; then
  echo "first blocker: $(grep -a 'error TSN2V2\|v2: ' $O/build.log | head -1 | cut -c1-300)"
  # collect: every refused site, by reason
  T env $BUILD_ENV TSN_V2_COLLECT=1 TSN_OUT=$O/none.c $TSN build tsconfig.tsn-cli.json > $O/collect.log 2>&1
  echo "collect: $(grep -a 'unsupported sites (collect mode)' $O/collect.log | sed 's/^error TSN2V2: //'), $(tm)"
  grep -aE '^[^ ]+:[0-9]+:[0-9]+: v2: ' $O/collect.log | sed -E 's/^[^ ]+: v2: //; s/ — .*//' | sort | uniq -c | sort -rn | head -40
  # through: the later stages on what was lowered
  T env $BUILD_ENV TSN_V2_COLLECT=through TSN_PROF=1 TSN_V2_STATS=1 TSN_V2_PARTIAL_C=$O/partial.c TSN_OUT=$O/none.c $TSN build tsconfig.tsn-cli.json > $O/through.log 2>&1
  echo "through mode (later stages past the refused sites): $(tm)"
  grep -a '^\[prof\] .*v2: \|^v2 through\|^v2: [0-9]* functions\|budget exceeded\|panicked' $O/through.log | sed 's/^/  /'
  if [ -s $O/partial.c ] && [ -z "${SKIP_PARTIAL_CC:-}" ]; then
    T timeout ${CC_TIMEOUT:-3000} gcc $OPT -w -I $TSN_HOME/rt -c $O/partial.c -o $O/partial.o > $O/cc-partial.log 2>&1; r=$?
    echo "gcc $OPT -c partial C ($(wc -c < $O/partial.c) bytes, $(grep -c . $O/partial.c) lines): exit $r, $(tm)"
    [ $r != 0 ] && grep -a ' error: ' $O/cc-partial.log | head -10
  fi
  exit 1
fi
echo "C: $(wc -c < $O/out.c) bytes, $(grep -c . $O/out.c) lines, 1 file"

# 2. C compile + link: split emission (one file per module, make -j$JOBS; SINGLE=1: the one file with gcc instead)
if [ -n "${SINGLE:-}" ]; then
  T timeout ${CC_TIMEOUT:-3000} gcc $OPT -w -I $TSN_HOME/rt $O/out.c -o $O/prog $(libs $O/out.c) -lm > $O/cc.log 2>&1; rc=$?
  echo "gcc $OPT: exit $rc, $(tm)"
  [ $rc != 0 ] && { grep -a ' error: ' $O/cc.log | head -20; exit 1; }
else
  # (incremental: $S keeps the files and objects of the previous run, only changed files are rewritten and recompiled;
  # FRESH=1 starts from nothing)
  [ -n "${FRESH:-}" ] && rm -rf $S $S.cache; mkdir -p $S
  T env $BUILD_ENV TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_V2_STATS=1 TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $O/split.log 2>&1
  echo "split: tsn build: $(tm); $(grep -a '^v2 split:' $O/split.log)"
  T make -s -k -C $S -j$JOBS RT=$TSN_HOME/rt CFLAGS="$OPT" LIBS="$(echo $(libs $S/main.c))" > $O/make.log 2>&1; rc=$?
  echo "make -j$JOBS $OPT: exit $rc, $(tm)$([ -x $S/prog ] && echo ", prog $(wc -c < $S/prog) bytes")"
  [ $rc != 0 ] && { grep -a ' error: \|undefined reference' $O/make.log | head -20; exit 1; }
  cp $S/prog $O/prog
fi
# 3. run and compare with Node (same entry, pi's source resolver)
NODE="node --import ./packages/coding-agent/src/experimental/source-resolver.ts packages/coding-agent/src/cli.ts"
fail=0
CASES=("--help" "--version")
# PATHS=1: pi's paths that need no network (docs/REPORT-v2pi.md §15), each run with a fresh empty HOME and PI_OFFLINE=1
[ -n "${PATHS:-}" ] && CASES+=("--list-models" "list" "--bogus-flag" "-p hello" "install --help" "auth --help" "--mode nope -p x" "--export /nonexistent.jsonl")
for args in "${CASES[@]}"; do
  n=$(echo $args | tr -c 'a-zA-Z0-9\n' '_')
  fresh() { rm -rf $O/home; mkdir -p $O/home; }
  RUN_ENV="HOME=$O/home PI_OFFLINE=1"
  [ "$args" = "--help" ] || [ "$args" = "--version" ] && RUN_ENV=""
  fresh; env $RUN_ENV timeout 60 $NODE $args > $O/$n.node 2>&1 < /dev/null; echo "exit $?" >> $O/$n.node
  fresh; T env $RUN_ENV timeout 60 $O/prog $args > $O/$n.tsn 2>&1 < /dev/null; echo "exit $?" >> $O/$n.tsn
  if cmp -s $O/$n.node $O/$n.tsn; then echo "SAME: $args ($(wc -c < $O/$n.node) bytes; tsn $(tm))"; else echo "DIFF: $args (tsn $(tm))"; diff $O/$n.node $O/$n.tsn | head -30; fail=1; fi
done
[ -n "${TIMINGS:-}" ] && timings_stage
exit $fail
