#!/bin/bash
# Run by tools/remote-pi.sh: pi's cli through tools/pi/v2-cli.sh (build, C, run, compare), then the size of the program's
# .text (`size -A`, the code-size figure of the w-v2opt reports) and the guard census of the build (TSN_V2_STATS=guards,
# src/predict_census.rs). NO_CLI=1: only the census (no C compile).
set -u
if [ -z "${NO_CLI:-}" ]; then
  bash $TSN_HOME/tools/pi/v2-cli.sh; echo "v2-cli exit $?"
  P=/data/home/census/v2cli-out/prog
  [ -x $P ] && echo "pi cli .text: $(size -A $P | awk '$1 == ".text" { print $2 }') bytes"
fi
G=/data/home/census/v2guards; mkdir -p $G
env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_OPT=${V2_OPT:-} TSN_V2_STATS=guards TSN_V2_GUARDS_OUT=$G/g.txt TSN_OUT=$G/out.c $TSN build tsconfig.tsn-cli.json > $G/build.log 2>&1
echo "census build exit $?"; cat $G/g.txt
