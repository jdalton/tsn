#!/usr/bin/env bash
# Changing source offsets must not rename unrelated native symbols. A real
# change must still invalidate the affected code, even when its ID survives.
set -euo pipefail
cd "$(dirname "$0")/.."
tsn=${STAGE0:-target/release/tsn}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export TSN_NO_TELEMETRY=1 TSN_CACHE_DIR="$work/cache" TSN_LIB="$PWD/lib"
cat > "$work/main.ts" <<'TS'
const g = 7; // e
function f(x: number) {
  if (x) { const g = () => x + 1; return g(); }
  else { const g = () => x - 1; return g(); }
}
class C { m(){return g} static m(){return g+1} }
function outer(x: number) { return [() => x, () => x+g]; }
console.log(f(2), f(0), C.m(), new C().m(), outer(g).map(k => k()).join(","), f.toString().includes("x + 1"));
TS
check() {
    local name=$1
    TSN_V2_CACHE="$work/units" TSN_OUT="$work/warm.c" "$tsn" build "$work/main.ts"
    TSN_V2_CACHE="" TSN_OUT="$work/fresh.c" "$tsn" build "$work/main.ts"
    cmp "$work/warm.c" "$work/fresh.c"
    grep -Eo '(e|g|cap|ln)_[0-9a-f]{16}' "$work/warm.c" | LC_ALL=C sort -u > "$work/$name.ids"
    for prefix in e g cap ln; do grep -q "^${prefix}_" "$work/$name.ids"; done
    node "$work/main.ts" > "$work/node.out"
    "$tsn" run "$work/main.ts" > "$work/native.out"
    cmp "$work/node.out" "$work/native.out"
}
check original
sed 's|// e$|// edit888|' "$work/main.ts" > "$work/edit"
mv "$work/edit" "$work/main.ts"
check comment
cmp "$work/original.ids" "$work/comment.ids"
sed '/if (x)/s|x + 1|x + 19|; s|g = 7|g = 12|' "$work/main.ts" > "$work/edit"
mv "$work/edit" "$work/main.ts"
check body
cmp "$work/original.ids" "$work/body.ids"
echo "PASS stable symbols, cached C and native output"
