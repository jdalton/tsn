# bench/pirun — pi / daemon timing workloads of the release bar

Criterion (1) of docs/RELEASE-BAR.md asks that pi and daemon workloads, unchanged, are no slower than Node. These are the programs
that time them; `tools/remote-pirun.sh --time` runs them (implementation: tools/remote_pibench.py), and `tools/release-bar.sh --run`
runs that next to the bench/compare run.

| id | program | what it exercises |
|---|---|---|
| pi-tui-render | tui/render_bench.ts | pi-tui components (Text, TruncatedText, Box, VStack/HStack, SelectList, Input, Markdown) built and rendered at changing widths, 3000 rounds; the components of tests/pirun/tui/render_components.ts |
| pi-agent-toolloop | agent/tool_loop_bench.ts | pi-agent's agentLoop with a scripted model stream, two tools (one throws, one gets invalid arguments), 3000 runs; tests/pirun/agent/tool_loop.ts |
| pi-md-raft | tests/cases-npm/md_03_bench | the Raft daemon's markdown route (micromark + gfm + cjk-friendly + Raft's math, four option sets), `50 20` |
| pi-md-commonmark | npm/md_commonmark_bench | mdast-util-from-markdown, CommonMark only (md_01's inputs), `200 20` |
| pi-cli, raft-daemon | (pending) | cli.ts / the daemon as a whole: not buildable yet; listed with the reason so the bar shows the gap |

Every program prints only deterministic counts / checksums; stdout must equal Node's byte for byte before anything is timed.
With no argument each runs one small round (usable as a correctness check).

`workloads.json` is the list. Kinds: `pirun` (placed into the pi-mono checkout on the pool machine, as tools/remote-pirun.sh does,
so relative imports and the workspace packages resolve as in pi), `npm` (a program directory over tests/cases-npm/node_modules,
built like tests/run-npm.sh), `pending` (not runnable yet: `reason` is shown in the bar).

**Adding cli.ts or the daemon** once they build: write a program that drives it for about a second under Node (print mode with a
scripted model for cli.ts; message ingest + card rendering for the daemon), deterministic output only, put it under `bench/pirun/<pkg>/`
(or a directory for `npm`), and replace the `pending` entry by a `pirun` / `npm` entry with its arguments. Nothing else changes:
bench/compare/releasebar.py takes every workload of group `pi` from the results file.

Method and machine: see the top of tools/remote_pibench.py (1 warm-up + 5 interleaved runs, taskset -c 2-5, medians; the home pool
machine with the gate's machine lock held; ratios to Node only, since pool machines differ in speed).
