#!/bin/bash
# Run all variants of one object (<object>/variants.txt) on a remote idle machine, N times each taking the minimum, and check that the output matches the first line (baseline).
#   [VARIANTS=file] bench/evidence/run.sh <object> [runs=7] [variants to run, comma-separated]
# $RT = master's rt/, $RT/../rt_wperf = the w-perf commit's rt/ (see pack.sh).
set -eu
OBJ=${1:?用法：run.sh <对象> [次数] [变体]}; RUNS=${2:-7}; ONLY=${3:-}
. "$(dirname "$0")/pack.sh" "$OBJ"
VF=${VARIANTS:-variants.txt}; RF=$E/$OBJ/results${VARIANTS:+-${VF%.txt}}.txt
echo "== $(date -u +%F\ %T) UTC，$VF，$RUNS 次取最小 ${ONLY:+（只跑 $ONLY）}" >> "$RF"
$TSN/tools/remote-run.sh $W "VARIANTS=$VF python3 runner.py obj $RUNS '$ONLY'" | tee -a "$RF"
rm -rf $W
