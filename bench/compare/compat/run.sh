#!/bin/bash
# Compatibility evidence for tsn: Node's own tests (test/parallel subset) and a test262 sample.
# Usage: bench/compare/compat/run.sh [node|test262|all]     (default: all)
#   env: JOBS (parallel compiles, default 2: the local machine is shared), NODE_BIN (Node used as control, default `node`;
#        the reported runs use v24.22.2), TSN_BIN (default <worktree>/target/release/tsn), TSN_TYPES_NODE (@types/node dir)
# Downloads (once, into .cache/, gitignored): the Node v24.22.2 source tarball (sha256-checked; only test/{parallel,common,fixtures}
# are extracted) and test262 at the pinned commit. Writes work/<suite>/raw.json, then results/<suite>.{json,md} (report.py).
# For the full runs on a remote 16-core machine see remote.sh.
set -euo pipefail
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
C=$HERE/.cache
NODE_VERSION=24.22.2
NODE_TARBALL_SHA256=b2f5443a34a38d863e87c0f5f80c03630fc16917dfe16f26c1cec44c0b542959
TEST262_COMMIT=b0f0d0972a66d8d35665c16edba725889faef15b
JOBS=${JOBS:-2}
what=${1:-all}
mkdir -p "$C"

fetch_node() {
  [[ -d $C/node-src/test/parallel ]] && return
  local tgz=$C/node-v$NODE_VERSION.tar.gz
  [[ -f $tgz ]] || curl -sSfL "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION.tar.gz" -o "$tgz"
  echo "$NODE_TARBALL_SHA256  $tgz" | sha256sum -c --quiet
  mkdir -p "$C/node-src"
  tar xzf "$tgz" -C "$C/node-src" --strip-components=1 "node-v$NODE_VERSION/test/parallel" "node-v$NODE_VERSION/test/common" "node-v$NODE_VERSION/test/fixtures"
}

fetch_test262() {
  if [[ ! -d $C/test262/.git ]]; then
    git init -q "$C/test262"
    git -C "$C/test262" fetch -q --depth 1 https://github.com/tc39/test262.git "$TEST262_COMMIT"
    git -C "$C/test262" checkout -q FETCH_HEAD
  fi
  local head; head=$(git -C "$C/test262" rev-parse HEAD)
  [[ $head == "$TEST262_COMMIT" ]] || { echo "test262 checkout is $head, expected $TEST262_COMMIT (delete $C/test262 to refetch)"; exit 1; }
}

cd "$HERE"
if [[ $what == node || $what == all ]]; then
  fetch_node
  python3 node-tests.py run -j "$JOBS"
  python3 report.py node
fi
if [[ $what == test262 || $what == all ]]; then
  fetch_test262
  python3 test262.py run -j "$JOBS"
  python3 report.py test262
fi
