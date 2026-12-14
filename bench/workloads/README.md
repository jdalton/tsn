# Application workloads

These eight workloads exercise application code around unchanged TypeScript libraries. Inputs are deterministic and synthetic. They include both input construction and result verification. The streaming case replays bytes in memory, so the timings exclude network latency.

On Linux x86-64 (AMD EPYC, GCC 14.2.0), [tsn at 47d93918](https://github.com/typenoon/tsn/commit/47d93918) took less time than Node on **seven of eight** workloads in a fresh process and **four of eight** after warm-up. On document edits, a 54.6 ms fresh-process lead turned into a 29.55 ms deficit after warm-up. Warehouse routing was slower in both modes. Small differences, such as the warm line diff, warrant repeat measurements.

These are separate from the [41-program library comparison](../../README.md#library-timings). No builds are timed. The columns show median milliseconds for a complete batch. Smaller is better. A ratio over one means tsn took longer.

### Fresh (ms)

| Workload | tsn | Node | Bun | tsn/Node | tsn/Bun |
|---|---:|---:|---:|---:|---:|
| [base-batch](base-batch/case.ts) | 67.37 | 134.64 | 133.66 | 0.50 | 0.50 |
| [defu-routes](defu-routes/case.ts) | 52.25 | 134.35 | 98.89 | 0.39 | 0.53 |
| [edit-buffer](edit-buffer/case.ts) | 63.58 | 118.21 | 108.36 | 0.54 | 0.59 |
| [gps-tracks](gps-tracks/case.ts) | 61.92 | 149.51 | 197.44 | 0.41 | 0.31 |
| [line-diff](line-diff/case.ts) | 72.37 | 139.28 | 147.23 | 0.52 | 0.49 |
| [sse-chat](sse-chat/case.ts) | 44.11 | 182.85 | 105.19 | 0.24 | 0.42 |
| [tailwind-buttons](tailwind-buttons/case.ts) | 58.49 | 152.42 | 149.46 | 0.38 | 0.39 |
| [warehouse-routing](warehouse-routing/case.ts) | 198.70 | 158.33 | 173.49 | 1.25 | 1.15 |

### Warm (ms)

| Workload | tsn | Node | Bun | tsn/Node | tsn/Bun |
|---|---:|---:|---:|---:|---:|
| [base-batch](base-batch/case.ts) | 61.95 | 58.52 | 78.01 | 1.06 | 0.79 |
| [defu-routes](defu-routes/case.ts) | 48.48 | 65.78 | 37.37 | 0.74 | 1.30 |
| [edit-buffer](edit-buffer/case.ts) | 61.54 | 31.99 | 22.14 | 1.92 | 2.78 |
| [gps-tracks](gps-tracks/case.ts) | 58.41 | 79.58 | 114.62 | 0.73 | 0.51 |
| [line-diff](line-diff/case.ts) | 67.73 | 65.09 | 51.37 | 1.04 | 1.32 |
| [sse-chat](sse-chat/case.ts) | 39.02 | 73.98 | 48.13 | 0.53 | 0.81 |
| [tailwind-buttons](tailwind-buttons/case.ts) | 53.71 | 66.48 | 92.22 | 0.81 | 0.58 |
| [warehouse-routing](warehouse-routing/case.ts) | 195.08 | 80.34 | 106.54 | 2.43 | 1.83 |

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

For a subset, pass names to the runner, for example `python3 bench/workloads/run.py sse-chat edit-buffer`. The report checks a full run. Without arguments it verifies the [recorded samples](../results/workloads-2026-12-14.txt). Use `--cache DIR` to choose a download cache. Network failures, source changes, build failures, process errors and incorrect outputs return a nonzero exit status.

- The measured run used Node 24.22.2 and Bun 1.4.4 on the same ESM bundle made with `bun build --target=node`. tsn compiled the TypeScript entry directly with `--release`, the C backend and `V2_RTPGO=0`. tsn's default strict function variance rejects an upstream callback. Its [driver config](gps-tracks/tsconfig.json) follows [the upstream setting](https://github.com/googlemaps/js-polyline-codec/blob/d0b4f42f6409d7e4d68f317578cf23c61c5ed939/tsconfig.json) for this flag and keeps the remaining strict checks enabled.
- All builds finish before measurement. On Linux the runner pins itself and each child to the same available logical CPU. Each engine runs an untimed check first. Every measured batch must return the same expected counts and digest. A digest samples program behavior and cannot prove full library equivalence.
- **Fresh** uses the parent wall clock, including process creation, startup and exit, across all six engine orders. Filesystem caches may be warm.
- **Warm** uses three new processes per engine in rotating order. Each process runs the batch seven times using `performance.now()`. We discard the first two timings in each process, keep all 15 remaining values and report the median. Input construction and the workload's own checks run every time. The timer excludes printing and startup. Two warm-up calls do not guarantee that JIT compilation has finished.
