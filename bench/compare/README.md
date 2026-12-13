# bench/compare — reproducible comparison of tsn against other TypeScript/JavaScript toolchains

One command regenerates every number:

```bash
export TSN_TYPES_NODE=<root>/tsn/node_modules/@types/node     # @types/node v24
tools/remote-build.sh --all                                    # target/release/tsn + libtsn_icu.a/libtsn_net.a, built remotely
bench/compare/run.sh                                           # everything (about 2 h; see --fetch below)
bench/compare/run.sh --groups algo --runs 3                    # a quick partial run
bench/compare/run.sh --only lib-uuid,http-hello --label try1   # selected workloads
```

Output: `bench/compare/results/<label>.json` (raw, every sample statistic) and `results/<label>.md` (tables);
`results/latest.*` is a copy of the last run. Several partial runs can be merged:
`python3 bench/compare/report.py results/a.json results/b.json > results/merged.md` (later files win per workload);
`report.py --merge out.json a.json b.json` writes the merged JSON.

Nothing is compiled on the local machine (it is shared): `prepare.py` only collects sources, the tsn binary and the runtime
into a package; the remote runner builds tsn's two executables and every other contender on the benchmark machine.
Long runs outlive a local session: if `run.sh` is interrupted, the remote run continues; `run.sh --label <label> --fetch`
waits for it and fetches the results. `--rerun` re-executes a package already on the machine with refreshed runner files.

## How it works

| step | where | file |
|---|---|---|
| collect sources, the tsn binary, rt/, lib/, Go sources into a package, upload | local → remote | `prepare.py`, `run.sh`, `ib.py` |
| install pinned contenders (idempotent; inside the machine-wide run lock) | remote | `remote/setup.sh` |
| compile every workload with tsn → `out.c` → `tsn-malloc` (gcc 14 -O2) and `tsn-gc` (tools/cc-gc.sh: zig cc 0.17.1, thin LTO, Whippet GC) | remote | `remote/runner.py` |
| build each other contender, verify stdout == Node's byte for byte, time | remote | `remote/runner.py` |
| tables | local | `report.py` |

- **Machine**: dedicated 16 vCPU AMD EPYC, 32 GiB, Debian 13 Linux x86-64 benchmark host,
  used for nothing else; `run.sh` suspends it at the end. The API key is read from a file by `ib.py` and never printed.
- **Correctness first**: Node 24 runs first and is the reference. Every other contender runs once untimed; if its stdout differs
  from Node's in any byte it is marked **incorrect** (first differing line kept in the JSON) and not timed. A non-zero exit is **crashed**.
  A toolchain that refuses the program is **unsupported** (its message is kept). AssemblyScript is **not comparable** when the
  unmodified program is outside its language subset (we never hand-port).
- **Timing**: 1 untimed warm-up, then `--runs` (default 10) runs per contender, interleaved round-robin so that drift hits every
  contender equally; each process pinned with `taskset -c 2-5` (4 cores: JIT and GC helper threads of the JS engines get room;
  single-threaded programs are unaffected). Wall time of the whole process (includes startup and JIT warm-up, as a CLI user sees it),
  CPU time (user+sys, includes helper threads) and peak RSS (`ru_maxrss`). Reported: median, min, max, mean, stdev, CV.
- **Startup** (`startup-hello`): also measured cold: `drop_caches` before every run.
- **HTTP** (`http-hello`): server pinned to CPU 2, `wrk -t4 -c64 --latency` pinned to CPUs 8–15, two modes (keep-alive; `Connection: close`),
  `--http-runs` × `--http-secs` per mode after a 2 s warm-up; req/s, p50, p99 latency, peak RSS (VmHWM) of the server.
  Then a constant offered load with oha (`-c64 -q 20000 --latency-correction`, 5 × 10 s, keep-alive): latency measured from each request's intended send
  time, i.e. without coordinated omission (wrk's closed-loop p99 understates tail latency of a server that stalls).
  Correctness: status line and (de-chunked) body for a keep-alive and a close request must equal Node's.

## Contenders (pinned in `remote/setup.sh`)

| id | what | how it runs a workload |
|---|---|---|
| node | Node 24.22.2 (V8), type stripping | `node --experimental-strip-types main.ts`; libraries: `node bundle.mjs` |
| bun | Bun 1.4.5 (JSC) | `bun run main.ts`; libraries: `bun run bundle.mjs` |
| deno | Deno 2.9.8 (V8) | `deno run -A --quiet main.ts`; libraries: the bundle |
| tsn-malloc | tsn, no collector (never frees: a batch-program build) | `gcc -O2 -w -fno-strict-aliasing -ffp-contract=off out.c` on the machine |
| tsn-gc | tsn + Whippet GC (the build to use for anything long-running) | `tools/cc-gc.sh out.c` on the machine |
| bun-aot | `bun compile` (AOT, canary build, revision pinned+checked) | `bun compile <TS entry> --outfile x` |
| scriptc | Vercel scriptc 0.5.0 (TS → LLVM) | `scriptc build <TS entry> -o x` (default `--optimization release`) |
| go | Go 1.27.4 (native reference, where a `main.go` exists) | `go build` |
| porffor | Porffor 0.0.0-alpha.27 (AOT JS → C → clang) | `porf native <entry or iife bundle> -o x` |
| shermes | Static Hermes (static_h branch, commit in `tools/hermes/commit`) | `shermes -O [-transform-ts] -o x` (untyped mode) |
| asc | AssemblyScript 0.28.21 | `asc main.ts -O3`, only if the unmodified program compiles |

Libraries: the three JS runtimes run the **same** single-file ESM bundle (`bun build --target=node --format=esm`, not minified),
because several library sources use extension-less imports that Node's type stripping cannot resolve; the AOT JS compilers
(Porffor, Static Hermes) get an IIFE bundle; the TypeScript compilers (tsn, bun-aot, scriptc) get the original TS sources.

## Recipe: add a contender

1. `remote/setup.sh`: add a pinned version variable, an idempotent install block under `$T/<tool>` (skip if the binary exists),
   and one `echo "<id> <version>"` line in the versions block.
2. `remote/runner.py`:
   - add the tool path constant next to the others and the id to `ALL` (order = column order);
   - add a branch in `prepare(c, w, wd)`: build if needed (`sh([...], cwd=src, timeout=...)`), return `([argv...], None)` on success,
     or `(None, {"status": "unsupported", "msg": tail(out + err)})` when the toolchain refuses the program. Use `w["entry"]` (TS entry,
     relative to `src/`), `w.get("bundle")` (ESM bundle, libraries only) or `js_for_aot(w, wd)` (IIFE bundle / entry) as input.
     The workload's arguments are appended by the runner; the cwd is `src/`.
   - if it cannot run the HTTP server, do nothing: `http-hello` lists its contenders explicitly in `prepare.py`
     (`contenders=[...]`); add the id there if it can.
3. `report.py`: add the id to `ORDER`.
4. Smoke test: `bench/compare/run.sh --contenders node,<id> --groups algo --runs 1 --label try-<id> --no-suspend`, then read
   `results/try-<id>.md` (failures are listed at the end). Then the full run. Document version and flags in the table above.

## Recipe: add a library workload

1. The library must already compile with tsn and match Node (see tests/libs.txt and the library's REPORT-tsn.md); its source tree
   lives outside the repo under `<root>/tsnative/...` (or `<root>/<dir>`).
2. Create `libs/<name>/bench.ts`: imports the library **by relative path into its unmodified sources** (as main.ts does), exercises
   its main API in a loop for about 1 s under Node, prints **only deterministic results** to stdout (counts, checksums; integers and
   strings; no timings, no floats printed with many digits, no object dumps) and, optionally, phase timings to stderr.
   No randomness or dates unless seeded/fixed. Check: `node --experimental-strip-types bench.ts` (from inside the library dir) twice
   gives identical stdout.
3. Create `libs/<name>/tsconfig.json`: copy the library's tsconfig that tests/libs.txt uses and set `"files": ["cmp-bench.ts"]`
   (prepare.py copies bench.ts to `<libdir>/cmp-bench.ts` and this file to `<libdir>/cmp-bench.tsconfig.json`).
4. Add `{"name": "<name>", "dir": "tsnative/<path>", "env": {...}}` to `libs/libs.json` (`dir` relative to the root that contains
   the worktrees; `env`: environment for every contender, e.g. `{"TZ": "UTC"}`; `"args": [...]` optional).
   If the bench must sit in a subdirectory of the library tree (its own tsconfig/src there), add `"subdir": "<dir>"`.
5. Check: `bench/compare/run.sh --groups lib --libs <name> --contenders node,tsn-gc --runs 1 --label try-<name> --no-suspend`;
   `results/try-<name>.md` must show tsn-gc with a time (not unsupported/incorrect) — or the honest reason it is not.
   (Do not compile locally: the runner builds tsn's executables on the remote machine.)
6. Full: `bench/compare/run.sh --groups lib --libs <name> --label lib-<name>`; commit `libs/<name>/` and the results.

## Recipe: add a systems or algorithmic workload

- Algorithmic: a new `bench/<name>/{main.ts,tsconfig.json[,main.go]}` is picked up automatically (group `algo`).
- Systems: `sys/<name>/{main.ts,tsconfig.json,main.go}`, input files generated by `sys/gen/gen.ts` (deterministic), then add
  a line to the `sys` loop in `prepare.py` with the input file name. The Go version must print the same bytes (JS string
  lengths are UTF-16 code units; JSON.stringify does not HTML-escape).

## Files

```
run.sh            entry point (local)
prepare.py        collect sources + toolchain into the package (local, no compilation)
report.py         Markdown tables from results JSON
remote/setup.sh   pinned installs on the machine
remote/runner.py  build (tsn included), verify, time on the machine
remote/rsswrap.c  tiny static wrapper measuring wall time, CPU time and peak RSS of one process
libs/             one bench.ts + tsconfig.json per library, libs.json
libcensus/        compatibility census: every library's own main.ts vs Node (run.sh, census.py, results/)
sys/              systems workloads (json, regex, hash, hashbin, hello, http) + input generator
compat/           compatibility evidence (Node test-suite subset, test262 sample)
results/          committed results
```
