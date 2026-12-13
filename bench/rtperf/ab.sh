#!/bin/bash
# Compare two rt trees (or two generated C files) on a remote idle machine:
#   bench/rtperf/ab.sh <rtA dir> <rtB dir> <case dir>...
# Each case dir holds out.c (generated C shared by A and B; to compare two C files, put outA.c / outB.c and have the caller rename first, see below) and an optional node.sh (how Node runs it).
# If a case dir already has progA / progB (GC-linked executables built locally with ab-gc.sh), they are used directly, not rebuilt remotely.
# The whole case dir is uploaded (including the library sources Node needs). The result is a table: each runs N times (TSN_AB_RUNS, default 9) and takes the fastest.
set -eu
TSN=$(cd "$(dirname "$0")/../.." && pwd)
A=$1; B=$2; shift 2
W=$(mktemp -d); mkdir -p $W/cases
cp -r "$A" $W/rtA; cp -r "$B" $W/rtB; rm -rf $W/rtA/tests $W/rtB/tests $W/rtA/gc $W/rtB/gc
for c in "$@"; do cp -rL "$c" $W/cases/$(basename "$c"); done
cp $TSN/bench/rtperf/ab.py $W/
$TSN/tools/remote-run.sh $W "export PATH=/data/home/node24/bin:\$PATH; python3 ab.py ${TSN_AB_RUNS:-9}"
rm -rf $W
