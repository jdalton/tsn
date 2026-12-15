#!/usr/bin/env bash
# A package may publish declarations alongside JS files, directory entries
# or nested CommonJS packages. Only the implementation belongs in the graph.
set -euo pipefail
compiler=$(realpath "$(command -v "${1:-tsn}")")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
export TSN_NO_TELEMETRY=1 TSN_CACHE_DIR=$work/cache
unset TSN_NO_TYPECHECK

pkg=node_modules/@scope/lib
mkdir -p "$pkg"/{util,feature} node_modules/old/nested node_modules/sealed
echo '{"name":"@scope/lib","main":"index.js"}' >"$pkg/package.json"
echo 'throw Error("wrong package root")' >"$pkg/index.js"
echo 'exports.value = 11' >"$pkg/util.js"
echo 'export declare const value: number' >"$pkg/util.d.ts"
echo 'throw Error("file must precede directory")' >"$pkg/util/index.js"
echo 'exports.two = 22' >"$pkg/feature/index.js"
echo 'export declare const two: number' >"$pkg/feature/index.d.ts"
echo '{"name":"old"}' >node_modules/old/package.json
echo '{"main":"./impl.cjs","types":"./index.d.ts"}' >node_modules/old/nested/package.json
echo 'exports.three = 33' >node_modules/old/nested/impl.cjs
echo 'export declare const three: number' >node_modules/old/nested/index.d.ts
echo 'export { two } from "@scope/lib/feature"' >barrel.ts
cat >main.ts <<'TS'
import { value } from "@scope/lib/util";
import { two } from "./barrel";
import { three } from "old/nested";
console.log(value, two, three);
TS
echo '11 22 33' >expected
for mode in 'commonjs node10' 'node16 node16' 'nodenext nodenext' 'esnext bundler'; do
    read -r kind resolution <<<"$mode"
    cat >tsconfig.json <<JSON
{"compilerOptions":{"module":"$kind","moduleResolution":"$resolution","target":"es2022",
"experimentalDecorators":true,"strict":true,"noEmit":true},"files":["main.ts"]}
JSON
    "$compiler" check main.ts
    echo "PASS check $mode"
done
for backend in forge c; do
    flags=()
    if [[ $backend == c ]]; then flags+=(--release); fi
    "$compiler" build --backend "$backend" "${flags[@]}" --no-cache --cc-flag -ffp-contract=off main.ts -o app
    ./app >result
    diff -u expected result
    echo "PASS $backend static subpaths"
done

# Even a single module can both import a subpath statically and ask Node
# to look up that same spelling at run time, with different outcomes.
# Leave a file-only subpath so Node rejects import() with ERR_MODULE_NOT_FOUND.
rm "$pkg/util/index.js"
rmdir "$pkg/util"
cat >>main.ts <<'TS'
import("@scope/lib/util").then(() => console.log("unexpected"), err => console.log(err.code));
TS
"$compiler" build --backend forge --no-cache --cc-flag -ffp-contract=off main.ts -o app
echo ERR_MODULE_NOT_FOUND >>expected
./app >result
diff -u expected result
echo 'PASS dynamic import stays exact'

reject() {
    local entry=$1 needle=$2
    if "$compiler" check "$entry" >diagnostic 2>&1; then
        echo "unexpectedly accepted $entry" >&2
        exit 1
    fi
    grep -Fq "$needle" diagnostic || { cat diagnostic >&2; exit 1; }
    echo "PASS rejected $entry ($needle)"
}
echo 'import { value } from "@scope/lib/util"; const bad: string = value;' >main.ts
reject main.ts TS2322
echo 'export declare const x: number' >"$pkg/ghost.d.ts"
echo 'import { x } from "@scope/lib/ghost"; console.log(x);' >main.ts
reject main.ts "Cannot find module '@scope/lib/ghost'"
echo '{"exports":{".":"./index.js"}}' >node_modules/sealed/package.json
echo 'exports.x = 1' >node_modules/sealed/private.js
echo 'import { x } from "sealed/private"; console.log(x);' >main.ts
TSN_NO_TYPECHECK=1 reject main.ts 'not defined by "exports"'
echo 'import { value } from "@scope/lib/util"; console.log(value);' >main.ts
cp main.ts main.mjs
cp main.ts main.mts
echo '{"type":"module"}' >package.json
echo '{"compilerOptions":{"module":"nodenext","moduleResolution":"nodenext","allowJs":true,"noEmit":true},"files":["main.ts"]}' >tsconfig.json
for file in main.mjs main.mts main.ts; do
    TSN_NO_TYPECHECK=1 reject "$file" "Cannot find module '@scope/lib/util'"
done
