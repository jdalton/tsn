# tsn benchmarks

The same set of programs is run with **tsn** (compiled to C then `gcc -O2`), **Node** (`node --experimental-strip-types`),
and **Go** (`go build` default optimizations), comparing time, peak memory, and executable size, and picking out the items where tsn lags the most.

Results are in [`RESULTS.md`](RESULTS.md); machine-readable numbers are in [`results.json`](results.json).

## Running

```bash
bench/run.sh                       # run all 15 benchmarks, each 5 times taking the fastest
bench/run.sh --only fib,sieve      # run only a few
bench/run.sh --runs 3              # run fewer times
bench/run.sh --compare old.json    # after the run, compare each item against last time's results.json by percentage
```

After running it rewrites `RESULTS.md` and `results.json` (with `--compare` it adds a "compared to last time" section).
Intermediate artifacts are in `build/<benchmark-name>/`: `out.c`, `prog` (tsn), `gopro` (Go), the compile log, and `result.json`.

## Layout

```
bench/
  run.sh              entry: compile + measure + produce the report
  tools/harness.py    measure (fastest time, peak RSS, byte-for-byte output) and write the report
  tools/go/           the Go distribution downloaded here (not installed into a system dir)
  notes/<name>.md     each benchmark's "after looking at out.c" judgment, written into RESULTS.md
  <name>/main.ts      the benchmark program, shared by tsn and Node
  <name>/main.go      the Go version doing exactly the same thing
  <name>/tsconfig.json
```

## Conventions per benchmark

- `main.ts` and `main.go` have exactly the same algorithm, data size, and output.
- Checksums use only integers (`console.log` / `fmt.Println` both print integers or booleans), avoiding inconsistencies in third-party float printing formats.
- Runs in 0.2–2 s under Node; sizes are hard-coded in the source and changed on both sides in sync.
- Each uses only the most ordinary idiom of its language: no algorithm changed to accommodate one side, no higher optimization flags.

## How the tsn side compiles

Each benchmark directory has a `tsconfig.json` (`strict`, `target: es2022`, `module: nodenext`, `files: ["main.ts"]`), then:

```bash
TSN_OUT=out.c ./target/release/tsn build tsconfig.json
tools/v2-rtpgo-cc.sh out.c prog
```

tsn is still in development and supports only part of TypeScript (classes, union types, generics, Map/Set, exceptions, destructuring, spread,
async, import are unsupported). When it hits a construct that won't compile, `run.sh` doesn't abort the whole round; the table marks it "not supported yet"
with the compiler's error. When writing benchmarks, unsupported constructs (e.g. `Array.prototype.pop`, `indexOf` on arrays of objects, bitwise `&`/`<<`)
were already replaced with supported equivalents, without bypassing the compiler.

## Go toolchain

`run.sh` uses the Go in `bench/tools/go`; caches are also in `bench/tools/`, not touching system or home directories. To re-download:

```bash
cd bench/tools
curl -sSL -o go.tar.gz https://go.dev/dl/go1.27.4.linux-amd64.tar.gz
tar -xzf go.tar.gz && rm go.tar.gz
```

(version taken from the latest linux-amd64 stable on https://go.dev/dl/; this machine was originally empty, this is what was downloaded then.)

## Measurement

- Time: whole-process wall clock (`fork`+`exec` to exit), each benchmark run 5 times taking the fastest, including process startup overhead.
- Memory: `ru_maxrss` (peak RSS) reported by `tsnative/gc/rss.py`; this machine has no `/usr/bin/time` or `perf`.
- Output consistency: the three parties' stdout compared byte-for-byte.
