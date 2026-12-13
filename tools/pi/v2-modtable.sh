#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): the design §10.5 table for pi's cli (w-v2mod), static modules off
# (TSN_V2_STATIC=0, the baseline) and on, from one tsn binary: split build, make -O2, then file size (total / stripped),
# .text, `--version` startup (best of 5) and peak RSS, module inits run at startup, static modules; `--help` / `--version`
# (and PATHS=1: pi's offline command lines) compared with Node byte for byte.
#   tools/remote-pi.sh tools/pi/v2-modtable.sh          MODES="on" to measure one mode; JOBS (make -j, default 16)
# The split directories /data/home/census/v2mod-<mode> are kept between runs (incremental make).
set -u
JOBS=${JOBS:-16}
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
NODE="node --import ./packages/coding-agent/src/experimental/source-resolver.ts packages/coding-agent/src/cli.ts"
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
best5() { local b=; for i in 1 2 3 4 5; do /usr/bin/time -f "%e %M" -o /tmp/v2mt.t "$@" > /dev/null 2>&1; t=$(tail -1 /tmp/v2mt.t); b=$(echo "$t ${b:-$t}" | awk '{ print ($1 < $3) ? $1" "$2 : $3" "$4 }'); done; echo "$b"; }
echo "== v2 module table $(date -u +%FT%TZ) tsn=$(sha1sum < $TSN | cut -c1-12)"
for mode in ${MODES:-off on}; do
  S=/data/home/census/v2mod-$mode; mkdir -p $S
  st=""; [ $mode = off ] && st=0
  /usr/bin/time -f "%e s, %M KB" -o $S.time env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_STATIC=$st TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_V2_STATS=1 TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $S.log 2>&1 || { echo "$mode: build failed"; tail -5 $S.log; continue; }
  /usr/bin/time -f "%e s" -o $S.mtime make -s -k -C $S -j$JOBS RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $(libs $S/main.c))" > $S.make 2>&1 || { echo "$mode: make failed"; grep -a ' error: \|undefined reference' $S.make | head; continue; }
  P=$S/prog; strip -o $S/prog.stripped $P
  text=$(size -A $P | awk '$1 == ".text" { printf "%.1f", $2 / 1048576 }')
  v=$(best5 $P --version); h=$(best5 $P --help)
  echo "$mode: $(grep -a 'modules static' $S.log) | build $(cat $S.time), make -O2 $(cat $S.mtime)"
  echo "$mode: file $(( $(wc -c < $P) / 1048576 )) MB, stripped $(( $(wc -c < $S/prog.stripped) / 1048576 )) MB, .text $text MB, inits run at startup $(grep -c 'tsn2_tla_main = ' $S/main.c), static-module startup fns $(cat $S/*.c | grep -c '^static void si_')"
  echo "$mode: --version best of 5 $(echo $v | awk '{ printf "%s s, peak RSS %.1f MB", $1, $2 / 1024 }'); --help $(echo $h | awk '{ printf "%s s, peak RSS %.1f MB", $1, $2 / 1024 }')"
  CASES=("--help" "--version")
  [ -n "${PATHS:-}" ] && CASES+=("--list-models" "list" "--bogus-flag" "-p hello" "install --help" "auth --help" "--mode nope -p x" "--export /nonexistent.jsonl")
  for args in "${CASES[@]}"; do
    RUN_ENV="HOME=$S.home PI_OFFLINE=1"; [ "$args" = "--help" ] || [ "$args" = "--version" ] && RUN_ENV=""
    rm -rf $S.home; mkdir -p $S.home; env $RUN_ENV timeout 60 $NODE $args > $S.node 2>&1 < /dev/null; echo "exit $?" >> $S.node
    rm -rf $S.home; mkdir -p $S.home; env $RUN_ENV timeout 60 $P $args > $S.tsn 2>&1 < /dev/null; echo "exit $?" >> $S.tsn
    if cmp -s $S.node $S.tsn; then echo "$mode: SAME $args"; else echo "$mode: DIFF $args"; diff $S.node $S.tsn | head -10; fi
  done
done
