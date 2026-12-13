#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): build packages/coding-agent/src/cli.ts with tsn, compile the C, and compare
# `--help`, `--version` (and, once it builds, a print-mode run against a fake OpenAI-compatible server) with Node byte for byte.
#   STEP=gen   only generate C (prints the unsupported reasons)
#   BUILD_ENV='TSN_ERR_BT=<text>'   extra environment for tsn build (no spaces inside values); backtraces end up in build.log
#   FACTS=<file>   fact cache (src/codegen/factcache.rs; tools/pi/README): seeds the build when present, rewritten at its end.
#                  FACTS=auto: $TSN_HOME/../cli.facts (per worktree mirror; tools/pi/cli-subset.sh reads it). Default: off (cold).
#   SINGLE=1       one out.c and one gcc -O1 (the old way); default: translation units (--units) compiled in parallel by
#                  tools/cc-units.sh with the shared object cache (only changed units are recompiled)
# Output dir: /data/home/census/pim2-out (out.c or u/, prog, *.node / *.tsn outputs). docs/REPORT-clifast.md has the times.
#   SKIPGEN=1      reuse the C of the previous run (compile, link, compare only)
#   OPT=-O0        C optimization level (default -O1; -O0 links the ~5500 units much faster for a first comparison)
set -u
O=/data/home/census/pim2-out; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
FACTS=${FACTS:-}; [ "$FACTS" = none ] && FACTS=; [ "$FACTS" = auto ] && FACTS=$TSN_HOME/../cli.facts
OUTARG=(); [ -z "${SINGLE:-}" ] && [ "${STEP:-}" != gen ] && OUTARG=(--units $O/u)
if [ -z "${SKIPGEN:-}" ]; then
echo "== tsn build $(date -u +%T)${FACTS:+ (fact cache $FACTS$([ -f "$FACTS" ] || echo ': none yet, cold'))}"
# TSN_NO_TYPECHECK: tsrs reports a false "Binding element implicitly has an any type" on `({ keep } = {}) =>` with a contextual type (docs/bugs.md); pi passes tsc
env ${BUILD_ENV:-} TSN_NO_TYPECHECK=1 TSN_STATS=1 TSN_FACTS=$FACTS TSN_OUT=$O/out.c /usr/bin/time -f "tsn build: %e s, %M KB" $TSN build tsconfig.tsn-cli.json "${OUTARG[@]}" > $O/build.log 2>&1
rc=$?
echo "tsn build exit=$rc; $(grep -c . $O/build.log) log lines; $(grep -a '^\[stats\] codegen reruns' $O/build.log | sed 's/^\[stats\] //')"
grep -a '^tsn build: ' $O/build.log
if [ $rc != 0 ]; then
  # reasons: keep the first 200 lines, and a tally of the reason kinds
  head -c 60000 $O/build.log | head -200
  echo "== reason tally"
  sed -E 's/^[^：]*附近：//; s/〔.*//; s/：.*//' $O/build.log | cut -c1-80 | sort | uniq -c | sort -rn | head -40
  exit 1
fi
fi
[ "${STEP:-}" = gen ] && exit 0
echo "== gcc $(date -u +%T)"
# node:zlib (pi reads gzip / zip data): link zlib like the test runners do
if [ -n "${SINGLE:-}" ]; then
  /usr/bin/time -f "gcc: %e s, %M KB" gcc ${OPT:--O1} -w -ffp-contract=off -I$TSN_HOME/rt $O/out.c -o $O/prog $($TSN_HOME/tools/rt-libs.sh $O/out.c) -lm -DTSN_USE_ZLIB -lz > $O/cc.log 2>&1 || { head -60 $O/cc.log; exit 1; }
else
  /usr/bin/time -f "cc-units: %e s, %M KB" $TSN_HOME/tools/cc-units.sh $O/u $O/prog ${OPT:--O1} -DTSN_USE_ZLIB -lz > $O/cc.log 2>&1 || { grep -a ' error: \|cc-units' $O/cc.log | head -60; exit 1; }
fi
grep -a '^cc-units\|^gcc: ' $O/cc.log
NODE="node --import ./packages/coding-agent/src/experimental/source-resolver.ts packages/coding-agent/src/cli.ts"
fail=0
for args in "--help" "--version"; do
  n=$(echo $args | tr -d ' -'); 
  $NODE $args > $O/$n.node 2>&1; echo "node $args exit=$?" >> $O/$n.node.rc
  $O/prog $args > $O/$n.tsn 2>&1; echo "tsn $args exit=$?"
  if cmp -s $O/$n.node $O/$n.tsn; then echo "SAME: $args ($(wc -c < $O/$n.node) bytes)"; else echo "DIFF: $args"; diff $O/$n.node $O/$n.tsn | head -30; fail=1; fi
done
echo "== print mode $(date -u +%T)"
bash $TSN_HOME/tools/pi/print-run.sh || fail=1
exit $fail
