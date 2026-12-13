# Compatibility evidence: Node's own tests and test262

Two mechanical, reproducible measurements of how much existing JavaScript test code tsn compiles and runs correctly.
Results: `results/node-tests.{json,md}` and `results/test262.{json,md}`.

```
bench/compare/compat/run.sh [node|test262|all]      # local (JOBS=2 by default; NODE_BIN = Node used as control)
bench/compare/compat/remote.sh [node|test262|all]   # same on the remote machine tsn-compat (JOBS=12, Node v24.22.2), then suspend
python3 bench/compare/compat/report.py [node] [test262]   # re-render results/ from work/<suite>/raw.json
```

Downloads go to `.cache/` and per-test work directories to `work/` (both gitignored): the Node v24.22.2 source tarball
(sha256-checked; only `test/{parallel,common,fixtures}` are extracted) and test262 at a pinned commit (`run.sh`).

## Common rules

- tsn needs a passing type check. Both suites use a non-strict tsconfig, which tsn accepts (it type-checks with the project's
  options and generates code from a strictNullChecks program, see `src/strictnull.rs`):
  `{"strict": false, "noImplicitAny": false, "target": "esnext", "module": "nodenext", "noEmit": true, "types": ["node"]}`
  (+ `allowImportingTsExtensions` for the Node tests). No `@ts-nocheck` / `@ts-ignore` is added anywhere.
- Control: each translated file is first run with `node --experimental-strip-types`. If it fails there (or skips itself), it is
  *excluded*: the translation or the environment is at fault, not tsn.
- tsn build → gcc (`-O2 -w -fno-strict-aliasing -ffp-contract=off`, plus `tools/rt-libs.sh`) → run (60 s timeout).
  Classification: **pass** (exit 0 and stdout byte-identical to Node's), **fail** (wrong stdout, non-zero exit, crash, timeout,
  or a runtime "not supported yet" abort), **cc_error** (generated C does not compile), **tsn_crash**, **unsupported_typecheck**
  (tsn: "类型检查没通过" = type check failed), **unsupported_explicit** (type check passed, the code generator refused with a
  message, usually "还不支持" = "not supported yet").
- Diagnostic (informational, never counted as pass): every tested non-passing test is rebuilt with `TSN_NO_TYPECHECK=1`
  (Node tests: also with the "relaxed" shim, below) to show the next blocker.

## (b) Node test/parallel subset (`node-tests.py`)

Selection: every `test/parallel/test-*.js` whose name matches a module prefix in `MODULES` (buffer, events = event-emitter/events,
path, url = url/whatwg-url, util, string_decoder, stream = stream/stream2/stream3, querystring, os, assert, crypto-hash, fs).

Mechanical translation (`translate()`), test body otherwise unchanged:
- top-level `const x = require('m')` → `import x from 'm'`; `const {a, b: c} = require('m')` → `import {a, b as c} from 'm'`;
  `const x = require('m').p` → `import {p as x} from 'm'`; bare `require('m')` → `import 'm'`; `require('m')` inside an
  expression → a hoisted `import __tsn_req_m from 'm'` and the identifier.
- `../common`, `../common/tmpdir`, `../common/fixtures` → the TypeScript shims in `shim/common/` (ports of Node's helpers).
- `__filename` / `__dirname` → a preamble computing them from `import.meta.url`. The file is ESM (`package.json` `"type": "module"`).
- Not translatable (recorded with the reason, never hand-edited): `// Flags:` other than `--no-warnings`, `internal/*` modules,
  other `test/common` helpers, a `common.X` the shim lacks, `require` used any other way, `module` / `exports`.

Shim deviations from Node's `test/common` (all also run under the Node control, so they cannot create false passes):
`mustNotCall` does not report the call site; `mustNotMutateObjectDeep` returns its argument (no Proxy); tmpdir lives in
`<cwd>/.tmp.0` and is removed without `maxRetries`/`chdir`; a few internal `assert.x(...)` calls are written as comparisons or
named imports because tsn lacks those forms (only failure messages differ); the mustCall wrapper's function name is computed lazily.
mustCall checks call counts in a `process.on('exit')` listener exactly like the original; tsn does not implement the `exit`
event yet, so the diagnostic run uses a "relaxed" shim (`VERIFY_AT_EXIT = false`: counts not verified).

## (c) test262 sample (`test262.py`)

Groups: the directories listed in `GROUPS` (58 `language/expressions/*`, 23 `language/statements/*`, and `built-ins/{Array,
String,Map,Set,JSON,Math,Number}` with all subdirectories). Static filters (counted per group in the JSON): negative tests;
flags `module`, `raw`, `noStrict`, `CanBlockIs*`; features in `SKIP_FEATURES` (host hooks, agents, proposals); uses of `$262`;
`includes` other than `compareArray.js` / `doneprintHandle.js`. Sampling: per group, the remaining files sorted by path, every
k-th starting with the first, k = ceil(remaining / 40).

Each test = `'use strict';` + `shim262/harness.ts` (TypeScript port of `assert.js` + `sta.js`: `Test262Error` as a class,
`assert.*` as expando properties of the `assert` function; same messages except noted corner cases) [+ `doneprintHandle.ts` for
`async` tests] + the test file unchanged, as one script. Async tests pass when stdout matches Node's (`Test262:AsyncTestComplete`).
