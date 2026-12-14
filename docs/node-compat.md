# Porting Node APIs

Use the [inventory](../tools/node-compat/gaps.tsv) to find candidates and a differential test to establish behavior. The reference for the inventory is **Node v24.22.2 on Linux x86-64**. Node and TypeScript are development tools here. Programs compiled by tsn do not need them installed.

## Find a gap

```sh
npm ci --prefix tools/node-compat --ignore-scripts
node tools/node-compat/audit.mjs --list | grep -E 'fs/|fs\.ts|worker_threads'
node tools/node-compat/audit.mjs --check
```

The scanner parses TypeScript source without executing it. Each row represents one of three different observations.

| Row | What it means | What to check next |
| --- | --- | --- |
| module | A Node builtin outside the compiler registry or without an implementation file | Check aliases and platform constraints, then add a module and register it if needed. |
| export | A Node ESM name absent from the source module's value exports | Check re-exports, the default object and the bundled type declarations. |
| guard | A call to an unsupported helper or a direct unsupported throw | Inspect the branch. It may affect one option, a lazy module, or the whole API. |

The scanner excludes underscore-prefixed names and default exports. It counts aliases syntactically and recognizes forwarding helpers by name. It cannot infer runtime reachability, find every missing method or inspect native behavior. A guard may be shared or conditional. These counts cannot be combined into a coverage percentage. The checked-in snapshot omits line numbers so moving code has no effect. `--list` reports current lines and works on other hosts.

## Port and verify

1. Reproduce the user-visible operation on Node and tsn. Start with gaps that block a real program. Check Node's [library](https://github.com/nodejs/node/tree/v24.22.2/lib) and [tests](https://github.com/nodejs/node/tree/v24.22.2/test/parallel) at the same tag.
2. Port JavaScript behavior to TypeScript in `lib/node`. Reuse validators, existing stream implementations, and native operations. Preserve callbacks, result identity, error codes, cancellation and ownership. Record the upstream path, version and applicable [notices](../THIRD_PARTY_NOTICES.md). Check separately licensed dependencies individually.
3. If an API requires missing OS or VM facilities, isolate the smallest native operation. Keep unsupported branches visible until their semantics are implemented. For example, Worker needs isolated execution and message transfer. A successful import alone does not establish support.
4. Adapt upstream cases in `tests/v2`. Replace Node's private harness with public calls. Include failures, cleanup and edge cases. Add the test name to [test.sh](../tools/node-compat/test.sh). For a real application, also record the exact package version and command tested.
5. Compare stdout and require successful exits with timeouts. Review the inventory diff alongside the tests. The Linux x86-64 job of the manually dispatched CI workflow checks the snapshot and runs both backends.

```sh
# From the repository root with tsn built with Forge and its runtime libraries
bash tools/node-compat/test.sh
# Or run just one case with an installed compiler
TSN="$(command -v tsn)" bash tools/node-compat/test.sh v2_node_fs_vectors
node tools/node-compat/audit.mjs --write
git diff -- tools/node-compat/gaps.tsv
node tools/node-compat/audit.mjs --check
```

## Initial ports

| Surface | Node v24.22.2 sources | Differential tests |
| --- | --- | --- |
| child_process.spawn with an IPC channel | [lib/internal/child_process.js](https://github.com/nodejs/node/blob/v24.22.2/lib/internal/child_process.js), [serialization.js](https://github.com/nodejs/node/blob/v24.22.2/lib/internal/child_process/serialization.js) | [JSON messages](../tests/v2/v2_node_child_ipc.ts), [channel lifecycle](../tests/v2/v2_node_child_ipc_lifecycle.ts), and [pending writes](../tests/v2/v2_node_child_ipc_pending.ts) cover a Unix parent spawning Node, large UTF-8 messages, backpressure, late listeners and disconnects. Advanced serialization, handle passing, fork and the tsn child side remain unsupported. |
| performance.eventLoopUtilization and perf_hooks.eventLoopUtilization | [lib/internal/perf/event_loop_utilization.js](https://github.com/nodejs/node/blob/v24.22.2/lib/internal/perf/event_loop_utilization.js), [test/parallel/test-perf-hooks-eventlooputilization.js](https://github.com/nodejs/node/blob/v24.22.2/test/parallel/test-perf-hooks-eventlooputilization.js) | [snapshots](../tests/v2/v2_node_elu.ts) checks aliases, getters, deltas and elapsed time. [Global access](../tests/v2/v2_node_elu_global.ts) covers startup, blocking and beforeExit. [Runtime waits](../tests/v2/rt/loop_03_elu.c) covers timer sleep, fd polling and ready events. |
| fs.readv, fs.readvSync, FileHandle.readv and writev | lib/fs.js, lib/internal/fs/promises.js, test/parallel/test-fs-readv.js | [vectors](../tests/v2/v2_node_fs_vectors.ts) covers Unicode split across views, positional and sequential reads, short reads, EOF, invalid arguments and closed handles |
| fs.watch with AbortSignal | lib/fs.js, test/parallel/test-fs-watch-abort-signal.js | [watch](../tests/v2/v2_node_fs_watch_signal.ts) checks abort before and after registration and manual close |
| stream.isDestroyed and util.isArray | lib/internal/streams/utils.js, lib/util.js | [predicates](../tests/v2/v2_node_stream_util_predicates.ts) checks stream state, non-streams, arrays and typed arrays |
| util.parseEnv | [lib/util.js](https://github.com/nodejs/node/blob/v24.22.2/lib/util.js), [src/node_dotenv.cc](https://github.com/nodejs/node/blob/v24.22.2/src/node_dotenv.cc), [lib/internal/errors.js](https://github.com/nodejs/node/blob/v24.22.2/lib/internal/errors.js), [test/parallel/test-util-parse-env.js](https://github.com/nodejs/node/blob/v24.22.2/test/parallel/test-util-parse-env.js), [test/fixtures/dotenv/valid.env](https://github.com/nodejs/node/blob/v24.22.2/test/fixtures/dotenv/valid.env) | [dotenv](../tests/v2/v2_node_util_parse_env/main.ts) checks exports, the upstream fixture, malformed lines, duplicate keys, property order, prototypes and argument errors |

Multiple read buffers use a temporary byte buffer and one native read, so peak temporary memory scales with their combined size. The callback and Promise variants use tsn's existing synchronous file operations with deferred delivery. The watcher test targets Linux. The predicate test accesses isDestroyed through the default object because some bundled Node declarations omit it. The comparison checks stdout, including error codes printed by the fixtures. It does not check warning text on stderr or thread-pool scheduling.
