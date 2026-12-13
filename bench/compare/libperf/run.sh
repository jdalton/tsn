#!/bin/bash
# Library profiling (docs/REPORT-libperf.md): build the bench/compare library benches with this worktree's tsn on the remote
# bench machine, time tsn (GC build) against Node, perf-record tsn and cpu-profile Node, fetch the results.
#   bench/compare/libperf/run.sh <label> [prof.py options] [lib names...]
#   e.g. bench/compare/libperf/run.sh base --runs 5 colord valibot
# Results: bench/compare/libperf/res-<label>/<lib>/{time.json,perf.txt,perf-children.txt,perf-callers.txt,node-prof.txt,out.c}
# (out.c and perf-callers.txt are not meant to be committed). Machine: the bench/compare machine tsn-bench-big (bench/compare/ib.py), under its run lock; not suspended afterwards.
# ANNOTATE=sym1,sym2 also writes perf annotate of those symbols (annotate-<sym>.txt). The API key is read by tools/ibx.py, never printed.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd); TSN=$(cd "$HERE/../../.." && pwd)
LABEL=${1:?usage: run.sh <label> [prof.py options] [names...]}; shift
IB="python3 $TSN/bench/compare/ib.py"
W=$(mktemp -d); trap 'rm -rf $W' EXIT
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib >/dev/null
cp "$HERE/prof.py" $W/pkg/
D=libperf-$LABEL-$$
tar czf $W/p.tgz -C $W/pkg .
$IB ensure >/dev/null
$IB put $W/p.tgz /data/home/$D.tgz
Q=$(printf '%q ' "$@")
set +e
$IB bg "mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && rm ../$D.tgz && (command -v perf >/dev/null || sudo -n apt-get install -y linux-perf >/dev/null 2>&1); sudo -n sysctl -qw kernel.perf_event_paranoid=-1; flock /data/home/cmp/run.lock env ANNOTATE=${ANNOTATE:-} STRSTAT=${STRSTAT:-} python3 prof.py $Q 2>&1; tar czf /data/home/$D-res.tgz -C /data/home/$D res; rm -rf /data/home/$D; echo __DONE__" /data/home/$D.log >/dev/null
while sleep 20; do
  $IB ensure >/dev/null 2>&1 || true   # another job (bench/compare/run.sh) may have suspended the machine; resuming continues the run
  st=$($IB exec "tail -c 2000 /data/home/$D.log" 60 2>/dev/null || true)
  case "$st" in *__DONE__*) echo "$st"; break;; esac
done
rc=0
mkdir -p "$HERE/res-$LABEL"
$IB get /data/home/$D-res.tgz $W/res.tgz && tar xzf $W/res.tgz -C "$HERE/res-$LABEL" --strip-components=1
$IB exec "rm -f /data/home/$D-res.tgz /data/home/$D.log" 60 >/dev/null
exit $rc
