#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): rebuild times of packages/coding-agent/src/cli.ts after editing one function body,
# single out.c vs translation units with the object cache (docs/REPORT-libunits.md).
#   EDIT_FILE=<path in pi-mono> EDIT_FROM=<text> EDIT_TO=<text>: the edit (default: a string literal inside a function body of
#   packages/coding-agent/src/cli.ts's own modules, see below). J=<jobs> (default nproc).
# Prints wall-clock seconds of: tsn build (out.c) + gcc -O1; tsn build --units + cc-units cold / warm / after the edit.
set -u
O=/data/home/census/units-time; rm -rf $O; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
J=${J:-$(nproc)}
F=${EDIT_FILE:-packages/coding-agent/src/cli/args.ts}
cp "$F" $O/edit.bak; trap 'cp -f $O/edit.bak "$F"' EXIT
t() { local a=$(date +%s.%N); "$@" >> $O/log 2>&1; local rc=$?; awk -v a=$a -v b=$(date +%s.%N) 'BEGIN { printf "%.1f", b - a }'; return $rc; }
export TSN_NO_TYPECHECK=1 TSN_CC_CACHE=$O/cache
a=$(t env TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json) || { echo "tsn build failed"; tail -20 $O/log; exit 1; }
b=$(t gcc -O1 -w -ffp-contract=off -I$TSN_HOME/rt $O/out.c -o $O/p1 $($TSN_HOME/tools/rt-libs.sh $O/out.c) -lm) || { echo "gcc failed"; tail -5 $O/log; exit 1; }
echo "single: tsn $a s + gcc -O1 $b s ($(wc -l < $O/out.c) lines of C)"
for k in cold warm; do
  a=$(t $TSN build tsconfig.tsn-cli.json --units $O/u) || { echo "tsn --units failed"; tail -20 $O/log; exit 1; }
  b=$(t $TSN_HOME/tools/cc-units.sh $O/u $O/p2 -O1 -j $J) || { echo "cc-units failed"; tail -20 $O/log; exit 1; }
  echo "units $k: tsn $a s + cc-units $b s ($(grep '^cc-units:' $O/log | tail -1))"
done
# the edit: a function body (a string literal or a constant inside it)
if [[ -n ${EDIT_FROM:-} ]]; then python3 - "$F" "$EDIT_FROM" "$EDIT_TO" <<'PY'
import sys; p, a, b = sys.argv[1:]; s = open(p).read(); assert a in s, "EDIT_FROM not found"; open(p, "w").write(s.replace(a, b, 1))
PY
else
  # default: the first "--help"-style string literal of the file gets one more character
  python3 - "$F" <<'PY'
import re, sys; p = sys.argv[1]; s = open(p).read(); m = re.search(r'"(--[a-z][a-z-]*)"', s); assert m, "no literal"
open(p, "w").write(s[:m.start()] + '"' + m.group(1) + ' "' + s[m.end():]); print("edit: %s: %s -> %s " % (p, m.group(0), m.group(1)))
PY
fi
a=$(t env TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json)
b=$(t gcc -O1 -w -ffp-contract=off -I$TSN_HOME/rt $O/out.c -o $O/p1 $($TSN_HOME/tools/rt-libs.sh $O/out.c) -lm)
echo "single after the edit: tsn $a s + gcc -O1 $b s"
a=$(t $TSN build tsconfig.tsn-cli.json --units $O/u)
b=$(t $TSN_HOME/tools/cc-units.sh $O/u $O/p2 -O1 -j $J)
echo "units after the edit: tsn $a s + cc-units $b s ($(grep '^cc-units:' $O/log | tail -1))"
$O/p1 --version > $O/v1.txt 2>&1; $O/p2 --version > $O/v2.txt 2>&1; cmp -s $O/v1.txt $O/v2.txt && echo "--version: single and units binaries agree" || echo "--version differs"
