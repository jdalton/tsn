# Application workloads

These eight workloads exercise application code around unchanged TypeScript libraries. Inputs are deterministic and synthetic. They include both input construction and result verification. The streaming case replays bytes in memory, so the timings exclude network latency.

With a fresh process for each batch, tsn had a lower median than both Node and Bun on **7 of 8** workloads. After warm-up, tsn took less time than Node on **6 of 8** workloads and less than Bun on **4 of 8**. The warm telemetry result was close. The tsn/Node ratio rounds to 1.00 because the medians differed by just 0.20 ms. Warehouse routing took longer on tsn than on either engine in both modes.

We built the compiler from the [v0.4.1 tag](https://github.com/typenoon/tsn/commit/aaf80ee49b7b2c6f49507eaafaf01186fba131f2) (`aaf80ee4`) and ran the benchmarks on Linux x86-64 (AMD EPYC, GCC 14.2.0). The tables show median milliseconds for one batch, excluding compilation. Lower is better. Counts use unrounded medians. These workloads are separate from the [41-program library comparison](../../README.md#library-timings).

### Fresh (ms)

| Workload | tsn | Node | Bun | tsn/Node | tsn/Bun |
|---|---:|---:|---:|---:|---:|
| [base-batch](base-batch/case.ts) | 67.21 | 135.54 | 137.38 | 0.50 | 0.49 |
| [defu-routes](defu-routes/case.ts) | 52.13 | 147.38 | 121.37 | 0.35 | 0.43 |
| [edit-buffer](edit-buffer/case.ts) | 31.69 | 117.38 | 103.41 | 0.27 | 0.31 |
| [gps-tracks](gps-tracks/case.ts) | 63.02 | 148.89 | 181.84 | 0.42 | 0.35 |
| [line-diff](line-diff/case.ts) | 71.71 | 139.81 | 149.50 | 0.51 | 0.48 |
| [sse-chat](sse-chat/case.ts) | 44.29 | 186.26 | 101.24 | 0.24 | 0.44 |
| [tailwind-buttons](tailwind-buttons/case.ts) | 61.85 | 157.77 | 158.36 | 0.39 | 0.39 |
| [warehouse-routing](warehouse-routing/case.ts) | 179.03 | 154.92 | 175.95 | 1.16 | 1.02 |

### Warm (ms)

| Workload | tsn | Node | Bun | tsn/Node | tsn/Bun |
|---|---:|---:|---:|---:|---:|
| [base-batch](base-batch/case.ts) | 61.96 | 62.16 | 80.35 | 1.00 | 0.77 |
| [defu-routes](defu-routes/case.ts) | 46.89 | 64.05 | 39.60 | 0.73 | 1.18 |
| [edit-buffer](edit-buffer/case.ts) | 28.77 | 32.04 | 22.69 | 0.90 | 1.27 |
| [gps-tracks](gps-tracks/case.ts) | 60.46 | 79.22 | 170.82 | 0.76 | 0.35 |
| [line-diff](line-diff/case.ts) | 67.31 | 64.75 | 51.25 | 1.04 | 1.31 |
| [sse-chat](sse-chat/case.ts) | 39.22 | 73.80 | 46.82 | 0.53 | 0.84 |
| [tailwind-buttons](tailwind-buttons/case.ts) | 56.02 | 66.56 | 93.46 | 0.84 | 0.60 |
| [warehouse-routing](warehouse-routing/case.ts) | 175.34 | 79.33 | 93.16 | 2.21 | 1.88 |

## Comparing runs

The [earlier run at 47d93918](../results/workloads-2026-12-14.txt) used the same inputs. For 2,880 document edits after warm-up, tsn went from 61.54 to 28.77 ms, Node from 31.99 to 32.04 ms and Bun from 22.14 to 22.69 ms. These were independent runs. For warm telemetry, tsn stayed nearly flat (61.95 and 61.96 ms) while Node went from 58.52 to 62.16 ms. Bun's warm GPS median rose from 114.62 to 170.82 ms. Compare engines within the same run.

The [release notes](https://github.com/typenoon/tsn/releases/tag/v0.4.1) compare the official v0.3.0 and v0.4.1 packages in a separate experiment.

## Inputs and upstream code

Each source link pins a commit. Each workload directory includes the exact paths, SHA-256 digests and expected result in `source.json`. The loader fetches only the listed files, checks the bytes, and places them next to the driver in a temporary directory. The repositories retain their respective licenses.

- [base-batch](base-batch/source.json) uses [paulmillr/scure-base](https://github.com/paulmillr/scure-base/tree/f3e4d49997f5e459b0a468bf4ea6454d7d067cb8). Round-trip 128 telemetry uploads of 64 records each. Encode 16-byte device IDs as Base58 and 1,612,284 bytes of sequence numbers and sensor samples as unpadded Base64url. Verify each decoded byte and checksum both wire and binary data.
- [defu-routes](defu-routes/source.json) uses [unjs/defu](https://github.com/unjs/defu/tree/80c0146afb11ebd86183a579ec469f3abd976695). Resolve 24,576 web routes across 192 tenants by merging per-route overrides, endpoint policies, tenant settings and server defaults. Check nested retry and cache options, middleware order and compression flags.
- [edit-buffer](edit-buffer/source.json) uses [microsoft/vscode-languageserver-node](https://github.com/microsoft/vscode-languageserver-node/tree/8d9149c9da02f719ed73de23a718e9e95cd9e4f5). Replay 2,880 incremental LSP edits across 24 multilingual documents of 1,600 lines. Check 57,600 UTF-16 position round trips and hash the edited buffers.
- [gps-tracks](gps-tracks/source.json) uses [googlemaps/js-polyline-codec](https://github.com/googlemaps/js-polyline-codec/tree/d0b4f42f6409d7e4d68f317578cf23c61c5ed939). Encode and decode 640 delivery trips with 523,974 GPS fixes at six decimal places, detect stationary intervals and aggregate dwell time on four 32 by 32 city grids.
- [line-diff](line-diff/source.json) uses [jestjs/jest](https://github.com/jestjs/jest/tree/4e56991693da7cd4c3730dc3579a1dd1403ee630). Review 100 generated route files of 1,600 lines with repeated context, moved blocks, inserts and deletes. Check common lines and hash hunk boundaries.
- [sse-chat](sse-chat/source.json) uses [rexxars/eventsource-parser](https://github.com/rexxars/eventsource-parser/tree/4b9a719e2427aa31d75113314464580a9dc6697f). Reassemble 224 multilingual LLM chat responses from 49,797 UTF-8 chunks (2,405,614 bytes). Parse 28,636 JSON deltas with single and multiline SSE data, keep-alives, LF and CRLF endings, and verify event order and final text.
- [tailwind-buttons](tailwind-buttons/source.json) uses [dcastil/tailwind-merge](https://github.com/dcastil/tailwind-merge/tree/d54f7e5713c653d0171971405344f7c6e44d418f). Resolve Tailwind utility conflicts for 4,096 buttons before rendering. Merge base styles, sizes, color variants, conditional states, arbitrary widths and caller overrides using a fresh default cache per batch.
- [warehouse-routing](warehouse-routing/source.json) uses [luciopaiva/heapify](https://github.com/luciopaiva/heapify/tree/ef4a3b6f81e03113a41b54396d0ebdb8258103ae). Find and reconstruct 896 minimum-time A* routes across four 160 by 128 warehouse floors with shelving, cross aisles and 80 congested zones per floor.

## Reproduction

Use an installed tsn with matching runtime headers, Python 3.10+, Node 24, Bun and a C compiler. Run from the repository root. Read the upstream files and drivers before running third-party code.

```sh
python3 bench/workloads/run.py --fetch-only
python3 bench/workloads/run.py --offline --jobs 4 > run.txt
python3 bench/workloads/report.py run.txt
```

For a subset, pass names to the runner, for example `python3 bench/workloads/run.py sse-chat edit-buffer`. Use `--cache DIR` to choose a download cache. The report checks a full run. Without arguments it verifies the [v0.4.1 samples](../results/workloads-2026-12-14-v041.txt). To check the historical run, pass `bench/results/workloads-2026-12-14.txt` to the report. Network failures, source changes, build failures, process errors and incorrect outputs return a nonzero exit status.

The first `tsn 0.4.0` line in the log identifies the support package before setup. We installed the compiler built from the v0.4.1 tag and replaced `rt/`, `lib/` and `tools/` with the files from that tag. The runner recorded `VERSION tsn tsn 0.4.1`. The two `ref/bin/tsn` SHA-256 digests in the log identify the compiler before and after stripping. The benchmark used the stripped compiler (`7d50fa6023278c579fc146af86befe50165060ec935c1141d8c2284d04cf971f`).

- The measured run used Node 24.22.2 and Bun 1.4.4 on the same ESM bundle made with `bun build --target=node`. tsn compiled the TypeScript entry directly with `--release`, the C backend and `V2_RTPGO=0`. tsn's default strict function variance rejects an upstream callback. Its [driver config](gps-tracks/tsconfig.json) follows [the upstream setting](https://github.com/googlemaps/js-polyline-codec/blob/d0b4f42f6409d7e4d68f317578cf23c61c5ed939/tsconfig.json) for this flag and keeps the remaining strict checks enabled.
- All builds finish before measurement. On Linux the runner pins itself and each child to the same available logical CPU. Each engine runs an untimed check first. Every measured batch must return the same expected counts and digest. A digest samples program behavior and cannot prove full library equivalence.
- **Fresh** uses the parent wall clock, including process creation, startup and exit, across all six engine orders. Filesystem caches may be warm.
- **Warm** uses three new processes per engine in rotating order. Each process runs the batch seven times using `performance.now()`. We discard the first two timings in each process, keep all 15 remaining values and report the median. Input construction and the workload's own checks run every time. The timer excludes printing and startup. Two warm-up calls do not guarantee that JIT compilation has finished.
