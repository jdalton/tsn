#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): subset build of pi's cli.ts for one source file, then gcc -fsyntax-only.
# Default mode (emit-only, src/codegen/emitonly.rs): the whole cli.ts program is loaded and analysed as in the full build, seeded with
# the full build's fact file, but only the function bodies of SUB are generated (other functions: prototype + abort()); module
# top-level code as usual. Same C names as the full build. docs/REPORT-clifast.md has the measured agreement and times.
#   tools/remote-pi.sh -c 'SUB=packages/ai/src/utils/validation.ts FN=f_M883540071_validateToolArguments bash $TSN_HOME/tools/pi/cli-subset.sh'
#   SUB=<file in pi-mono, or any path fragment; several: comma-separated>   (required)
#   FN=<C function name>      print the gcc errors inside this C function (and whether it was generated at all)
#   FACTS=<fact file>         seed (default $TSN_HOME/../cli.facts, written by cli-build.sh FACTS=auto); FACTS=none: cold (slower)
#   ENTRY=1                   the other mode: SUB itself is the entry (only its module closure is loaded: faster, but whole-program
#                             facts differ, so full-build gcc errors mostly do not reproduce)
#   PASSES=<n>                emit-only: keep the n-th codegen pass (default 2; only a pass without compile errors, after the seeded type facts are resolved:
#                             TSN_MAX_PASSES). PASSES=0: run the driver loop to its fixed point (slower, ~6 passes seeded)
#   HACK=1                    apply standins.py first (as cli-facts-check.sh)
#   BUILD_ENV='TSN_X=1'       extra environment for tsn build;  KEEP=1: keep the output dir (sub.c, build.log, cc.log)
# The fact file is only read (a copy seeds the build).
set -u
: "${SUB:?SUB=<source file in pi-mono> required}"
O=/data/home/census/subset-$$; mkdir -p $O
FACTS=${FACTS:-$TSN_HOME/../cli.facts}
if [ -n "${HACK:-}" ]; then
  F1=packages/ai/src/providers/cloudflare-workers-ai.models.ts; F2=packages/coding-agent/src/core/extensions/virtual-modules.ts
  trap 'git checkout -- "$F1" "$F2"' EXIT
  python3 $TSN_HOME/tools/pi/standins.py "$F1" "$F2"
fi
CFG=tsconfig.tsn-subset-$$.json
if [ -n "${ENTRY:-}" ]; then
  [ -f "$SUB" ] || { echo "no such file: $SUB"; exit 2; }
  printf '{ "extends": "./tsconfig.json", "files": ["%s", "packages/coding-agent/src/utils/highlight-js.d.ts", "packages/ai/src/providers/data-json.d.ts"], "include": [] }\n' "$SUB" > $CFG
  MODE_ENV="TSN_NAMES_ENTRY=$PWD/packages/coding-agent/src/cli.ts"
else
  cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json $CFG
  MODE_ENV="TSN_EMIT_ONLY=$SUB"
  [ "${PASSES:-2}" != 0 ] && MODE_ENV="$MODE_ENV TSN_MAX_PASSES=${PASSES:-2}"
fi
if [ "$FACTS" != none ] && [ -f "$FACTS" ]; then cp "$FACTS" $O/facts; echo "seed: $FACTS ($(wc -l < $FACTS) lines)"; else echo "seed: none (cold)"; fi
s=$(date +%s.%N)
env ${BUILD_ENV:-} $MODE_ENV TSN_NO_TYPECHECK=1 TSN_STATS=1 TSN_FACTS_TRACE=1 TSN_FACTS=$O/facts TSN_OUT=$O/sub.c /usr/bin/time -f "%e s, %M KB" $TSN build $CFG > $O/build.log 2>&1
rc=$?
rm -f $CFG
echo "tsn build exit=$rc: $(tail -1 $O/build.log)"
grep -a '^\[stats\] codegen reruns\|^\[facts\] seeded' $O/build.log | head -3
grep -a -A2 '^error' $O/build.log | grep -a '^error\|-->' | paste - - | sed -E 's/⟦[^⟧]*⟧//g' | cut -c1-300 | sort | uniq -c | head -20
if [ -f $O/sub.c ]; then
  g=$(date +%s.%N)
  gcc -w -fsyntax-only -ffp-contract=off -I$TSN_HOME/rt -DTSN_USE_ZLIB $O/sub.c > $O/cc.log 2>&1
  echo "gcc -fsyntax-only: $(awk -v a=$g -v b=$(date +%s.%N) 'BEGIN { printf "%.1f", b - a }') s, $(grep -ac ' error: ' $O/cc.log) errors ($(wc -l < $O/sub.c) lines of C)"
  # errors by enclosing C function: "<function>: <message>"
  awk '/In function ‘/ { f = $0; sub(/.*In function ‘/, "", f); sub(/’.*/, "", f) } / error: / { m = $0; sub(/.*error: /, "", m); print f ": " m }' $O/cc.log > $O/cc.err
  if [ -n "${FN:-}" ]; then
    # generated = a definition of FN whose body is not the emit-only stop
    if awk -v fn="$FN" 'index($0, " " fn "(") && /\{$/ { getline nx; if (nx !~ /TSN_EMIT_ONLY/) found = 1 } END { exit !found }' $O/sub.c; then gen=generated; else gen="NOT generated (reached only from other functions' bodies?)"; fi
    echo "== $FN: $gen; errors in it: $(grep -c "^$FN: " $O/cc.err)"; grep "^$FN: " $O/cc.err | cut -c1-300 | head -40
  else
    cut -c1-300 $O/cc.err | sort | uniq -c | sort -rn | head -40
  fi
fi
echo "total: $(awk -v a=$s -v b=$(date +%s.%N) 'BEGIN { printf "%.1f", b - a }') s"
[ -n "${KEEP:-}" ] && echo "kept $O" || rm -rf $O
