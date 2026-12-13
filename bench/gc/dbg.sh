#!/bin/bash
# Debug one program in the GC build on the remote bench machine: compile it with this tree's tsn, link with -g against this tree's
# rt/gc objects, run it (env: DBG_ENV, e.g. "TSN_GC_STRESS=1") and print the tail of its output; on a crash, a backtrace (gdb, or valgrind when there is no gdb).
# DBG_ARGS: the program's arguments, expanded on the remote machine (as GC_PROG_ARGS for var.sh).
# DBG_PERF=<n>: also a perf profile of a second run (top n symbols); DBG_CALLERS=<symbol>: the call graph into that symbol.
#   bench/gc/dbg.sh <prog> [extra cc-gc.sh options]      <prog> as for bench/gc/var.sh (a bench/compare lib name or bench/<dir>)
set -eu
TSN=$(cd "$(dirname "$0")/../.." && pwd); ROOT=$(cd "$TSN/.." && pwd)
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
spec=$1; shift; OPTS="$*"
if [[ -d $TSN/$spec && -f $TSN/$spec/main.ts ]]; then d=$TSN/$spec; cfg=tsconfig.json
elif [[ -d $spec && -f $spec/main.ts ]]; then d=$(cd $spec && pwd); cfg=tsconfig.json
else
  lib=$(python3 -c "
import json,sys
for l in json.load(open('$TSN/bench/compare/libs/libs.json')):
    if l['name']==sys.argv[1]: print('|'.join([l['dir'], l.get('subdir',''), l.get('as_node_module','')]))" "$spec")
  [[ -n $lib ]] || { echo "unknown program $spec" >&2; exit 2; }
  IFS='|' read ldir sub asmod <<< "$lib"; [[ $ldir == @repo/* ]] && ldir=$TSN/${ldir#@repo/} || ldir=$ROOT/$ldir
  d=$W/src/$spec; mkdir -p $d
  if [[ -n $asmod ]]; then mkdir -p $d/node_modules; ln -s $ldir $d/node_modules/$asmod
  else (cd $ldir && tar cf - --exclude=./node_modules --exclude=.git .) | (cd $d && tar xf -); [[ -e $ldir/node_modules ]] && ln -s $ldir/node_modules $d/node_modules; fi
  [[ -n $sub ]] && d=$d/$sub
  cp $TSN/bench/compare/libs/$spec/bench.ts $d/cmp-bench.ts; cp $TSN/bench/compare/libs/$spec/tsconfig.json $d/cmp-bench.tsconfig.json; cfg=cmp-bench.tsconfig.json
  mkdir -p $W/src/node_modules/@types; ln -sfn $ROOT/tsn/node_modules/@types/node $W/src/node_modules/@types/node
  [[ -e $ROOT/tsn/node_modules/undici-types ]] && ln -sfn $ROOT/tsn/node_modules/undici-types $W/src/node_modules/undici-types
fi
P=$W/p; mkdir -p $P/tools
(cd $d && TSN_OUT=$P/prog.c $TSN/target/release/tsn build $cfg > /dev/null)
[[ -n ${DBG_C:-} ]] && cp $P/prog.c "$DBG_C"   # keep the generated C (env DBG_C=<path>)
cp -r $TSN/rt $P/rt; rm -rf $P/rt/tests
for l in icu/target/release/libtsn_icu.a net/target/release/libtsn_net.a; do grep -q "tsn_$(basename $(dirname $(dirname $(dirname $l))))\.h" $P/prog.c && mkdir -p $P/$(dirname $l) && cp $TSN/$l $P/$l; done; cp $TSN/tools/cc-gc.sh $TSN/tools/rt-libs.sh $P/tools/
for o in $P/rt/gc/*.o; do mv $o ${o%.o}.gco; done   # remote-run.sh does not ship *.o
cat > $P/go.sh <<GO
export PATH=\$HOME/.local/bin:\$PATH
for o in rt/gc/*.gco; do mv \$o \${o%.gco}.o; done
TSN_LDFLAGS=-g TSN_WHIPPET=\$(pwd)/rt/gc/whippet bash tools/cc-gc.sh prog.c prog -g $OPTS > cc.log 2>&1 || { grep -E "error|undefined" cc.log | head -20; tail -5 cc.log; }
env ${DBG_ENV:-} ./prog ${DBG_ARGS:-} > out.txt 2> err.txt; rc=\$?; echo "rc=\$rc"; tail -${DBG_TAIL:-5} out.txt; tail -15 err.txt
# TSN_GC_WBCHECK reports: name the layouts (data symbols) next to each line
if grep -q "wbcheck missing" err.txt; then nm prog > nm.txt; es=\$(grep " __executable_start\$" nm.txt | cut -d" " -f1); grep "wbcheck missing" err.txt | sort -t" " -k4 -nr | head -\${DBG_WBC:-40} | while read l; do o=\$(echo "\$l" | grep -o "lay +0x[0-9a-f]*" | cut -d+ -f2); a=\$(printf "%016x" \$((o + 0x\$es))); echo "\$l  \$(grep "^\$a " nm.txt | cut -d" " -f3 | head -1)"; done; fi
for a in \$(grep -o "site +0x[0-9a-f]*" err.txt | cut -d+ -f2); do addr2line -f -i -C -e prog \$a; addr2line -f -i -C -e prog \$(printf "0x%x" \$((a + 0x\$(nm prog | grep " __executable_start\$" | cut -d" " -f1)))); done   # TSN_GC_STRICT stops in TSN_GC_SITES builds
if [ -n "${DBG_CALLERS:-}" ]; then env ${DBG_ENV:-} perf record -q -g -o perf.data ./prog ${DBG_ARGS:-} > /dev/null 2>&1; perf report -i perf.data --stdio --no-children -S ${DBG_CALLERS:-} -G 2>/dev/null | grep -v "^#" | grep -v "^\$" | head -60; fi
if [ -n "${DBG_PERF:-}" ]; then env ${DBG_ENV:-} perf record -q -o perf.data ./prog ${DBG_ARGS:-} > /dev/null 2>&1; perf report -i perf.data --stdio --no-children --sort symbol 2>/dev/null | grep -v "^#" | grep -v "^\$" | head -${DBG_PERF:-20}; fi
if [ \$rc -ge 128 ] || [ \$rc -lt 0 ]; then command -v gdb > /dev/null && env ${DBG_ENV:-} gdb -q -batch -ex run -ex bt -ex "info registers rip" ${DBG_GDB:-} ./prog 2>&1 | grep -v "^\[" | tail -40 || env ${DBG_ENV:-} valgrind -q --undef-value-errors=no ./prog 2>&1 >/dev/null | grep -A30 "Process terminating" | head -40; fi
GO
"$TSN/tools/remote-run.sh" $P "bash go.sh"
