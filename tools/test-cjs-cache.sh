#!/usr/bin/env bash
# Node 24 differential for CommonJS cache reads, plus explicit unsupported paths.
set -euo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
mkdir n
echo '{}' > package.json

cat > main.cjs <<'JS'
const self = require.cache[__filename];
const f = require.resolve('./n/child');
console.log("entry", self === module, self.id, self.loaded, self.filename === __filename, require.cache[f], require.cache['./n/child.js']);
module.exports = { v: 32 };
const x = require('./n/child');
console.log('child', x.obj === require.cache[f], require.cache[f].loaded, require.cache[f].exports === x, self.exports === module.exports);
let count = 0;
const key = { toString() { count++; return f; } };
console.log("key", require.cache[key] === x.obj, count, require.cache[Symbol()] === undefined);
require.cache[f].exports = { v: 44 };
console.log('replaced', require('./n/child.js').v, require.cache[f]?.exports.v);
console.log("builtin", require.cache['node:path'], require.cache['path'], require.cache['__proto__'], require.cache['constructor']);
function local(require) { return require.cache[f]; }
console.log("local", local({cache:{[f]:16}}));
const m = require('./n/rebind.cjs');
console.log("module local", m.v, require('./n/rebind.cjs').v, require.cache[require.resolve('./n/rebind.cjs')].exports === m);
try { require('./n/fail.cjs'); } catch (e) { console.log('throw', e.message, require.cache[require.resolve('./n/fail.cjs')]); }
JS
cat > n/child.js <<'JS'
const root = require.resolve("../main.cjs");
console.log('cycle', require('../main.cjs').v, require.cache[root].loaded, require.cache[__filename] === module, require.cache[__filename].loaded);
exports.obj = module;
JS
cat > n/rebind.cjs <<'JS'
module.exports = {v: 77};
module = {exports: {v: 99}};
JS
cat > n/fail.cjs <<'JS'
exports.partial = true;
throw new Error('init failed');
JS
cat > main.mjs <<'JS'
import child from './n/probe.cjs';
console.log('esm', child());
JS
cat > n/probe.cjs <<'JS'
const m = require.cache[__filename];
module.exports = () => m.loaded && m === module && m.exports === module.exports;
JS
for x in main.cjs main.mjs; do
    echo "$x"
    node "$x" > expected
    cat expected
    tsn check "$x"
    tsn build --cc-flag -ffp-contract=off "$x" -o test.bin
    ./test.bin > actual
    diff -u expected actual
    TSN2_GC_STRESS=1 ./test.bin > actual
    diff -u expected actual
done

cat > guard.cjs <<'JS'
const old = require.cache[__filename];
function guard(fn) {
  try { fn(); console.log("missed"); }
  catch(e) { console.log(e.code); }
}
guard(() => { delete require.cache[__filename]; });
guard(() => { require.cache = {}; });
guard(() => { delete require.cache; });
guard(() => { Object.values(require.cache); });
guard(() => { require.cache[__filename] = {}; });
guard(() => { require.cache[__filename]++; });
guard(() => { const c = require.cache; delete c[__filename]; });
guard(() => { Object.defineProperty(require.cache, __filename, { value: {} }); });
guard(() => { require('./n/alias.cjs'); });
const other = require('node:module').createRequire(__filename);
guard(() => { other.cache[__filename] = { exports: 8 }; });
guard(() => { delete other.cache[__filename]; });
guard(() => { console.log(require.cache[__dirname + '/data.json']); });
try { require('./n/fail.cjs'); } catch {}
guard(() => { require('./n/fail.cjs'); });
console.log('intact', require.cache[__filename] === old, require.cache[require.resolve('./n/fail.cjs')]);
JS
echo 'const r = require; module.exports = r.cache[__filename];' > n/alias.cjs
for expr in 'Object.values(require.cache)' 'delete require.cache[k]' 'require.cache[k] = {}' 'delete require.cache' 'require.cache = {}'; do
    echo "function unused(k) { $expr; }" > unsupported.cjs
    status=0
    tsn check --format json unsupported.cjs > result.json || status=$?
    test "$status" = 1
    grep -q TSN2099 result.json
    grep -q require.cache result.json
    echo "check caught $expr"
done
tsn build --cc-flag -ffp-contract=off guard.cjs -o guard.bin
./guard.bin | tee actual
for i in {1..13}; do echo ERR_TSN_UNSUPPORTED; done > expected
echo "intact true undefined" >> expected
diff -u expected actual
echo 'PASS CommonJS cache'
