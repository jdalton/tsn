#!/bin/bash
# Run by tools/remote-pi.sh after tools/pi/v2-cli.sh: startup time of `pi --version` (and `--help`), Node vs the v2 binary
# (-O1 in /data/home/census/v2cli-split, -O2 in …-O2 when TIMINGS=1 built it): RUNS runs each (default 20) after 2 warm-up
# runs; prints mean ± sd, median, min, max (seconds) and peak RSS of one run.
#   tools/remote-pi.sh tools/pi/v2-startup.sh
set -u
RUNS=${RUNS:-20}
S=/data/home/census/v2cli-split
NODE="node --import ./packages/coding-agent/src/experimental/source-resolver.ts packages/coding-agent/src/cli.ts"
cat > /tmp/v2_startup_bench.py <<'PY'
import subprocess, sys, time, statistics, resource
runs = int(sys.argv[1]); cmd = sys.argv[2:]
for _ in range(2):
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
ts = []
for _ in range(runs):
    t = time.perf_counter(); subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); ts.append(time.perf_counter() - t)
rss = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss / 1024
print(f"mean {statistics.mean(ts):.4f} ± {statistics.stdev(ts):.4f}, median {statistics.median(ts):.4f}, min {min(ts):.4f}, max {max(ts):.4f} s; peak RSS {rss:.0f} MB")
PY
for a in --version --help; do
  echo "== pi $a, $RUNS runs"
  echo "node:   $(python3 -I /tmp/v2_startup_bench.py $RUNS $NODE $a)"
  [ -x $S/prog ] && echo "tsn -O1: $(python3 -I /tmp/v2_startup_bench.py $RUNS $S/prog $a) ($(wc -c < $S/prog) bytes)"
  [ -x $S-O2/prog ] && echo "tsn -O2: $(python3 -I /tmp/v2_startup_bench.py $RUNS $S-O2/prog $a) ($(wc -c < $S-O2/prog) bytes)"
done
# binary size: file size includes the -g1 line tables split units get for Error.stack (emit_c_split.rs STACKFLAGS);
# text + data is what is mapped to run
for p in $S/prog $S-O2/prog; do [ -x $p ] && echo "size $p: $(size $p | tail -1 | awk '{ printf "text %.1f MB, data %.1f MB, bss %.1f MB", $1/1048576, $2/1048576, $3/1048576 }'), file $(du -m $p | cut -f1) MB"; done
