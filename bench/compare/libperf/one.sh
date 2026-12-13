#!/bin/bash
# Run one command on a single library bench tree with this worktree's tsn on the remote bench machine (tools/remote-run.sh):
#   bench/compare/libperf/one.sh <lib> '<command>'     cwd = the library tree (cmp-bench.ts + cmp-bench.tsconfig.json there),
#   $TSN = the tsn checkout (target/release/tsn, rt, lib, tools/cc-gc.sh); e.g.
#   one.sh valibot 'TSN_KIND_DUMP=1 TSN_OUT=/tmp/o.c $TSN/target/release/tsn build cmp-bench.tsconfig.json 2>&1 | head'
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); TSN=$(cd "$HERE/../../.." && pwd)
LIB=$1; CMD=$2
W=$(mktemp -d); trap 'rm -rf $W' EXIT
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib --libs "$LIB" >/dev/null 2>&1
sub=$(python3 -c "import json;w=json.load(open('$W/pkg/manifest.json'))['workloads'][0];print(w['tsn_proj'])")
# like tools/remote-run.sh, but node_modules are kept (the bench trees link @types/node through them)
M=${TSN_BENCH_MACHINE:-m_agrdzri3vw33jfhjhwba2guy5m}
IBX="python3 $TSN/tools/ibx.py"
D=lp1-$$
tar czf $W/$D.tgz -C $W/pkg .
$IBX put $M $W/$D.tgz /data/home/$D.tgz
Q=$(printf %q "export TSN=\$PWD/tsn; export PATH=/data/home/.local/bin:\$PATH; cd w/lib-$LIB/$sub && $CMD")
set +e
$IBX exec $M "mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && bash -c $Q 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.tgz" 600
rc=$?
$IBX idle-suspend $M
exit $rc
