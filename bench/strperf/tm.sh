#!/bin/bash
# tm.sh <runs> <pk names...>: time the packages on the bench machine
# Bisect / A-B harness of docs/REPORT-strperf.md: bench/strperf/gen.sh packs a bench/libs driver built by a given tsn worktree with
# that worktree's rt/; a package dir may hold an "env" file (KEY=VALUE lines, e.g. TSN_GC_THP=0) for same-binary A/B; TM_M=<machine id>
# picks another machine, TM_PROBE=1 prints collection counts / live sizes (TSN_GC_DEBUG) instead of timing.
set -eu
S=${STRPERF_DIR:-${TMPDIR:-/tmp}/strperf}
R=$(cd "$(dirname "$0")/../.." && pwd)
N=$1; shift
D=sp-$$; T=$(mktemp -d); mkdir $T/$D
for p in "$@"; do (cd $S/pk && tar cf - --exclude=prog $p) | tar xf - -C $T/$D; done
cp $(dirname "$0")/tm.py $T/$D/
(cd $T && tar czf $D.tgz $D)
M=${TM_M:-m_agrdzri3vw33jfhjhwba2guy5m}
python3 $R/tools/ibx.py put $M $T/$D.tgz /data/home/$D.tgz
python3 $R/tools/ibx.py exec $M "cd /data/home && tar xzf $D.tgz && cd $D && flock /tmp/tsn-bench.lock env TM_PROBE=${TM_PROBE:-} python3 tm.py $N 2>&1; cd /data/home && rm -rf $D $D.tgz" 1800
python3 $R/tools/ibx.py idle-suspend $M >/dev/null 2>&1 || true
rm -rf $T
