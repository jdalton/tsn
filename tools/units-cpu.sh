#!/bin/bash
# units-cpu.sh — C compiler CPU time of many programs: one out.c each vs translation units with one shared object cache
# (docs/REPORT-libunits.md). The question it answers: how much of the gate's gcc time does content-addressed caching of units save.
#
#   tools/units-cpu.sh <out dir> <case.ts | case dir>...
#
# Each case is built like tests/run-node.sh builds it (strict, nodenext, @types/node from TSN_TYPES_NODE or the usual places; a
# directory is a multi-module program with main.ts), with `tsn build` (out.c) and `tsn build --units u`. Then, TSN_JOBS (default
# nproc) cases at a time:
#   single   gcc -O1 out.c (as the gate compiles it)
#   units    tools/cc-units.sh -O1 -j1 with one object cache for all cases (<out dir>/cache, empty at the start): cold
#   warm     the same again: every object from the cache (link + cache lookups only)
# CPU = user + sys of the compiler processes (bash `time`). Prints the totals; per case in <out dir>/cpu.tsv
# (case, single, units, warm, units compiled, units cached). Cases tsn does not build are skipped (listed in skipped.txt).
set -u
TSN=$(cd "$(dirname "$0")/.." && pwd)
OUT=$(mkdir -p "$1" && cd "$1" && pwd); shift
J=${TSN_JOBS:-$(nproc)}
TYPES=""
for c in "${TSN_TYPES_NODE:-}" "$TSN/node_modules/@types/node" "$TSN/../tsnative/pi-mono/node_modules/@types/node"; do
  [[ -n "$c" && -f "$c/index.d.ts" ]] && { TYPES=$(cd "$c" && pwd); break; }
done
[[ -n $TYPES ]] || { echo "units-cpu.sh: no @types/node (set TSN_TYPES_NODE)" >&2; exit 2; }
W=$OUT/w; rm -rf "$W" "$OUT/cache" "$OUT"/*.tsv; mkdir -p "$W/node_modules/@types" "$OUT/cache"
ln -sfn "$TYPES" "$W/node_modules/@types/node"
[[ -d "$TYPES/../../undici-types" ]] && ln -sfn "$(cd "$TYPES/../../undici-types" && pwd)" "$W/node_modules/undici-types"
export TSN W OUT
build() {
  src=$1; n=$(basename "${src%.ts}"); [[ $n = main ]] && n=$(basename "$(dirname "$src")")
  d=$W/$n; mkdir -p "$d"
  if [[ -d $src ]]; then cp "$src"/*.ts "$d"/; elif [[ $src == */main.ts ]]; then cp "$(dirname "$src")"/*.ts "$d"/; else cp "$src" "$d/main.ts"; fi
  echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "allowImportingTsExtensions": true, "noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > "$d/tsconfig.json"
  grep -q "import\.meta" "$d"/*.ts && echo '{ "type": "module" }' > "$d/package.json"
  if (cd "$d" && TSN_OUT=out.c timeout 120 "$TSN/target/release/tsn" build tsconfig.json > build.log 2>&1 && timeout 120 "$TSN/target/release/tsn" build tsconfig.json --units u >> build.log 2>&1); then echo "$n"; else echo "$n" >> "$OUT/skipped.txt"; fi
}
# cpu <log> <command...>: CPU seconds of the command (its output goes to <log>)
cpu() { local TIMEFORMAT='%U %S' log=$1; shift; { time "$@" > "$log" 2>&1; } 2>&1 | awk '{ printf "%.2f", $1 + $2 }'; }
single() { d=$W/$1; echo "$1	$(cpu "$d/cc1.log" gcc -O1 -w -I"$TSN/rt" "$d/out.c" -o "$d/p1" $("$TSN/tools/rt-libs.sh" "$d/out.c") -lm -DTSN_USE_ZLIB -lz)"; }
units() {
  d=$W/$1; t=$(cpu "$d/cc2.log" env TSN_CC_CACHE="$OUT/cache" "$TSN/tools/cc-units.sh" "$d/u" "$d/p2" -O1 -j1 -DTSN_USE_ZLIB -lz)
  s=$(grep '^cc-units:' "$d/cc2.log" | tail -1)
  w=$(cpu "$d/cc3.log" env TSN_CC_CACHE="$OUT/cache" "$TSN/tools/cc-units.sh" "$d/u" "$d/p2" -O1 -j1 -DTSN_USE_ZLIB -lz)
  echo "$1	$t	$w	$s"
}
export -f build cpu single units
printf '%s\n' "$@" | xargs -P "$J" -I{} bash -c 'build "$1"' _ {} > "$OUT/built.txt"
# the precompiled prelude is built once, by the first program (outside the timings)
first=$(head -1 "$OUT/built.txt"); [[ -n $first ]] && TSN_CC_CACHE="$OUT/cache" "$TSN/tools/cc-units.sh" "$W/$first/u" "$W/$first/p0" -O1 -j1 --no-cache -DTSN_USE_ZLIB -lz > /dev/null 2>&1
rm -rf "$OUT/cache"/[0-9a-f][0-9a-f]
xargs -P "$J" -I{} bash -c 'single "$1"' _ {} < "$OUT/built.txt" | sort > "$OUT/single.tsv"
xargs -P "$J" -I{} bash -c 'units "$1"' _ {} < "$OUT/built.txt" | sort > "$OUT/units.tsv"
join -t'	' "$OUT/single.tsv" "$OUT/units.tsv" > "$OUT/cpu.tsv"
awk -F'\t' '{ s += $2; u += $3; w += $4; x = $5; if (sub(/.* units, /, "", x)) { split(x, a, " "); c += a[1]; k += a[3] } n++ }
  END { printf "programs %d (skipped %d)\ngcc CPU s: single out.c %.1f | units, one shared cache, cold %.1f (units compiled %d, from cache %d) | warm %.1f\n", n, skipped, s, u, c, k, w }' skipped="$(wc -l < "$OUT/skipped.txt" 2>/dev/null || echo 0)" "$OUT/cpu.tsv"
