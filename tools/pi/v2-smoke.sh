#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono), from tools/v2-gate.py's pi smoke step: pi's cli.ts through the tsn front end and the
# whole v2 pipeline to C (split units, as the real build; no gcc). An internal error or a refused site fails the step.
#   OPT=<TSN_V2_OPT of the build>; RUN=1: then also compile + link (make, CFLAGS=-O0, JOBS=16) and compare `--version` with Node's
#   (off in the gate: a fresh compile of every unit takes longer than the step's budget, see REPORT-v2pi §38)
# Prints __SMOKE_RC__<exit> <seconds>, the first error line (__SMOKE_ERR__) and the log's last lines (__SMOKE_TAIL__).
set -u
O=/data/home/census/v2smoke-$$; rm -rf $O; mkdir -p $O/s; trap 'rm -rf $O' EXIT
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
s=$(date +%s)
env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_OPT="${OPT:-}" TSN_V2_SPLIT=$O/s TSN_OUT=$O/s/main.c \
  timeout ${TIMEOUT:-900} $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1
rc=$?
echo "__SMOKE_RC__$rc $(( $(date +%s) - s ))"
if [ $rc != 0 ]; then
  grep -a -m1 -E "panicked at|internal error|error TSN2V2|^error|[Ee]rror:" $O/build.log | cut -c1-400 | sed 's/^/__SMOKE_ERR__/'
  tail -n 8 $O/build.log | cut -c1-300 | sed 's/^/__SMOKE_TAIL__/'
  exit 0
fi
echo "__SMOKE_UNITS__$(ls $O/s/*.c 2>/dev/null | wc -l) $(du -sm $O/s | cut -f1)"
[ -n "${RUN:-}" ] || exit 0
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
s=$(date +%s)
make -s -k -C $O/s -j${JOBS:-16} RT=$TSN_HOME/rt CFLAGS="-O0" LIBS="$(echo $(libs $O/s/main.c))" > $O/make.log 2>&1
rc=$?
echo "__SMOKE_MAKE__$rc $(( $(date +%s) - s ))"
[ $rc = 0 ] || { grep -a -m3 ' error: \|undefined reference' $O/make.log | cut -c1-300 | sed 's/^/__SMOKE_ERR__/'; exit 0; }
a=$($O/s/prog --version 2>&1); b=$(node --import $PWD/packages/coding-agent/src/experimental/source-resolver.ts $PWD/packages/coding-agent/src/cli.ts --version 2>&1)
[ "$a" = "$b" ] && echo "__SMOKE_VERSION__same" || echo "__SMOKE_VERSION__DIFF v2: ${a:0:200} node: ${b:0:200}"
