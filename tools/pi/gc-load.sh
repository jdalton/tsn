#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): the pi long-run load for the GC measurements (docs/REPORT-gc3.md).
# Builds tests/pirun/<PROG> (default agent/tool_loop_long) in the GC build (tools/cc-gc.sh) and runs it RUNS times (default 3)
# with TSN_STATS=1; prints wall time, max RSS and the collector's statistics line per run, and the census when CENSUS=1
# (a TSN_GC_SITES build run with TSN_GC_CENSUS=1). ARGS: the program's arguments (default: none, the program's own default).
#   tools/remote-pi.sh tools/pi/gc-load.sh
#   tools/remote-pi.sh -c 'CENSUS=1 bash $TSN_HOME/tools/pi/gc-load.sh'
set -u
PROG=${PROG:-agent/tool_loop_long}; RUNS=${RUNS:-3}
pkg=${PROG%%/*}; name=${PROG#*/}
d=/data/home/pi-mono/packages/$pkg/.tsn-gcload/$name
rm -rf $d; mkdir -p $d; cp $TSN_HOME/tests/pirun/$PROG.ts $d/main.ts || exit 1
echo '{ "extends": "../../../../tsconfig.json", "compilerOptions": { "noEmit": true, "allowImportingTsExtensions": true, "verbatimModuleSyntax": false, "types": ["node"] }, "files": ["main.ts"], "include": [] }' > $d/tsconfig.json
(cd $d && env $(sed -n "s#^// pirun-env: ##p" $d/main.ts | head -1) TSN_OUT=out.c timeout 600 $TSN build tsconfig.json > build.log 2>&1) || { echo "tsn build failed"; head -20 $d/build.log; exit 1; }
# zig's clang for cc-gc.sh (as bench/sysperf/run.sh)
python3 -c 'import ziglang' 2>/dev/null || [ -f /data/home/pyzig/ziglang/__init__.py ] || python3 -m pip install -q --target /data/home/pyzig ziglang==0.17.1 >&2
export PYTHONPATH=/data/home/pyzig
extra=""; env=TSN_STATS=1
if [ "${CENSUS:-}" = 1 ]; then extra="-DTSN_GC_SITES -g"; export TSN_LDFLAGS=-g; env="TSN_STATS=1 TSN_GC_CENSUS=1"; fi
TSN_WHIPPET=$TSN_HOME/rt/gc/whippet bash $TSN_HOME/tools/cc-gc.sh $d/out.c $d/prog $extra > $d/cc.log 2>&1 || { echo "cc-gc failed"; head -20 $d/cc.log; exit 1; }
(cd $d && PI_ROOT=/data/home/pi-mono timeout 600 node --experimental-strip-types --no-warnings --import $TSN_HOME/tests/pirun/resolve-src.mjs main.ts ${ARGS:-} > node.out 2>&1)
for i in $(seq $RUNS); do
  /usr/bin/time -f "time %e s, rss %M KB, rc %x" env $env $d/prog ${ARGS:-} > $d/out.$i 2> $d/err.$i
  echo "run $i: $(tail -1 $d/err.$i) | same=$(cmp -s $d/out.$i $d/node.out && echo yes || echo NO)"
  grep -v "^time " $d/err.$i | head -${LINES_MAX:-80}
done
