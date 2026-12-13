#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): development-mode build times of packages/coding-agent/src/cli.ts (docs/REPORT-devmode.md).
#   tsn build --units in dev mode (TSN_DEV=1: one conservative pass) + tools/cc-units.sh at $OPT (default -O0) with a fresh object
#   cache (cold), again (warm), then after a one-character edit of a string literal in a function body (EDIT_FILE, default
#   packages/coding-agent/src/cli/args.ts); then --help / --version / print mode against Node like tools/pi/cli-build.sh.
#   HACK=1: apply tools/pi/m3b/cli.sh's two stand-ins first (restored at the end).
#   TIER=1: tiered objects (cc-units.sh -O2 --tier $OPT, then --promote, as `tsn dev` does), so the edit rebuild links -O2 objects
#   for the unchanged units. PROF=1: TSN_PROF of the dev builds into the log.
#   REL=1: also the release build (driver loop, -O1) cold, for comparison. CC=<compiler> for cc-units (e.g. tcc). J=<jobs>.
set -u
O=/data/home/census/dev-time; rm -rf $O; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
J=${J:-$(nproc)}; OPT=${OPT:--O0}
F=${EDIT_FILE:-packages/coding-agent/src/cli/args.ts}
cp "$F" $O/edit.bak; trap 'cp -f $O/edit.bak "$F"; [ -n "${HACK:-}" ] && git checkout -- "$H1" "$H2" "$H3"' EXIT
# HACK=1: the two stand-ins of tools/pi/m3b/cli.sh (other workers' open tsn errors), so that C is written
H1=packages/ai/src/providers/cloudflare-workers-ai.models.ts; H2=packages/coding-agent/src/core/extensions/virtual-modules.ts
H3=packages/coding-agent/src/cli/setup.ts   # (a third: `process.emitWarning = …` gives invalid C, docs/bugs.md 12-07 w-devmode)
if [[ -n ${HACK:-} ]]; then python3 - "$H1" "$H2" <<'PY'
import sys, re
a, b = sys.argv[1], sys.argv[2]
s = open(a).read()
s = s.replace('ChatModelCatalog<typeof values, "cloudflare-workers-ai"> =\n\tflattenChatModelCatalog("cloudflare-workers-ai", values);', 'Record<string, never> = {};')
open(a, 'w').write(s)
s = open(b).read()
s = re.sub(r': bundled[A-Za-z]+,', ': {} as unknown,', s)
open(b, 'w').write(s)
c = "packages/coding-agent/src/cli/setup.ts"; s = open(c).read()
s = s.replace("process.emitWarning = (() => {}) as typeof process.emitWarning;", "")
open(c, 'w').write(s)
PY
fi
NODE="node --import ./packages/coding-agent/src/experimental/source-resolver.ts packages/coding-agent/src/cli.ts"
fail=0
chk() {  # chk <exe> <label> <args...>: the exe's output against Node's
  local x=$1 l=$2; shift 2
  for args in "$@"; do
    n=$(echo $args | tr -d ' -')
    [[ -f $O/$n.node ]] || $NODE $args > $O/$n.node 2>&1
    $x $args > $O/$n.$l 2>&1
    if cmp -s $O/$n.node $O/$n.$l; then echo "SAME ($l): $args ($(wc -c < $O/$n.node) bytes)"; else echo "DIFF ($l): $args"; diff $O/$n.node $O/$n.$l | head -8 | cut -c1-300; fail=1; fi
  done
}
t() { local a=$(date +%s.%N); "$@" >> $O/log 2>&1; local rc=$?; awk -v a=$a -v b=$(date +%s.%N) 'BEGIN { printf "%.1f", b - a }'; return $rc; }
export TSN_NO_TYPECHECK=1 TSN_CC_CACHE=$O/cache
CCA=($OPT); [[ -n ${TIER:-} ]] && CCA=(-O2 --tier $OPT)
if [[ -n ${REL:-} ]]; then
  a=$(t env TSN_STATS=1 $TSN build tsconfig.tsn-cli.json --units $O/r) || { echo "release tsn failed"; tail -20 $O/log; exit 1; }
  b=$(t $TSN_HOME/tools/cc-units.sh $O/r $O/prel -O1 -j $J -DTSN_USE_ZLIB -lz) || echo "release cc-units failed: $(grep -a ' error: ' $O/log | head -2)"
  echo "release cold: tsn $a s + cc-units -O1 $b s"
  chk $O/prel release --help --version
fi
for k in cold warm; do
  a=$(t env TSN_DEV=1 TSN_DEV_TRACE=1 TSN_PROF=${PROF:-} $TSN build tsconfig.tsn-cli.json --units $O/u) || { echo "dev tsn failed"; tail -30 $O/log; exit 1; }
  b=$(t $TSN_HOME/tools/cc-units.sh $O/u $O/prog "${CCA[@]}" -j $J -DTSN_USE_ZLIB -lz) || { echo "cc-units failed"; grep -a ' error: \|cc-units' $O/log | tail -20; exit 1; }
  echo "dev $k: tsn $a s + cc-units ${CCA[*]} $b s ($(grep -a '^cc-units:' $O/log | tail -1)); dev reruns: $(grep -ac '^\[dev\] rerun' $O/log)"
  [[ $k = cold ]] && chk $O/prog dev-low --help --version
done
grep -a '^\[dev\] rerun' $O/log | sort | uniq -c | head
if [[ -n ${TIER:-} ]]; then
  b=$(t $TSN_HOME/tools/cc-units.sh $O/u $O/prog "${CCA[@]}" --promote -j $J -DTSN_USE_ZLIB -lz)
  echo "promotion to -O2: $b s ($(grep -a '^cc-units: promote' $O/log | tail -1))"
  b=$(t $TSN_HOME/tools/cc-units.sh $O/u $O/prog "${CCA[@]}" -j $J -DTSN_USE_ZLIB -lz)
  echo "relink after promotion: $b s ($(grep -a '^cc-units:' $O/log | tail -1))"
  chk $O/prog dev-promoted --help --version
fi
python3 - "$F" <<'PY'
import re, sys; p = sys.argv[1]; s = open(p).read(); m = re.search(r'"(--[a-z][a-z-]*)"', s); assert m, "no literal"
open(p, "w").write(s[:m.start()] + '"' + m.group(1) + ' "' + s[m.end():]); print("edit: %s: %s -> %s " % (p, m.group(0), m.group(1)))
PY
a=$(t env TSN_DEV=1 $TSN build tsconfig.tsn-cli.json --units $O/u) || { echo "dev tsn failed after edit"; tail -20 $O/log; exit 1; }
b=$(t $TSN_HOME/tools/cc-units.sh $O/u $O/prog2 "${CCA[@]}" -j $J -DTSN_USE_ZLIB -lz)
echo "dev after the edit: tsn $a s + cc-units $b s ($(grep -a '^cc-units:' $O/log | tail -1)); units changed: $(grep -a 'translation units' $O/log | tail -1)"
cp -f $O/edit.bak "$F"
chk $O/prog2 dev-edited --version
exit $fail
