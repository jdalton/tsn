#!/bin/bash
# Find a program's hot spots on the remote machine with perf (cpu-clock sampling; that VM has no hardware counters).
#   bench/evidence/prof.sh <object> '<build command>' '<run command>' [function names to annotate, comma-separated]
# Prints perf report (by function) and, for each named function, the instructions with a share ≥0.5% (perf annotate). $RT is the same as run.sh.
set -eu
OBJ=$1; BUILD=$2; RUN=$3; SYMS=${4:-}
. "$(dirname "$0")/pack.sh" "$OBJ"
{
  echo 'cd obj && export RT=$PWD/../rt GOCACHE=$PWD/../.gocache CGO_ENABLED=0 GOFLAGS='
  echo "$BUILD"
  echo "perf record -q -e cpu-clock -F 20000 -o perf.data -- $RUN > /dev/null 2>&1"
  echo "perf report -i perf.data --stdio --no-children --sort symbol 2>/dev/null | grep -v '^#' | grep -v '^\$' | head -25"
  echo "echo '=== 按源码行（要 -g）'; perf report -i perf.data --stdio --no-children --sort srcline 2>/dev/null | grep -v '^#' | grep -v '^\$' | head -${LINES_N:-30}"
  IFS=',' read -ra ss <<< "$SYMS"
  for s in "${ss[@]}"; do
    echo "echo '=== annotate $s（占比 ≥0.5% 的指令）'; perf annotate -i perf.data --stdio -s '$s' 2>/dev/null | grep -E '^ +[0-9]+\.[0-9]+ +:' | awk '\$1+0>=0.5' | sort -rn | head -45"
  done
} > $W/cmd.sh
$TSN/tools/remote-run.sh $W "bash cmd.sh"
rm -rf $W
