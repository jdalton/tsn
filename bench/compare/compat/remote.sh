#!/bin/bash
# Usage: bench/compare/compat/remote.sh [node|test262|all]   (default: all)
# Runs run.sh on the remote machine $TSN_CMP_MACHINE_NAME (default tsn-compat; created from the universal template by ib.py
# if missing) with JOBS=${JOBS:-12} parallel compiles and Node v24.22.2 as the control, copies work/<suite>/raw.json back,
# regenerates results/ locally, and suspends the machine. Uploads only the locally built tsn binary, rt/, lib/, tools/rt-libs.sh,
# @types/node (+ undici-types) and this directory's scripts; the remote downloads the Node tarball / test262 itself.
set -euo pipefail
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
TSN=$(cd "$HERE/../../.." && pwd)
export TSN_CMP_MACHINE_NAME=${TSN_CMP_MACHINE_NAME:-tsn-compat}
IB="python3 $TSN/bench/compare/ib.py"
R=/data/home/compat
what=${1:-all}
JOBS=${JOBS:-12}
NODE_VERSION=24.22.2
TYPES=${TSN_TYPES_NODE:-$TSN/../tsn/node_modules/@types/node}
[[ -f $TYPES/index.d.ts ]] || { echo "no @types/node at $TYPES (set TSN_TYPES_NODE)"; exit 1; }
TSN_COMMIT=$(git -C "$TSN" rev-parse HEAD)

$IB ensure >/dev/null
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
B=$tmp/w; mkdir -p $B/target/release $B/tools $B/bench/compare/compat $B/node_modules/@types
cp "$TSN/target/release/tsn" $B/target/release/
cp -r "$TSN/rt" "$TSN/lib" $B/   # lib/: tsn finds lib/{node,js,classes,npm} at ../../lib next to its binary
cp "$TSN/tools/rt-libs.sh" $B/tools/
(cd "$HERE" && cp -r *.py run.sh shim shim262 $B/bench/compare/compat/)
cp -rL "$TYPES" $B/node_modules/@types/node
[[ -d $TYPES/../../undici-types ]] && cp -rL "$TYPES/../../undici-types" $B/node_modules/undici-types
tar czf $tmp/bundle.tgz -C $tmp w
$IB put $tmp/bundle.tgz $R/bundle.tgz
$IB exec "set -e; rm -rf $R/w; tar xzf $R/bundle.tgz -C $R; mkdir -p $R/cache; ln -sfn $R/cache $R/w/bench/compare/compat/.cache
  [ -x /data/home/node24/bin/node ] || { mkdir -p /data/home/node24; curl -sSfL https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-linux-x64.tar.xz | tar xJ -C /data/home/node24 --strip-components=1; }
  /data/home/node24/bin/node --version" 600
$IB bg "cd $R/w/bench/compare/compat && JOBS=$JOBS TSN_COMMIT=$TSN_COMMIT NODE_BIN=/data/home/node24/bin/node TSN_TYPES_NODE=$R/w/node_modules/@types/node ./run.sh $what; echo RUN-EXIT=\$?" $R/run.log
t0=$(date +%s)
while :; do
  sleep 60
  last=$($IB exec "tail -n 1 $R/run.log" 60 2>/dev/null || true)
  echo "[$(( ($(date +%s) - t0) / 60 )) min] $last"
  [[ $last == RUN-EXIT=* ]] && break
done
for s in node test262; do
  [[ $what == "$s" || $what == all ]] || continue
  mkdir -p "$HERE/work/$s"
  $IB get $R/w/bench/compare/compat/work/$s/raw.json "$HERE/work/$s/raw.json"
  (cd "$HERE" && python3 report.py $s)
done
$IB get $R/run.log "$HERE/work/remote-run.log"
$IB suspend >/dev/null
echo "done; machine $TSN_CMP_MACHINE_NAME suspended"
