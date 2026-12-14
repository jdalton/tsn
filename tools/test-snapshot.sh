#!/usr/bin/env bash
# End-to-end TSNS test. SNAPSHOT_BIN may point to a prebuilt Rust example.
set -euo pipefail
cd "$(dirname "$0")/.."
export TSN_LIB="${TSN_LIB:-$PWD/lib}" TSN_NO_TELEMETRY=1
stage0=${STAGE0:-target/release/tsn}
node=${NODE:-node}
[[ $("$node" -v) == v24.* ]] || { echo "Node 24 required" >&2; exit 2; }
if [[ -z "${SNAPSHOT_BIN:-}" ]]; then
    cargo build --locked --profile gate --example snapshot
    SNAPSHOT_BIN="${CARGO_TARGET_DIR:-target}/gate/examples/snapshot"
fi

mkdir -p target
work=$(mktemp -d "$PWD/target/snapshot.XXXXXX")
trap 'rm -rf "$work"' EXIT
types=${TSN_TYPE_ROOTS:-${TSN_HOME:-$HOME/.tsn}/types/node_modules/@types}
"$node" -e '
  const path = require("node:path");
  console.log(JSON.stringify({
    extends: path.resolve("compiler/ts/tsconfig.json"),
    compilerOptions: { typeRoots: [path.resolve(process.argv[1])] }
  }));
' "$types" > "$work/compiler.json"
"${TSC:-tsc}" -p "$work/compiler.json"
"${TSC:-tsc}" --strict --noEmit --target ESNext --module ESNext --moduleResolution Bundler \
    --allowImportingTsExtensions --types node --typeRoots "$types" tests/snapshot/read.ts
"$stage0" build --no-cache tests/snapshot/read.ts -o "$work/read"

compare_snapshot() {
    local config=$1
    shift
    "$SNAPSHOT_BIN" "$config" "$work/a.bin" --dump > "$work/rust"
    "$SNAPSHOT_BIN" "$config" "$work/b.bin"
    cmp "$work/a.bin" "$work/b.bin"
    "$node" tests/snapshot/read.ts "$work/a.bin" "$@" > "$work/node"
    "$work/read" "$work/a.bin" "$@" > "$work/native"
    cmp "$work/rust" "$work/node"
    cmp "$work/rust" "$work/native"
    printf 'PASS %s (%s bytes, deterministic, Rust = Node = native)\n' "$config" "$(wc -c < "$work/a.bin")"
}

compare_snapshot tests/snapshot/project/tsconfig.json --fixture
compare_snapshot "$work/compiler.json"
for config in "$@"; do compare_snapshot "$config"; done
