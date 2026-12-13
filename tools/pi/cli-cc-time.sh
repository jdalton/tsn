#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): the C compile stage of pi's cli.ts — one out.c with gcc -O1 (the old cli-build.sh) vs
# translation units with tools/cc-units.sh -O1 (parallel, object cache): cold cache, warm cache (nothing changed), and after a
# one-line edit of a pi module. docs/REPORT-clifast.md.
#   tools/remote-pi.sh -c 'HACK=1 FACTS=<fact file> bash $TSN_HOME/tools/pi/cli-cc-time.sh'
#   FACTS=<file>: seed the tsn builds (a copy; only to make the tsn part quicker, the C stage is what is timed)
#   HACK=1: tools/pi/standins.py first (so that cli.ts generates C on a tree with other workers' open errors)
set -u
O=/data/home/census/cc-time-$$; mkdir -p $O
if [ -n "${HACK:-}" ]; then
  F1=packages/ai/src/providers/cloudflare-workers-ai.models.ts; F2=packages/coding-agent/src/core/extensions/virtual-modules.ts
  python3 $TSN_HOME/tools/pi/standins.py "$F1" "$F2"
fi
E=packages/coding-agent/src/cli/args.ts; cp $E $O/edit.bak
trap 'cp -f $O/edit.bak '"$E"'; [ -n "${HACK:-}" ] && git checkout -- "$F1" "$F2"; rm -rf $O' EXIT
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json .
[ -n "${FACTS:-}" ] && cp "$FACTS" $O/facts
export TSN_NO_TYPECHECK=1 TSN_CC_CACHE=$O/cache TSN_FACTS=${FACTS:+$O/facts}
t() { local a=$(date +%s.%N); "$@" >> $O/log 2>&1; local rc=$?; awk -v a=$a -v b=$(date +%s.%N) 'BEGIN { printf "%.1f", b - a }'; return $rc; }
a=$(t env TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json) || { echo "tsn build failed"; tail -5 $O/log; exit 1; }
b=$(t gcc -O1 -w -ffp-contract=off -I$TSN_HOME/rt $O/out.c -o $O/p1 $($TSN_HOME/tools/rt-libs.sh $O/out.c) -lm -DTSN_USE_ZLIB -lz) || { echo "gcc failed (the C has errors?)"; grep -a ' error: ' $O/log | head -5; }
echo "single out.c: tsn $a s; gcc -O1 $b s ($(wc -l < $O/out.c) lines of C)"
a=$(t $TSN build tsconfig.tsn-cli.json --units $O/u) || { echo "tsn --units failed"; tail -5 $O/log; exit 1; }
echo "units: tsn $a s ($(wc -l < $O/u/units.txt) units)"
for k in cold warm; do
  b=$(t $TSN_HOME/tools/cc-units.sh $O/u $O/p2 -O1 -DTSN_USE_ZLIB -lz); echo "cc-units $k: $b s ($(grep -a '^cc-units:' $O/log | tail -1))"
done
python3 - "$E" <<'PY'
import re, sys; p = sys.argv[1]; s = open(p).read(); m = re.search(r'"(--[a-z][a-z-]*)"', s); assert m, "no literal"
open(p, "w").write(s[:m.start()] + '"' + m.group(1) + ' "' + s[m.end():]); print("edit: %s: %s" % (p, m.group(0)))
PY
a=$(t $TSN build tsconfig.tsn-cli.json --units $O/u); b=$(t $TSN_HOME/tools/cc-units.sh $O/u $O/p2 -O1 -DTSN_USE_ZLIB -lz)
echo "after the edit: tsn --units $a s ($(grep -a '^wrote ' $O/log | tail -1)); cc-units $b s ($(grep -a '^cc-units:' $O/log | tail -1))"
grep -a ' error: ' $O/log | sed 's/.*error: //' | sort | uniq -c | sort -rn | head -5
