#!/bin/bash
# Profile dynamic-value workloads on the remote bench machine (docs/REPORT-dynrep.md).
#   bench/dynrep/prof.sh <name>=<tsconfig.json>[@<input>] ...
# Everything runs remotely: the program's directory (sources only), this worktree's tsn binary + lib/ + rt/ are packed here and
# shipped; on the bench machine each program is compiled with `tsn build`, built with tools/cc-gc.sh (the GC build), timed (best of
# TSN_PROF_RUNS, default 3; peak RSS) next to Node (`node --experimental-strip-types <entry>`), outputs compared, then perf-recorded
# (cpu-clock). <input>: "data.json" = the sysperf JSON input (bench/compare/sys/gen/gen.ts, generated once per machine).
#   TSN_PROF_CG=sym1,sym2  call chains into these symbols (perf --call-graph dwarf)
#   TSN_PROF_TOP=N   perf report lines (default 30)      TSN_PROF_NOPERF=1  timing only      TSN_PROF_ENV="A=1 B=2"  env for the tsn run
# Packing is bounded: the source directory must be a real directory holding the tsconfig (absolute path checked), symlinks are
# archived as links (never followed), node_modules / .git / build outputs are left out, and a directory over 200 MB is refused.
# Programs needing packages from node_modules are not supported (only @types/node is shipped).
set -eu
TSN=$(cd "$(dirname "$0")/../.." && pwd)
ROOT=$(cd "$(dirname "$(git -C "$TSN" rev-parse --path-format=absolute --git-common-dir)")/.." && pwd)
MAXKB=$((200 * 1024))
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
P=$W/p; mkdir -p $P/tsn/tools $P/tsn/target/release $P/types
[[ -x $TSN/target/release/tsn ]] || { echo "prof: no target/release/tsn (tools/remote-build.sh)" >&2; exit 2; }
TYPES=""
for c in "${TSN_TYPES_NODE:-}" "$TSN/node_modules/@types/node" "$ROOT/tsn/node_modules/@types/node"; do
  [[ -n "$c" && -f "$c/index.d.ts" ]] && { TYPES=$(cd "$c" && pwd -P); break; }
done
[[ -n "$TYPES" ]] || { echo "prof: no @types/node (set TSN_TYPES_NODE)" >&2; exit 2; }
(cd "$TYPES" && tar cf - .) | tar xf - -C $P/types
{
  echo 'set -u; export PATH=$HOME/.local/bin:$PATH PYTHONPATH=/data/home/pyzig; H=$PWD'
  echo '(python3 -c "import ziglang" 2>/dev/null || [ -f /data/home/pyzig/ziglang/__init__.py ] || python3 -m pip install -q --target /data/home/pyzig ziglang==0.17.1 >&2)'
  echo 'D=/data/home/sysdata-$(sha256sum gen.ts | cut -c1-12); if [ ! -f $D/blob.bin ]; then mkdir -p $D.tmp; node --experimental-strip-types --no-warnings gen.ts $D.tmp && mv $D.tmp $D; fi'
} > $P/go.sh
for spec in "$@"; do
  n=${spec%%=*}; rest=${spec#*=}; cfg=${rest%%@*}; inp=""; [[ $rest == *@* ]] && inp=${rest#*@}
  [[ $n =~ ^[A-Za-z0-9_-]+$ ]] || { echo "prof: bad name '$n'" >&2; exit 2; }
  cfg=$(realpath -e -- "$cfg" 2>/dev/null) || { echo "prof: no such tsconfig: ${rest%%@*}" >&2; exit 2; }
  [[ -f $cfg ]] || { echo "prof: not a file: $cfg" >&2; exit 2; }
  dir=$(dirname "$cfg")
  case "$dir" in /|/home|/home/*/|/tmp|/usr*|/sys*|/proc*|/dev*|/etc*) echo "prof: refusing source directory $dir" >&2; exit 2;; esac
  # never an ancestor of the checkout root or of $HOME (a relative path that went too far up)
  case "$ROOT/" in "$dir"/*) echo "prof: refusing source directory $dir (an ancestor of $ROOT)" >&2; exit 2;; esac
  case "$HOME/" in "$dir"/*) echo "prof: refusing source directory $dir (an ancestor of \$HOME)" >&2; exit 2;; esac
  kb=$(du -sk -x --exclude=node_modules --exclude=.git "$dir" | cut -f1)
  (( kb <= MAXKB )) || { echo "prof: $dir is ${kb} KB (over $MAXKB KB without node_modules): refusing" >&2; exit 2; }
  mkdir -p $P/src-$n
  (cd "$dir" && tar cf - --exclude=node_modules --exclude=.git --exclude='*.c' --exclude='*.o' --exclude=repro .) | tar xf - -C $P/src-$n
  mkdir -p $P/src-$n/node_modules/@types/node; cp -r $P/types/. $P/src-$n/node_modules/@types/node/  # tsn knows @types/node by its path
  a=""; [[ $inp == data.json ]] && a='$D/data.json'
  ent=$(python3 -c "import json,sys;c=json.load(open(sys.argv[1]));f=c.get('files') or ['main.ts'];print(f[0])" "$cfg" 2>/dev/null || echo main.ts)
  b=$(basename "$cfg")
  cat >> $P/go.sh <<GO
echo "=== $n"
(cd src-$n && TSN_OUT=\$H/$n.c timeout 600 \$H/tsn/target/release/tsn build $b > \$H/$n.build.log 2>&1) || { echo "tsn build failed:"; grep -v '^生成' $n.build.log | head -5; }
tsn/tools/cc-gc.sh $n.c $n.bin 2>&1 | tail -3
best() { local b=999999; for i in \$(seq \${TSN_PROF_RUNS:-3}); do s=\$(date +%s%N); "\$@" > /dev/null 2>&1; e=\$(( (\$(date +%s%N)-s)/1000000 )); [ \$e -lt \$b ] && b=\$e; done; echo \$b; }
(cd src-$n && node --experimental-strip-types --no-warnings $ent $a > ../$n.node.out 2>/dev/null)
env ${TSN_PROF_ENV:-} ./$n.bin $a > $n.tsn.out 2>$n.tsn.err; echo "exit \$?"; head -c 300 $n.tsn.err
cmp -s $n.node.out $n.tsn.out && echo "output: same as node" || { echo "output: DIFFERS"; diff $n.node.out $n.tsn.out | head -5; }
echo "tsn-gc ms: \$(best env ${TSN_PROF_ENV:-} ./$n.bin $a)  rss_mb: \$(/usr/bin/time -o $n.rss -f %M env ${TSN_PROF_ENV:-} ./$n.bin $a >/dev/null 2>&1; awk '{print int(\$1/1024)}' $n.rss)"
echo "node ms: \$(cd src-$n && best node --experimental-strip-types --no-warnings $ent $a)  rss_mb: \$(cd src-$n && /usr/bin/time -o ../$n.nrss -f %M node --experimental-strip-types --no-warnings $ent $a >/dev/null 2>&1; awk '{print int(\$1/1024)}' ../$n.nrss)"
if [ -z "${TSN_PROF_NOPERF:-}" ]; then
  env ${TSN_PROF_ENV:-} perf record -q -e cpu-clock -F 10000 -o $n.perf -- ./$n.bin $a > /dev/null 2>&1
  perf report -i $n.perf --stdio --no-children --sort symbol 2>/dev/null | grep -v '^#' | grep -v '^\$' | head -${TSN_PROF_TOP:-30}
fi
for sym in \$(echo "${TSN_PROF_CG:-}" | tr , ' '); do
  [ -f $n.perfg ] || env ${TSN_PROF_ENV:-} perf record -q -e cpu-clock -F 2000 --call-graph dwarf,16384 -o $n.perfg -- ./$n.bin $a > /dev/null 2>&1
  echo "=== callers of \$sym"; perf report -i $n.perfg --stdio --no-children -S \$sym -G 2>/dev/null | grep -v '^#' | grep -v '^\$' | head -${TSN_PROF_CGN:-40}
done
GO
done
cp $TSN/target/release/tsn $P/tsn/target/release/
(cd $TSN && tar cf - --exclude=tests rt lib) | tar xf - -C $P/tsn
cp $TSN/tools/cc-gc.sh $TSN/tools/rt-libs.sh $P/tsn/tools/
cp $TSN/bench/compare/sys/gen/gen.ts $P/
for l in icu/target/release/libtsn_icu.a net/target/release/libtsn_net.a; do [[ -f $TSN/$l ]] && { mkdir -p $P/tsn/$(dirname $l); cp $TSN/$l $P/tsn/$l; }; done
kb=$(du -sk $P | cut -f1); (( kb <= 3 * MAXKB )) || { echo "prof: package is ${kb} KB: refusing" >&2; exit 2; }
# remote-run.sh leaves out node_modules and *.o (rt/gc's collector objects): ship everything as one inner tarball
mkdir -p $W/q; (cd $P && tar czf $W/q/payload.tgz .)
TSN_BENCH_MACHINE=${TSN_BENCH_MACHINE:-m_agrdzri3vw33jfhjhwba2guy5m} $TSN/tools/remote-run.sh $W/q "tar xzf payload.tgz && bash go.sh"
