#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): census of packages/coding-agent/src/cli.ts's module closure (the program of
# tsconfig.tsn-cli.json: every file the entry reaches). Extra env (e.g. TSN_CENSUS_TOP=80) can be given as CENSUS_ENV.
set -u
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
env ${CENSUS_ENV:-} /usr/bin/time -f "census: %e s, %M KB" $TSN census tsconfig.tsn-cli.json 2>/data/home/census/pim2-census.err
rc=$?; tail -5 /data/home/census/pim2-census.err; exit $rc
