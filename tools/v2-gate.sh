#!/bin/bash
# v2-gate.sh — the v2 regression gate: what passes under v2 (`TSN_V2=1 tsn build`) must keep passing.
#
#   tools/v2-gate.sh                 run the whole tests/cases* corpus through v2 (tools/v2-corpus.sh: same machines, sharding and
#                                    comparison with Node) and tests/v2 (the default set of tools/v2-try.sh, its remote script
#                                    tools/v2-try-run.sh, 12 processes on one pool machine), compare with tests/v2-pass.txt
#   tools/v2-gate.sh --update        the same, and when the gate passes add the new passes to tests/v2-pass.txt (only adds; entries
#                                    whose test no longer exists are dropped). Only the merge queue runs this (see the file's header)
#   Options: --machines N (corpus machines, default 12 or $TSN_V2GATE_MACHINES), --no-build (use the local target/release/tsn as it
#            is), --no-try (skip tests/v2), --from-tsv FILE (judge an existing `tools/v2-corpus.sh --tsv` result instead of running
#            the corpus), --try-machine NAME|ID, --timeout SEC (per step, default 900), --keep DIR (keep the work files there),
#            --flaky-out FILE (append the flaky candidates, one `<time>\t<suite/name>` per line), --pass-file PATH (default
#            tests/v2-pass.txt), --base REV (see tests/v2 below)
#            --extra-opt OPT (the second mode, default `eager,checkproofs` or $TSN_V2GATE_EXTRA), --extra-sample PCT (default 10),
#            --no-extra (skip the second mode)
#            --no-pi (skip the pi smoke step), --pi-gen-only (the pi smoke step without the compile and run)
#            --no-profiles (skip the profiles step), --no-determinism (skip the determinism step)
#   profiles step (in parallel): tsn built with the release profile on the side (TSN_BUILD_OUT, ~60-70 s) must give the same C as
#   the gate profile's tsn on tests/v2 and the gate programs (tools/v2-samec.sh, ~50 s): `   FAIL  profiles: <programs>`.
#   determinism step (in parallel): the worktree's tsn compiles every tests/v2 program twice and must give the same C both times
#   (tools/v2-detc.sh -n 2; the parallel phases must not leak thread timing into the output): `   FAIL  determinism: <programs>`.
#   pi smoke step (in parallel, on an idle pool machine; tools/pi/v2-smoke.sh through tools/remote-pi.sh): pi's cli.ts through the
#   tsn front end and the whole v2 pipeline to C (split units, ~110 s), then every unit compiled -O0 and linked (~120 s) and
#   `--version` compared with Node's. An internal error / refused site / compile or link error / different output fails the gate:
#   `   FAIL  pi/cli.ts (smoke): <first error line>`. Its TSN_V2_OPT: $TSN_V2GATE_PI_OPT if set, else the first mode's.
#   Second mode (elements kinds; `eager` implies `ek` and takes every kind transition): tests/v2 in full on another machine and
#   a stable PCT% sample of the corpus (by name hash, tests/shard.sh) on 2 machines, in parallel with the first run. A listed
#   program / test that passes in the first run and fails twice in the second mode fails the gate: `   FAIL  <name> [eager]: ...`.
#
# Rules:
#   - a program of tests/v2-pass.txt that does not pass is re-run once (`tools/v2-corpus.sh --pick`, 2 machines). Failing again =
#     REGRESSION (fails the gate); passing on the re-run = flaky (does not fail; printed as a candidate for tests/v2-flaky.txt,
#     which is never written automatically). Programs listed in tests/v2-flaky.txt never fail the gate. More than 150 first-run
#     failures are not re-run (a real breakage).
#   - tests/v2 (entries `tests/v2/<name>` in the same list): a test that fails is re-run once on the same machine. Failing twice
#     fails the gate when the test is listed (it passed before) or is new vs the base (--base REV, default `git merge-base HEAD
#     master`: a lane's new test must pass); a test that already existed at the base and is not listed (it was failing there)
#     only gets a "failing at the base too" line.
#   - a program that passes but is not on the list does not fail the gate: the count is printed; --update adds them.
# Output (the conventions of tools/remote-gate.sh, parsed by tools/mergeq.py): a `===== v2 gate summary =====` block, one
#   `   FAIL  <suite>/<name>: P→<new status>: <first difference / error>` (tests/v2: `   FAIL  tests/v2/<name> (<why>): ...` plus the
#   first lines of the difference) per regression, `   FLAKY ...` lines, notes, `ERROR: ...` lines, then
#   `v2 gate wall time: Ns   OK|FAILED`.
# Exit: 0 all fine, 1 regressions / tests/v2 failures, 2 build or infrastructure failure (no verdict).
# Typical wall time (2026-12-07): ~3-4 min (corpus ~2.5-3.5 min on 12 machines, tests/v2 in parallel, re-runs ~30-60 s).
set -eu
export PYTHONDONTWRITEBYTECODE=1
exec python3 "$(dirname "$0")/v2-gate.py" "$@"
