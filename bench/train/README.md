# bench/train — library workloads outside the library table

The training set of the prebuilt PGO runtime (docs/REPORT-v2ago.md, docs/REPORT-v2train.md). The library table
(`tools/v2-libbench.sh`, bench/compare/libs) is what we report, so it cannot train itself; these programs use **npm
libraries that are not in the table** and exercise the same kinds of code.

**None of this is in the table and none of it may be added to it**: a library that enters the table has to leave here.

## Layout

    bench/train/<name>/bench.ts      one workload (the library's main path; data generated in the program)
    bench/train/tsconfig.json        the project file every workload is built with (copied next to bench.ts)
    bench/train/node_modules/        the npm packages, unmodified, cut down to the files the workloads read
    bench/train/versions.txt         package and version of everything in node_modules
    bench/train/add.sh               adds packages / prunes node_modules
    bench/train/_fail/<name>/        workloads v2 cannot build or run right yet (not trained on; docs/REPORT-v2train.md)
    bench/train/_fail/_min/<name>/   minimal repros of those failures (no library needed)
    bench/train/_slow/<name>/        correct but pathologically slow on v2 (not trained on; perf repros)
    bench/train/_overlap/<name>/     correct, but the program loads a table library (not trained on)
    bench/train/licenses.py          lists / checks the licences; LICENSES.md is its output; _license/README.md: what was refused

## Licences

Every package keeps its package.json and its licence files (LICENSE* / LICENCE* / COPYING* / NOTICE* / UNLICENSE*), also
after `add.sh --prune`. `python3 bench/train/licenses.py` writes bench/train/LICENSES.md (run it after adding packages and
commit the file); `python3 bench/train/licenses.py --check` refuses GPL / AGPL / LGPL / SSPL without a permissive
alternative, "UNLICENSED" and packages without any licence, and tools/v2-trainbench.sh runs it before every run. A
refused package does not go into node_modules or the repository: take it out, drop or trim the workload, and add a line
to bench/train/_license/README.md saying why.

## Rules for a workload

- stdout is deterministic and byte-identical to Node's: no clock, no network, no `Math.random` (each program carries its own
  small generator), nothing locale- or time-zone-dependent. No timing lines.
- one run takes roughly 0.2–2 s on Node and on v2.
- it walks the library's main path over generated data, not one call in a loop.
- the library is used as published: no patches. A library that does not build or gives different output goes to `_fail/`
  with a line in the report; it is not worked around. When one library of a workload that uses several fails, the whole
  workload is kept in `_fail/<library>/` (first line: `// FAILS on v2: …`) and the workload goes on without that library;
  both headers say so.

## Running

    tools/v2-trainbench.sh [names...]                     # timing run, table tsn / Node / Bun
    CHECK=1 tools/v2-trainbench.sh [names...]             # correctness check only
    DIR=bench/train/_fail CHECK=1 TSN_BENCH_MACHINE=... tools/v2-trainbench.sh  # the failing ones

Training: `TRAINX=1` of `tools/v2-libab.sh` picks every `bench/train/[!_]*/bench.ts` up as program `x-t-<name>` (built
like the other `x-*` programs: `TSN_NO_TYPECHECK=1`), next to the libtry benchmarks and tests/cases-npm.
`TRAINX=legacy` leaves them out.

## Adding a library

    bench/train/add.sh <package>[@version] ...            # installs into node_modules (full package, minus maps / min / docs)
    mkdir bench/train/<name>; $EDITOR bench/train/<name>/bench.ts
    CHECK=1 TSN_BENCH_MACHINE=<pool machine> tools/v2-trainbench.sh <name>
    # before committing: cut node_modules down to what is read
    for d in bench/train bench/train/_fail bench/train/_fail/_min bench/train/_slow bench/train/_overlap; do USED=1 CHECK=1 DIR=$d TSN_BENCH_MACHINE=<m> tools/v2-trainbench.sh; done > used.txt
    bench/train/add.sh --prune used.txt                   # then run the CHECK again: same results

A pruned package is incomplete on purpose; `add.sh <package>@<version from versions.txt>` brings the whole package back.

add.sh never replaces a package that is already there with another version unless that package is named on the command
line (it prints `kept <package> <version> …`): the workloads were checked with the versions in versions.txt. A dependency
that needs a different version than the one at the top goes where npm would put it:
`add.sh --nest <dependent> <package>@<version>` installs into `node_modules/<dependent>/node_modules`. Do not nest a
version that is already at the top level (v2 does not find a second copy of the same name@version: `_fail/pdf-lib`).
add.sh leaves out files over 1 MB, `*.min.js` and `umd/` directories, so a package that needs those cannot be used.

No trained workload may read a table library, directly or through a dependency (that is why there is no parse5,
node-html-parser or cheerio workload: they load `entities`). The test is the list of files the program loads (`USED=1`),
not package.json: every run of tools/v2-trainbench.sh prints `overlap <name> <libraries>` for a program that has a table
library among the files tsn read, the bundle's inputs or the paths in its C, and **the training set must print none
before a batch is committed**. A workload that is right but fails that test goes to `_overlap/` (first line:
`// NOT TRAINED ON: …`); a table library may sit in node_modules only for `_overlap/` and `_fail/` workloads, and not at
the top level when a dependency of such a workload is its only user (`ms` is in `node_modules/debug/node_modules`): a
CommonJS file that keeps `require` in a variable gets every installed package whose name appears as a string literal
argument compiled in (moment.js has `makeAs('ms')`; see the report).
