#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): stack allocation (TSN_V2_OPT=stack, src/mir_escape.rs; docs/REPORT-v2stack.md)
# on pi's cli, split emission, -O1: built as it is, with `stack`, and with `stack,checkproofs` (TSN2_VERIFY: the escape net,
# rt/tsn2_stk.h); per build the .text size (size -A) and one print-mode turn (tools/pi/v2-print.sh, case text) against Node.
#   VARIANTS="def stk vfy" (a subset), JOBS (make -j, default 16)
set -u
JOBS=${JOBS:-16}
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
one() {   # one <name> <TSN_V2_OPT>
  S=/data/home/census/v2stack-$1; mkdir -p $S
  env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_OPT=$2 TSN_V2_STATS=1 TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $S/build.log 2>&1 || { echo "$1: build failed"; tail -5 $S/build.log; return 1; }
  grep -a "^v2 stack:" $S/build.log | sed "s/^/$1: /"
  make -s -k -C $S -j$JOBS RT=$TSN_HOME/rt LIBS="$(echo $(libs $S/main.c))" > $S/make.log 2>&1 || { echo "$1: make failed"; grep -a ' error: \|undefined reference' $S/make.log | head; return 1; }
  echo "$1: .text $(size -A $S/prog | awk '$1 == ".text" { print $2 }') bytes"
  PROG=$S/prog CASES=text bash $TSN_HOME/tools/pi/v2-print.sh 2>&1 | tail -3 | sed "s/^/$1: /"
}
for v in ${VARIANTS:-def stk vfy}; do
  case $v in
    def) one def "" ;;
    stk) one stk stack ;;
    vfy) one vfy stack,checkproofs ;;
  esac
done
true
