#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): cli.ts build with TSN_PROF=1; prints exit/time, the number of driver reruns and the
# phase marks summed by name (seconds, count), so the per-pass cost of each phase is visible (docs/REPORT-twostage.md).
#   BUILD_ENV='TSN_X=1'   extra environment for tsn build
set -u
O=/data/home/census/prof-out-$$; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
s=$(date +%s)
env ${BUILD_ENV:-} TSN_NO_TYPECHECK=1 TSN_PROF=1 TSN_DEBUG_RETRY=1 TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1
echo "exit=$? time=$(( $(date +%s) - s ))s"
echo "reruns: $(grep '^\[retry\] [a-z]' $O/build.log | grep -vc missed)"
grep '^\[prof\]' $O/build.log | awk '{d=$3; sub(/^\+/,"",d); sub(/s$/,"",d); $1=$2=$3=$4=$5=""; l=$0; gsub(/^ +/,"",l); sum[l]+=d; n[l]++} END {for (l in sum) printf "%8.1f %3d %s\n", sum[l], n[l], l}' | sort -rn | head -30
rm -rf $O
