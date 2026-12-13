# Contributing guide

This page covers the repository layout, the test suites, the benchmarking rules and the conventions.

---

## 1. Repository layout

| Directory | Contents |
|---|---|
| `src/` | Compiler and CLI driver: front-end loading (`main.rs`), one-command driver (`driver.rs`), CommonJS/UMD rewriting (`cjs/`), diagnostics (`diag/`), HIR, MIR, whole-program prediction, proofs, contracts, LIR, and C emission |
| `rt/` | C runtime: unified object model, generational mark-region collector, built-ins, runtime unit (`tsn2_rt.c`), shipped PGO profiles (`rt/prof/`), shared math/table headers (`tsn_fdlibm.h`, `tsn_dtoa.h`, …), and `rt/third_party/` (`libregexp`, `llhttp`) |
| `lib/` | Built-in standard library in TypeScript (`lib/js`, `lib/node`) |
| `icu/`, `net/` | Optional static library crates for `Intl` (ICU4X) and `fetch` / TLS / SQLite |
| `tests/v2/` | Core Node-parity and runtime test suite (`.ts` programs, multi-file npm directory tests, and `tests/v2/rt/*.c` C runtime unit tests) |
| `tests/cases*` | Extended Node-parity corpus (`cases`, `cases-multi`, `cases-async`, `cases-node`, `cases-reject`, `cases-npm`, `cases-net`, …) |
| `bench/` | Algorithmic benchmarks (`bench/<name>/`), cross-toolchain comparison suite (`bench/compare/`), PGO training workloads (`bench/train/`), and published results (`bench/results/`) |
| `tools/` | Test runners, linkage and invariant checks, runtime PGO driver (`v2-rtpgo-cc.sh`, `v2-libs.sh`), and A/B benchmark scripts |
| `docs/` | User guide (`guide/`), language semantics (`language/`), architecture (`architecture/`), diagnostic catalog (`unsupported.md`), and design records |

---

## 2. Tests

### 2.1 Running the test suite (`tools/v2-try.sh`)

`tools/v2-try.sh` compiles `tests/v2/*.ts` (or specific tests passed on the command line) and compares each program's output against Node:

```bash
tools/v2-try.sh                                      # all of tests/v2
KEEP_C=1 tools/v2-try.sh tests/v2/v2_num_06_pow.ts   # print the generated C on failure
RTPGO=1 V2_VERIFY=0 tools/v2-try.sh                  # compile as `tsn run` does (prebuilt runtime unit)
```

By default the C is compiled with `-DTSN2_VERIFY` (turned off by `V2_VERIFY=0`), and every program also runs under `TSN2_GC_STRESS=1` (turned off by `V2_STRESS=0`).

Before running any tests, `tools/v2-try.sh` checks three runtime invariants:

1. Outside `rt/tsn2_arr.h`, no code touches array storage directly (`->el`).
2. Every `declare function __tsn2_*` in `lib/` has a definition in `rt/`.
3. File-scope functions and state in `rt/tsn2*.h` headers use `TSN2_FN` / `TSN2_VAR`, not plain `static` (`python3 tools/v2-rt-linkage.py --check`).

### 2.2 Full regression gate (`tools/v2-gate.sh`)

`tools/v2-gate.sh` runs the full verification suite:

- **Corpus and tests:** the whole `tests/cases*` corpus and `tests/v2`. Every listed passing program and every new test must pass.
- **Second mode:** `--extra-opt` (default `eager,checkproofs`), running `tests/v2` in full and a 10% sample of the corpus.
- **Profiles:** a `release`-profile `tsn` must emit byte-identical C to the `gate`-profile `tsn` (`tools/v2-samec.sh`).
- **Determinism:** every `tests/v2` program is compiled repeatedly and with a relocated `TSN_LIB` directory, and must produce byte-identical C (`tools/v2-detc.sh`).

```bash
tools/v2-gate.sh
tools/v2-gate.sh --no-build    # use the existing target/release/tsn binary
```

### 2.3 Diagnostic catalog

Every `TSNxxxx` diagnostic code documented in [docs/unsupported.md](../unsupported.md) (`## TSNxxxx — title`) is compiled directly into `tsn` (`src/diag/catalog.rs`) and served by `tsn explain`:

```bash
./target/release/tsn explain --list
./target/release/tsn explain TSN2001
```

---

## 3. Benchmarking rules

These rules are implemented by `tools/v2-libbench.sh` and `tools/v2-libab.sh`:

1. **Correct output first.** Node is the reference.
   - A program whose stdout differs from Node's in any byte is marked **incorrect** (`DIFF`) and not timed.
   - A non-zero exit is **crashed**. A toolchain that refuses the program is **unsupported**.
   - `tools/v2-libbench.sh` refuses to produce a table unless every library tree matches the recorded upstream source (`python3 tools/libs-pristine.py check`).
2. **Whole-process wall time.** Benchmarks measure whole-process wall time (including start-up and JIT warm-up, as a CLI user sees it), CPU time (user + sys), and peak RSS (`ru_maxrss`). `tools/v2-libbench.sh` and `tools/v2-libab.sh` report the best of `RUNS` runs, with `tools/v2-libab.sh` alternating A and B.
3. **Geometric means.** The library table's summary is the geometric mean of the per-program ratios (`geomean tsn/node …, tsn/bun …`).
4. **Exclusive benchmark lock.** Timing runs take `/tmp/tsn-bench.lock` (`flock`) so measurements never overlap.

```bash
tools/v2-libab.sh --snap /tmp/tsn-base      # snapshot this checkout's compiler, rt/ and lib/ as baseline A
A=/tmp/tsn-base tools/v2-libab.sh           # A (baseline) against this checkout across all libraries
A=/tmp/tsn-base RUNS=7 tools/v2-libab.sh valibot colord
tools/v2-libbench.sh                        # full 41-program library table against Node and Bun
```

---

## 4. Conventions

- **Semantics:**
  - A deliberate difference from Node goes into [docs/deviations.md](../deviations.md), with the switch that restores Node's behavior.
  - An accepted known difference goes into [docs/known-differences.md](../known-differences.md), with the rationale.
  - A deliberately unsupported construct goes into [docs/unsupported.md](../unsupported.md), with its `TSN1xxx` code.
  - Per `known-differences.md`, "a difference not listed is a bug". The [Language & Semantics](../language/README.md) page explains these entries.
- **Tests:** every fix comes with a minimal Node-parity test under `tests/v2/v2_<area>_<nn>_<slug>.ts` (for example `tests/v2/v2_num_06_pow.ts`).
