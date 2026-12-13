#!/bin/bash
# zod performance: the same main.ts on Node + real zod 4.6.7 and compiled by tsn (gcc -O2).
#   bash bench/zod/run.sh     (needs Node 24 and @types/node like bench/reflect; zod comes from tests/cases-npm/node_modules)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); TSN=$(cd $HERE/../.. && pwd)
D=$TSN/bench/build/zod; rm -rf $D; mkdir -p $D/node_modules/@types
cp $HERE/main.ts $HERE/data.ts $D/
TYPES=${TSN_TYPES_NODE:-$TSN/../tsnative/pi-mono/node_modules/@types/node}
ln -sfn "$(cd $TYPES && pwd)" $D/node_modules/@types/node
[[ -d "$TYPES/../../undici-types" ]] && ln -sfn "$(cd "$TYPES/../../undici-types" && pwd)" $D/node_modules/undici-types
ln -sfn $TSN/tests/cases-npm/node_modules/zod $D/node_modules/zod
echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "allowImportingTsExtensions": true, "noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > $D/tsconfig.json
# tsn: module-level constant schemas compiled (src/codegen/zconst.rs), and the same program with them interpreted by the stub
(cd $D && TSN_OUT=out.c ${TSN_BIN:-$TSN/target/release/tsn} build tsconfig.json > build.log 2>&1) || { cat $D/build.log; exit 1; }
(cd $D && TSN_NO_ZOD_CONST=1 TSN_OUT=out-interp.c ${TSN_BIN:-$TSN/target/release/tsn} build tsconfig.json > build-interp.log 2>&1) || { cat $D/build-interp.log; exit 1; }
gcc -O2 -w -ffp-contract=off -I$TSN/rt $D/out.c -o $D/prog $($TSN/tools/rt-libs.sh $D/out.c) -lm
gcc -O2 -w -ffp-contract=off -I$TSN/rt $D/out-interp.c -o $D/prog-interp $($TSN/tools/rt-libs.sh $D/out-interp.c) -lm
# each contender runs in 3 processes; per line the best time (timings on a shared machine vary between processes)
best3() { for i in 1 2 3; do "$@"; done | awk '/ ms /{ split($0, a, "  +"); lab=a[1]; for (i = 1; i <= NF; i++) if ($i == "ms") t = $(i-1); if (!(lab in m) || t < m[lab]) { m[lab] = t; line[lab] = $0 }; if (!(lab in seen)) { seen[lab] = 1; order[++n] = lab } } !/ ms /{ print } END { for (i = 1; i <= n; i++) print line[order[i]] }' | awk '!/^zod compiled/ || !s++'; }
echo "== tsn, constant schemas compiled (gcc $(gcc -dumpversion) -O2)"; TSN_ZOD_STATS=1 best3 $D/prog
echo "== tsn, schemas interpreted by the stub (TSN_NO_ZOD_CONST=1)"; best3 $D/prog-interp
echo "== Node $(node --version) + zod 4.6.7"; (cd $D && best3 node --experimental-strip-types --no-warnings main.ts)
