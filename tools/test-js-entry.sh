#!/usr/bin/env bash
# Run with tsn on PATH or pass a driver, e.g. node "$PWD/compiler/ts/cli.ts" with TSN_CORE_BIN set.
set -euo pipefail
if [[ $# == 0 ]]; then set -- tsn; fi
driver=("$@")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export TSN_NO_TELEMETRY=1 TSN_CACHE_DIR="$work/cache"
cd "$work"
echo '{}' > package.json
mkdir -p app/src
echo 'console.log("JS-ENTRY")' > app/src/server.js
echo 'console.log("TS-DECOY")' > app/src/server.ts

expect() {
    local expected=$1 actual
    shift
    actual=$("$@")
    if [[ $actual != "$expected" ]]; then
        echo "Expected '$expected' from $*, got '$actual'" >&2
        exit 1
    fi
    echo "PASS $* -> $actual"
}

# A successful check alone cannot distinguish the intended program from the sibling TS file.
expect JS-ENTRY "${driver[@]}" run app/src/server.js
cat > app/tsconfig.json <<'JSON'
{"compilerOptions":{"allowJs":false},"files":["src/server.ts"],"include":["src/*.ts"]}
JSON
echo 'module.exports = 42' > app/src/value.cjs
echo 'console.log("CJS", require.main === module, require("./value.cjs"))' > app/src/main.cjs
echo 'export const value = 43' > app/src/value.mjs
echo 'import {value} from "./value.mjs"; console.log("ESM", value)' > app/src/main.mjs
for entry in app/src/server.js app/src/main.cjs app/src/main.mjs; do
    "${driver[@]}" check "$entry"
    "${driver[@]}" build "$entry" -o "$work/app.bin"
    expected=$(node "$entry")
    expect "$expected" "$work/app.bin"
done
expect TS-DECOY "${driver[@]}" run app/src/server.ts
expect TS-DECOY "${driver[@]}" run app/tsconfig.json
expect TS-DECOY "${driver[@]}" run app

# Dependency discovery used to reset checkJs on reload.
echo '{"compilerOptions":{"allowJs":true,"checkJs":true}}' > app/tsconfig.json
cat > app/src/bad.js <<'JS'
/** @type {number} */ const value = "bad";
console.log(value, require("./value.cjs"));
JS
expect_type_error() {
    local entry=$1 code=$2 file=$3 status=0
    "${driver[@]}" check --format json "$entry" > result.json || status=$?
    if [[ $status != 1 ]] || ! grep -Fq "$code" result.json || ! grep -Fq "$file" result.json; then
        cat result.json >&2
        echo "Expected $code from $file, got status $status" >&2
        exit 1
    fi
    echo "PASS $entry -> $code in $file"
}
expect_type_error app/src/bad.js TS2322 bad.js

# checkJs follows the project graph. Loading a package implementation for codegen
# must not opt the project into checking JS behind declarations or beyond its depth.
mkdir -p app/node_modules/pkg
echo '{"type":"module","main":"index.js"}' > app/node_modules/pkg/package.json
cat > app/node_modules/pkg/index.js <<'JS'
/** @type {number} */ const hidden = "bad";
export const value = 42;
JS
echo 'export declare const value: number;' > app/node_modules/pkg/index.d.ts
echo 'import {value} from "pkg"; console.log(value)' > app/src/use.js
cp app/src/use.js app/src/use.ts
echo '{"compilerOptions":{"checkJs":true,"allowJs":true,"strict":true,"module":"esnext","moduleResolution":"bundler"}}' > app/tsconfig.json
expect 42 "${driver[@]}" run app/src/use.js
expect 42 "${driver[@]}" run app/src/use.ts
cp app/node_modules/pkg/index.js app/src/local.js
echo 'import {value} from "./local.js"; console.log(value)' > app/src/importer.js
expect_type_error app/src/importer.js TS2322 local.js

rm app/node_modules/pkg/index.d.ts
expect_type_error app/src/use.js TS7016 use.js
echo '{"compilerOptions":{"checkJs":true,"allowJs":true,"noImplicitAny":false,"module":"esnext","moduleResolution":"bundler"}}' > app/tsconfig.json
expect 42 "${driver[@]}" run app/src/use.js
echo '{"compilerOptions":{"checkJs":true,"allowJs":true,"noImplicitAny":false,"module":"esnext","moduleResolution":"bundler","maxNodeModuleJsDepth":1}}' > app/tsconfig.json
expect_type_error app/src/use.js TS2322 index.js
