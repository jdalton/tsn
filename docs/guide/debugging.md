# Debugging & verification

Build and run modes for finding type lies, checking the compiler's proofs, stressing the collector, and profiling compiler phases.

---

## Finding type lies at run time (`TSN_V2_TYPES`)

TypeScript types are not checked when a program runs. A wrong `as`, a `.d.ts` that does not match its library, or an API response that lacks a field shows up later, somewhere else, as a wrong value. A debug type-check build checks values against their declared types ([docs/v2-types.md](../v2-types.md)):

```bash
# stop at the first wrong value: a TypeError thrown where the value appears
TSN_V2_TYPES=debug tsn build tsconfig.json -o program
# report all of them on stderr, one line per place, and behave as without checks
TSN_V2_TYPES=report tsn build tsconfig.json -o program
TSN2_TYPES_OUT=types.txt ./program     # report builds: write the lines to a file
```

```text
TypeError: type mismatch at main.ts:12:9 (as): expected Config, got Object { port }, whose name is undefined
```

`TSN_V2_TYPES_KINDS=param,call` checks only some places:

| Name | Where the value is checked |
|---|---|
| `param`, `ctx` | parameters with an annotation; callback parameters typed by their context |
| `call`, `await` | results of calls and of `await` |
| `prop`, `elem`, `iter` | property reads, element reads, `for-of` variables (and destructuring) |
| `cap`, `mod` | variables read in a closure; module variables |
| `as`, `nonnull` | after `x as T`, `x!`, and an untyped value (`JSON.parse`) given to an annotated variable |

- **Checked:** primitive kinds, `null`/`undefined`, arrays with their elements, objects with their required properties (two levels deep), and callables.
- **Not checked:**
  - class and interface types that come only from `.d.ts` files (these only get "is an object" or "is a string");
  - generic types, `void`, and object types whose description is longer than about 900 characters;
  - accessors and Proxies (a check never runs the program's code);
  - `.js` files, files with type errors, and programs without `strictNullChecks`.
- **Cost:** the checks cost time and size. Use them to find type mismatches, not to benchmark.
- **`on`, `known`, `trust`:** measurement switches only, not adopted. With `TSN_V2_TYPES` unset (off), the generated C is identical to a build without type checks.

---

## Checking the compiler's proofs

- **`TSN_V2_CHECK_PROOFS=1`** (the same as `checkproofs` in `TSN_V2_OPT`): what the compiler proved is also checked at run time. The program is compiled with `TSN2_VERIFY` (`src/compile.rs`).
- `tools/v2-try.sh` compiles its tests with these checks unless `V2_VERIFY=0` is set. It also runs every test under `TSN2_GC_STRESS=1` unless `V2_STRESS=0` is set (script header).
- **`TSN_V2_OPT`** turns optimizations on and off. `none` turns all of them off. A comma list such as `-sr,-int` or `none,+shapes` changes single ones. An unknown name is an error that lists the valid names (`src/predict.rs`, `Opts::parse`). Use it to find out whether a bug is in an optimization.
- **`TSN_V2_PREDICT_CHECK=1`** checks that incremental prediction after inlining reaches a fixpoint (`src/predict_inc.rs`).
- **`TSN_V2_COLLECT=1`** keeps going after a construct tsn does not support. It records each refusal, so that one build lists every site. In this mode no C is produced once anything was recorded (`src/collect.rs`).

---

## The garbage collector (`rt/`)

These environment variables are read by a compiled executable at run time (`rt/tsn2_gc_impl.h`, header):

| Variable | Effect |
|---|---|
| `TSN2_GC_STRESS=N` | Collect every N allocations, with a major collection every 16th time, and verify the heap. Freed memory is poisoned. |
| `TSN2_GC_VERIFY=1` | Verify the heap after each collection, without stress. |
| `TSN2_GC_STATS=1` | Print collection statistics at exit. `2` adds what was allocated, by layout. |
| `TSN2_GC_NURSERY=B` | Run a minor collection after B bytes allocated (default 16 MiB). |
| `TSN2_GC=0` | Never collect. |

---

## Compiler profiling and crash diagnostics

### Compiler phases (`TSN_PROF=1`)

`TSN_PROF=1` prints phase marks on stderr: the wall time since start, the time since the previous mark, RSS and peak RSS (`src/prof.rs`).

```bash
TSN_PROF=1 tsn build tsconfig.json
```

### Compiler crashes

A crash of the compiler is reported as `TSN9001` (internal compiler error, exit 2). Add `TSN_ICE_BT=1` to also print a Rust backtrace (`src/main.rs`):

```bash
TSN_ICE_BT=1 tsn build tsconfig.json
```
