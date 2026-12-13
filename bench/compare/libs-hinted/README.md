# libs-hinted — library benchmarks rewritten only as `tsn check --perf` suggests

Each `<lib>/hinted.diff` is applied (patch -p1) to the library tree of the base entry in `libs/libs.json`; the benchmark
program and tsconfig are the base library's (`libs/<lib>/`). `prepare.py` adds the `<lib>-hinted` workloads from `libs.json`
here, so `run.sh --libs fuse.js,fuse.js-hinted` times both side by side (Node runs the hinted tree too, and its stdout must
equal the original's).

Method: run `tsn check --perf` on the library with the benchmark entry, apply only the rewrites the notes name at their
sites (every edit carries a `tsn --perf TSNPxxx` comment), re-run `tsn check --perf` to confirm those notes are gone, then
measure. Results and the notes that were not applied (and why) are in docs/REPORT-dx.md.

## perf.diff — rewritten as `tsn perf` (measured hints) suggests (docs/REPORT-perfhints.md)

`<lib>-perf` workloads apply `<lib>/perf.diff` instead: the rewrites the measured hints of `tsn perf` named (TSNP101–106), each
marked `tsn perf TSNPxxx` in the code, applied in the order of the measured share and only where the hint applied without changing
the library's behaviour (Node's stdout must stay byte-identical; the runner checks it). path-to-regexp has no perf.diff: its
measured hints are all compiler / runtime work (regex engine, string boxing in a dictionary), see the report.
Regenerate the diffs from an edited copy of the tree: `diff -u --label a/<f> --label b/<f> <libtry tree>/<f> <copy>/<f>` per file.

## ago/ — AGO hint files: unchanged code (docs/ago.md)

`<lib>-ago` workloads compile the **unchanged** library tree with `<lib>/ago/<package>@<version>/index.tsnhint.ts` copied into
`hints/` next to the benchmark's tsconfig (prepare.py, the `"hints"` key of libs.json). The compiler applies a hint only when it
verifies (type check, entry guards, source hash); Node runs the same unchanged tree. These workloads are criterion (2) of the
release bar (bench/compare/releasebar.py). Generated with the flow of docs/ago.md (tools/ago.py); results in docs/REPORT-ago.md.
