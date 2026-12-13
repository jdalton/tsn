#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): how well tools/pi/cli-subset.sh reproduces the full cli.ts build's gcc errors.
#   tools/remote-pi.sh -c 'FULL=<dir> LIST="<file>:<C function> ..." bash $TSN_HOME/tools/pi/cli-subset-check.sh'
#   FULL=<dir>   a full build's output dir holding out-cold.c and facts.cold (tools/pi/cli-facts-check.sh KEEP=1); its gcc errors
#                are computed here (cc-full.log)
#   LIST         pairs <source file in pi-mono>:<C function with a gcc error in the full build>
#   HACK=1       the stand-ins of cli-facts-check.sh (when FULL was built with them)
# For each pair: an emit-only subset build seeded with FULL's facts, a cold one (FACTS=none) and, with ENTRY_TOO=1, the entry mode;
# prints time and whether the C function's gcc errors (message per error, in order) are the same as in the full build.
set -u
: "${FULL:?}" "${LIST:?}"
if [ -n "${HACK:-}" ]; then
  F1=packages/ai/src/providers/cloudflare-workers-ai.models.ts; F2=packages/coding-agent/src/core/extensions/virtual-modules.ts
  trap 'git checkout -- "$F1" "$F2"' EXIT
  python3 $TSN_HOME/tools/pi/standins.py "$F1" "$F2"
fi
fnerr() { # <cc.log> <function>: that function's gcc error messages (positions dropped)
  awk -v fn="$2" '/In function ‘/ { f = $0; sub(/.*In function ‘/, "", f); sub(/’.*/, "", f) } / error: / && f == fn { m = $0; sub(/.*error: /, "", m); print m }' "$1"
}
[ -f $FULL/cc-full.log ] || gcc -w -fsyntax-only -ffp-contract=off -I$TSN_HOME/rt -DTSN_USE_ZLIB $FULL/out-cold.c > $FULL/cc-full.log 2>&1
echo "full build: $(grep -ac ' error: ' $FULL/cc-full.log) gcc errors"
for pair in $LIST; do
  src=${pair%%:*}; fn=${pair#*:}
  fnerr $FULL/cc-full.log "$fn" > /tmp/subset-want.$$
  echo "== $src : $fn ($(wc -l < /tmp/subset-want.$$) errors in the full build)"
  for mode in seeded cold ${ENTRY_TOO:+entry}; do
    fx=$FULL/facts.cold; [ $mode = cold ] && fx=none; en=; [ $mode = entry ] && en=1
    out=$(ENTRY=$en SUB=$src FN=$fn FACTS=$fx KEEP=1 bash $TSN_HOME/tools/pi/cli-subset.sh 2>&1)
    dir=$(echo "$out" | sed -n 's/^kept //p')
    t=$(echo "$out" | sed -n 's/^total: //p'); b=$(echo "$out" | grep -a '^tsn build exit' | cut -c1-80)
    if [ -f $dir/cc.log ]; then
      fnerr $dir/cc.log "$fn" > /tmp/subset-got.$$
      if cmp -s /tmp/subset-want.$$ /tmp/subset-got.$$; then r="SAME"; else r="DIFFERENT ($(wc -l < /tmp/subset-got.$$) errors: $(head -2 /tmp/subset-got.$$ | cut -c1-120 | tr '\n' ';'))"; fi
      echo "  $mode: $t, $b; $(echo "$out" | grep -a '^\[stats\]' | cut -c9-60); gcc errors $(grep -ac ' error: ' $dir/cc.log) total; $(echo "$out" | grep -a "^== $fn" | sed 's/;.*//; s/^== //'); in $fn: $r"
    else
      echo "  $mode: $t, $b; no C"; echo "$out" | grep -a '^ *[0-9]* error' | head -3
    fi
    rm -rf $dir
  done
done
rm -f /tmp/subset-want.$$ /tmp/subset-got.$$
