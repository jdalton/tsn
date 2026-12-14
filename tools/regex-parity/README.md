# One-byte regex compiler parity

Run from the repository root with Node 24, Cargo (edition 2024), and a built
stage0 with its matching runtime. The harness uses the root TypeScript install
for strict checking and AST-based fixture discovery.

```sh
npm install --no-save --no-package-lock typescript@5.9.3 @types/node@24.19.4
export STAGE0="$PWD/target/release/tsn" TSN_HOME="$HOME/.tsn" TSN_LIB="$PWD/lib"
node tools/regex-parity/check.mjs
```

For additional patterns, pass TypeScript source files as arguments. For example,
the existing fuzz generator supplies nested groups and backtracking cases.

```sh
mkdir -p target
python3 tools/v2-refuzz.py 73 2000 0 > target/regex-fuzz.ts
node tools/regex-parity/check.mjs target/regex-fuzz.ts
```

## Boundary

`compileRegex8(hash, pattern, flags)` in `compiler/ts/regex_c.ts` returns the
guarded character tables and one C function named `rx8_<hash>`, plus the capture
count including group zero and ordered name/index pairs. This targets
`regex_c::compile(hash, pattern, flags, false, false)` with
`TSN_V2_REGEX_C16=0`. The caller supplies the C symbol suffix. The harness
uses a stable 16-digit hex suffix for each pattern and flag pair.

* `regex_parse.ts` parses ECMAScript literals, classes, escapes, assertions,
  alternation, captures, named and numeric backreferences, and greedy and
  lazy quantifiers. It handles `i m s u y` and accepts `g d`, which affect
  runtime behavior outside the matcher. Like Rust, this compilation step
  assumes earlier flag validation and accepts repeated recognized flags.
  It folds ranges before projecting them to bytes, including the case
  equivalents above Latin-1 that affect one-byte subjects.
* `regex_tree.ts` normalizes the tree, factors adjacent alternatives and
  computes lengths, initial characters, prefixes, and what can follow a match.
* `regex_c.ts` emits forward and backward matching, capture rollback, loop
  state, search and literal fast paths, and sorted bitmap tables. Its buffers
  are ordinary TypeScript strings. The prototype has no performance target.

A `fallback` result has no C. The caller must retain the existing Rust/runtime
path for that pattern. The reasons are

* `parse` for invalid or unsupported syntax, including `v`, Unicode property
  escapes in Unicode mode, duplicate names, inline modifiers, unresolved
  references, and the parser's nesting, capture and repetition limits.
* `size` when the matcher function alone exceeds Rust's 24 KiB limit.
* `input` for the prototype's own limits. It accepts up to 1,024 UTF-16
  code units of pattern text and a nonempty ASCII alphanumeric or underscore
  suffix. The input bound limits work before the C size check.

Two-byte matchers, heat policy, MIR discovery, descriptors, program-level
tables and compile-time matching in `re_eval.rs` stay in Rust. This code is
standalone and the production compiler does not dispatch to it.

## What the gate compares

The script collects unique regex literals and direct `RegExp` calls and
constructors with static string arguments in top-level `tests/v2/*.ts`.
It also checks an explicit flag matrix, malformed patterns, unsupported
features and size boundaries. It never executes the source fixtures.

A temporary Cargo project uses the working tree's `src/regex_parse.rs` and
`src/regex_c.rs` with the locked `rustc-hash` version. It omits the unrelated
MIR constructor and final program table, and appends `probe.rs` inside the
module to call its private `compile`. The script fails if it cannot locate
those source boundaries. The same strict TypeScript runner executes under
Node 24 and as a fresh stage0-built native binary. Both output streams must
equal Rust byte for byte, including capture metadata, C whitespace, and
fallback classifications. The printed SHA-256 covers only the concatenated
C fragments. The runner separately checks invalid symbols, lone UTF-16
surrogates and the extra input bound on both TypeScript hosts.

This checks emitted bytes. It does not link or execute the generated matchers,
run the full v2 suite, or exercise the production regex runtime.
