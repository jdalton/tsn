#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): how many of pi cli's modules are static (src/modeval.rs, design §10.2),
# and where evaluation stopped for the others (first operation, by count). Build only (no C compile).
#   tools/remote-pi.sh tools/pi/v2-modstatic.sh
set -u
O=/data/home/census/v2mod-out; rm -rf $O; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
/usr/bin/time -f "%e s, %M KB" -o $O/time.txt env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_STATS=static TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1
echo "tsn build: exit $?, $(tail -1 $O/time.txt)"
grep -a '^v2: .* modules static\|^v2 static:' $O/build.log | head -${TOP:-40}
