#!/bin/bash
# v2-corpus.sh — run the whole tests/cases* corpus through the v2 pipeline (`TSN_V2=1 tsn build`) on the remote machine pool and
# write docs/v2-corpus.md: how many programs pass, and every failure classified as
#   `v2: X not supported yet` (clustered by X, with the 3 shortest examples per X), C compile failure, output difference, crash
# (plus timeouts, other build failures, and the reject suite's "rejected as expected / other message / not rejected"), and
# whether pi's cli.ts gets through v2. Every full run appends one line to the history table at the top of the report (time,
# commit, master, programs / pass / unsupported / crash, pi), so runs after merges can be compared at a glance.
#
#   tools/v2-corpus.sh                     build tsn remotely, run the whole corpus on the pool, write docs/v2-corpus.md
#   tools/v2-corpus.sh --machines 8        fewer/more machines (default 8, max 16; shared with
#                                          the gate through the same machine lock, so a gate and a corpus run do not collide)
#   tools/v2-corpus.sh --suites cases,cases-node      only these suites (default: every tests/cases* suite this tool knows)
#   tools/v2-corpus.sh --sample 3          quick smoke run: 3% of the names by hash (TSN_SAMPLE, tests/shard.sh) plus --pick names
#   tools/v2-corpus.sh --no-build          use the local target/release/tsn instead of building remotely (dev loop)
#                                          (TSN_V2_CORPUS_BIN=<file>: that binary instead, e.g. a snapshot)
#   tools/v2-corpus.sh --no-pi             skip the pi data point (a full run also builds packages/coding-agent/src/cli.ts with
#                                          TSN_V2=1 TSN_V2_COLLECT=1 through tools/remote-pi.sh and reports whether it gets
#                                          through and, if not, its unsupported sites by reason — a lower bound)
#   tools/v2-corpus.sh --tsv DIR.tsv       also write one line per program (suite, name, status, detail)
#   tools/v2-corpus.sh --help              this text
#
# Suites: cases, cases-node, cases-async, cases-async-edge, cases-multi, cases-multi-extra, cases-npm, cases-reject, cases-net.
# Reference outputs are the v1 gate's (tests/run*.sh: Node with the same flags/env, or the case's .expect/.txt file); the details of
# the per-case comparison are in tools/v2-corpus-run.sh. Exit: 0 all fine, 1 some program missing / an infrastructure error,
# 2 build or machine failure. The key is read like the other remote tools (tools/ibx.py; never printed).
set -eu
export PYTHONDONTWRITEBYTECODE=1
exec python3 "$(dirname "$0")/v2-corpus.py" "$@"
