#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): check and time the fact cache (src/codegen/factcache.rs, docs/REPORT-clifast.md) on
# packages/coding-agent/src/cli.ts:
#   1. cold build (no seed) writing the fact file;  2. a build seeded with it.
# Prints, for each: wall time, peak memory, codegen reruns, error lines; then whether the two C files are byte-identical, the two
# error lists equal and the final fact sets equal. Exit 1 when C or errors differ.
#   BUILD_ENV='TSN_X=1'   extra environment for both builds.  KEEP=1: keep $O (out-*.c, logs, the fact files).
#   HACK=1   first apply tools/pi/m3b/cli.sh's two stand-ins (other workers' open tsn errors) so that C is written and can be
#            compared; the pi files are restored at the end.
#   SEED=<fact file>   skip the cold build: seed from this file (e.g. one written before an edit) and compare with COLD_C=<out.c>
#   (remote-pi.sh does not forward the environment: tools/remote-pi.sh -c 'HACK=1 bash $TSN_HOME/tools/pi/cli-facts-check.sh')
set -u
O=/data/home/census/facts-check-$$; mkdir -p $O
if [ -n "${HACK:-}" ]; then
  F1=packages/ai/src/providers/cloudflare-workers-ai.models.ts; F2=packages/coding-agent/src/core/extensions/virtual-modules.ts
  trap 'git checkout -- "$F1" "$F2"' EXIT
  python3 $TSN_HOME/tools/pi/standins.py "$F1" "$F2"
  git diff --stat | tail -1
fi
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
run() { # <name> <extra env...>
  local n=$1; shift
  env ${BUILD_ENV:-} "$@" TSN_NO_TYPECHECK=1 TSN_STATS=1 TSN_FACTS_TRACE=1 TSN_OUT=$O/out-$n.c \
    /usr/bin/time -f "time %e s, %M KB" $TSN build tsconfig.tsn-cli.json > $O/$n.log 2>&1
  echo "== $n: exit=$? $(tail -1 $O/$n.log)"
  grep -a '^\[stats\] codegen reruns' $O/$n.log; grep -a '^\[facts\] seeded' $O/$n.log
  grep -a '^error' $O/$n.log | sed -E 's/⟦[^⟧]*⟧//g' | sort > $O/$n.err; echo "error lines: $(wc -l < $O/$n.err)"; head -3 $O/$n.err | cut -c1-250
}
if [ -n "${SEED:-}" ]; then
  cp "$SEED" $O/facts; cp "$SEED" $O/facts.cold; [ -n "${COLD_C:-}" ] && cp "$COLD_C" $O/out-cold.c; touch $O/cold.err
else
  run cold TSN_FACTS=$O/facts
  cp $O/facts $O/facts.cold 2>/dev/null
fi
echo "fact file: $(wc -l < $O/facts.cold 2>/dev/null) lines"
run seeded TSN_FACTS=$O/facts
cmp -s $O/facts.cold $O/facts && echo "final fact set: same" || echo "final fact set: differs ($(diff $O/facts.cold $O/facts | grep -c '^<') lines only in cold, $(diff $O/facts.cold $O/facts | grep -c '^>') only in seeded; sorted: $(cmp -s <(sort $O/facts.cold) <(sort $O/facts) && echo same || echo differ))"
echo "facts never resolved: $(grep -ac '^\[facts\] dropped' $O/seeded.log) ($(grep -a '^\[facts\] dropped' $O/seeded.log | cut -d' ' -f3 | sort | uniq -c | tr '\n' ' '))"
grep -a '^\[facts\] dropped' $O/seeded.log | cut -c1-250 | head -${NDROP:-6}
rc=0
if [ -f $O/out-cold.c ] || [ -f $O/out-seeded.c ]; then
  # the `#line` markers back to the C name the output file: compare with that name normalised
  norm() { sed -E 's#^(\#line [0-9]+ ")[^"]*out-(cold|seeded)\.c"#\1out.c"#' "$1"; }
  if cmp -s <(norm $O/out-cold.c) <(norm $O/out-seeded.c); then echo "C: byte-identical apart from the output file name in #line ($(wc -c < $O/out-cold.c) bytes)"; else echo "C: DIFFERS"; diff <(norm $O/out-cold.c) <(norm $O/out-seeded.c) | head -${NDIFF:-40} | cut -c1-300; rc=1; fi
fi
for n in cold seeded; do [ -f $O/out-$n.c ] && echo "runtime-unsupported sites in $n C: $(grep -ao 'not supported by tsn: [^"]*' $O/out-$n.c | sort -u | wc -l)"; done
if cmp -s $O/cold.err $O/seeded.err; then echo "errors: same"; else echo "errors: DIFFER"; diff $O/cold.err $O/seeded.err | head -20 | cut -c1-300; rc=1; fi
[ -n "${KEEP:-}" ] && echo "kept $O" || rm -rf $O
exit $rc
