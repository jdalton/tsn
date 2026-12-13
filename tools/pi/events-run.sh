#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): cli.ts build with TSN_DEBUG_EVENTS=1 (codegen/twostage.rs); prints per pass the number of
# representation events, of units that produced any, and the events by kind (docs/REPORT-twostage.md).
set -u
O=/data/home/census/events-out-$$; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
s=$(date +%s)
env ${BUILD_ENV:-} TSN_NO_TYPECHECK=1 TSN_DEBUG_EVENTS=1 TSN_DEBUG_RETRY=1 TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1
echo "exit=$? time=$(( $(date +%s) - s ))s"
grep '^\[retry\] [a-z]' $O/build.log | grep -v missed | cut -c1-100
echo "== per pass: events, units with events, top-level/flush events"
grep '^\[event\] ' $O/build.log | awk '{p=$2; n[p]++; u[p" "$3]=1; if ($3=="-") t[p]++} END {for (k in u) {split(k,a," "); nu[a[1]]++} for (p in n) printf "pass %s: %d events, %d units, %d outside functions\n", p, n[p], nu[p], t[p]}' | sort -t' ' -k2n
echo "== events by kind (all passes)"
grep '^\[event\] ' $O/build.log | awk '{print $4}' | sort | uniq -c | sort -rn
grep -c '^\[event\] ' $O/build.log
mkdir -p /data/home/census/carry-keep; grep '^\[event\] ' $O/build.log | gzip -c > /data/home/census/carry-keep/${KEEP:-events}.events.gz; rm -rf $O
