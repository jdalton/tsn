#!/usr/bin/env bash
# Keep the TypeScript checker's local targets across legacy decorator lowering.
set -euo pipefail
compiler=$(realpath "$(command -v "${1:-tsn}")")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
export TSN_NO_TELEMETRY=1 TSN_CACHE_DIR=$work/cache
unset TSN_NO_TYPECHECK

mkdir -p alias/node_modules/service esm
cat >alias/tsconfig.json <<'JSON'
{"compilerOptions":{"module":"commonjs","target":"es2021","strict":true,"noEmit":true,
"experimentalDecorators":true,"paths":{"service":["./service.ts"]}},"files":["main.ts"]}
JSON
echo 'module.exports = { value: "npm" };' >alias/node_modules/service/index.js
echo 'import { value } from "service";' >alias/main.ts

cat >esm/tsconfig.json <<'JSON'
{"compilerOptions":{"module":"esnext","moduleResolution":"bundler","target":"es2021",
"strict":true,"noEmit":true,"experimentalDecorators":true},"files":["main.ts"]}
JSON
echo '{"type":"module"}' >esm/package.json
echo 'import { value } from "./service";' >esm/main.ts

for project in alias esm; do
  (
    cd "$project"
    echo 'export const value = "local";' >service.ts
    cat >>main.ts <<'TS'
let calls = 0;
function mark(target: object): void { calls++; }
@mark
class Controller { get() { return value; } }
console.log(new Controller().get(), calls);
TS
    "$compiler" check main.ts
    "$compiler" build --backend forge --no-cache --cc-flag -ffp-contract=off main.ts -o app
    echo 'local 1' >expected
    ./app >result
    diff -u expected result
    echo "PASS legacy decorators resolve $project to local TypeScript"
  )
done

# --watch gets its dependency list from the inner compiler, even on failure.
# Invoke that compiler directly: the outer build -o driver owns its own depfile.
cd esm
echo 'const problem: string = 42;' >>service.ts
if TSN_DEPFILE="$PWD/watch.deps" TSN_OUT="$PWD/unused.c" "$compiler" build main.ts >error 2>&1; then
  echo 'expected TS2322 in service.ts' >&2
  exit 1
fi
grep -q TS2322 error && grep -q service.ts error || { cat error; exit 1; }
grep -Fxq "$(realpath service.ts)" watch.deps || { cat watch.deps; exit 1; }
echo 'PASS legacy decorators retain the failing TypeScript dependency for --watch'
