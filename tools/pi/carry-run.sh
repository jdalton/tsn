#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): build packages/coding-agent/src/cli.ts with TSN_DEBUG_CARRY=1 TSN_DEBUG_RETRY=1
# TSN_STATS=1 and print the passes, the time and the final carried fact set (sorted [carry] dict/merge lines, see
# docs/REPORT-ws2b.md: seeds must be a subset of the final set, and the final set must equal master's).
#   BUILD_ENV='TSN_X=1'   extra environment for tsn build
set -u
O=/data/home/census/carry-out-$$; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
s=$(date +%s)
env ${BUILD_ENV:-} TSN_NO_TYPECHECK=1 TSN_DEBUG_CARRY=1 TSN_DEBUG_RETRY=1 TSN_STATS=1 TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1
echo "exit=$? time=$(( $(date +%s) - s ))s"
grep -c '^\[retry\]' $O/build.log | sed 's/^/reruns: /'
grep '^\[retry\]' $O/build.log | cut -c1-160
grep '^\[stats\] codegen reruns' $O/build.log
grep '^error\[' $O/build.log | sed -E 's/⟦[^⟧]*⟧//g' | sort > $O/err; echo "errors: $(wc -l < $O/err), md5 $(md5sum < $O/err | cut -c1-12)"; sed 's/^/E /' $O/err | cut -c1-300
echo "== carry (in pass order)"
grep -E '^\[(retry|carry|seed)\]' $O/build.log | cut -c1-400 | sed 's/^/C /'
echo "== final"
grep '^\[final\] ' $O/build.log | sed 's/^/F /'
mkdir -p /data/home/census/carry-keep; gzip -c $O/build.log > /data/home/census/carry-keep/${KEEP:-last}.log.gz; rm -rf $O
