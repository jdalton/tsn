#!/bin/bash
# Static-reflection performance: tsn (gcc -O2) vs Node + typebox 1.3.27. Usage: bash bench/reflect/run.sh <directory containing the typebox package>
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); TSN=$(cd $HERE/../.. && pwd)
TB=$(cd ${1:?要给 typebox 包所在目录} && pwd)
D=$TSN/bench/build/reflect; rm -rf $D; mkdir -p $D
cp $HERE/main.ts $HERE/data.ts $D/
# timing uses node:perf_hooks; type checking needs @types/node ($TSN_TYPES_NODE, or the copy in tsnative/pi-mono)
TYPES=${TSN_TYPES_NODE:-$TSN/../tsnative/pi-mono/node_modules/@types/node}
mkdir -p $D/node_modules/@types; ln -sfn "$(cd $TYPES && pwd)" $D/node_modules/@types/node
[[ -d "$TYPES/../../undici-types" ]] && ln -sfn "$(cd "$TYPES/../../undici-types" && pwd)" $D/node_modules/undici-types
echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "allowImportingTsExtensions": true, "noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > $D/tsconfig.json
(cd $D && TSN_OUT=out.c ${TSN_BIN:-$TSN/target/release/tsn} build tsconfig.json > build.log 2>&1) || { cat $D/build.log; exit 1; }
gcc -O2 -w -ffp-contract=off -I$TSN/rt $D/out.c -o $D/prog -lm
echo "== tsn（gcc $(gcc -dumpversion) -O2）"; $D/prog
echo "== Node $(node --version) + typebox 1.3.27"; (cd $HERE && node --experimental-strip-types --no-warnings node.mjs $TB)
