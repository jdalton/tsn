#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): build packages/coding-agent/src/cli.ts with TSN_TWOSTAGE_STRUCT=check and print the
# repstruct check lines of every pass (docs/REPORT-repstruct.md), the passes and the time.
#   BUILD_ENV='TSN_X=1'   extra environment for tsn build
set -u
O=/data/home/census/rs-out-$$; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
s=$(date +%s)
env ${BUILD_ENV:-} TSN_TWOSTAGE_STRUCT=check TSN_NO_TYPECHECK=1 TSN_DEBUG_RETRY=1 TSN_STATS=1 TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1
echo "exit=$? time=$(( $(date +%s) - s ))s"
grep -c '^\[retry\]' $O/build.log | sed 's/^/reruns: /'
grep '^\[stats\] codegen reruns' $O/build.log
echo "== summaries"
grep '^\[repstruct\] summary' $O/build.log | cut -c1-600
echo "== last pass lines by kind"
awk '/^\[repstruct\] summary/{n++} {print n"\t"$0}' $O/build.log | grep -P '^\d+\t\[repstruct\]' > $O/rs
last=$(cut -f1 $O/rs | sort -n | tail -1)
awk -F'\t' -v L=$last '$1==L-1 || ($1==L && L==0)' $O/rs | cut -f2 | grep -v summary | awk '{print $2}' | sort | uniq -c
echo "== mismatches (last pass)"
awk -F'\t' -v L=$last '$1==L-1' $O/rs | cut -f2 | grep 'mismatch' | cut -c1-500 | head -60
echo "== artifacts sample (last pass)"
awk -F'\t' -v L=$last '$1==L-1' $O/rs | cut -f2 | grep 'artifact' | cut -c1-300 | head -60
mkdir -p /data/home/census/rs-keep; gzip -c $O/build.log > /data/home/census/rs-keep/${KEEP:-last}.log.gz; rm -rf $O
