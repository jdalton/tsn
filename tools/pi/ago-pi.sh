#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): AGO on pi (docs/ago-v2.md). 1. the counting build of pi's cli (TSN_V2_FN_COUNT=1,
# TSN_V2_ACC_COUNT=1, TSN_V2_DECLS, TSN_V2_OPT=-inline; split, -O1) runs the training cases of tools/pi/v2-e2e.sh (TRAIN, default the
# print / tool / session cases and two TUI cases: a subset of the e2e set) → tools/ago-profile.py: hints + dynamic-point list in $H.
# 2. pi built at -O2 without (A) and with the hints (B, TSN_V2_HINTS=$H/hints, TSN_V2_AGO=$AGO): .text, peak RSS of `--version` and
# of the tui_chat case, the whole e2e set on each.
#   SKIP_PROFILE=1 reuses $H; PROFOPT (TSN_V2_OPT of the counting build, default -inline); BUILDS="A B" (default); AGO (TSN_V2_AGO of B, default all); JOBS (make -j, default 16)
set -u
W=/data/home/census/ago-pi; H=$W/prof; JOBS=${JOBS:-16}; mkdir -p $W
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
build() {   # dir cflags env...
  local d=$1 cf=$2; shift 2; mkdir -p $d
  env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib "$@" TSN_V2_SPLIT=$d TSN_V2_CACHE=$d.cache TSN_OUT=$d/main.c $TSN build tsconfig.tsn-cli.json > $d/build.log 2>&1 || { echo "build $d failed"; tail -5 $d/build.log; return 1; }
  make -s -k -C $d -j$JOBS RT=$TSN_HOME/rt CFLAGS="$cf" LIBS="$(echo $(libs $d/main.c))" > $d/make.log 2>&1 || { echo "make $d failed"; grep -a ' error: \|undefined reference' $d/make.log | head; return 1; }
  echo "built $d/prog ($cf): $(wc -c < $d/prog) bytes"
}
if [ -z "${SKIP_PROFILE:-}" ]; then
  rm -rf $H; mkdir -p $H
  build $W/cnt "-O1 -no-pie" TSN_V2_OPT=${PROFOPT--inline} TSN_V2_FN_COUNT=1 TSN_V2_FN_TABLE=$H/fntable.tsv TSN_V2_ACC_COUNT=1 TSN_V2_DECLS=$H/decls.tsv || exit 1
  nm $W/cnt/prog > $H/nm.txt
  export TSN_V2_FN_COUNT_OUT=$H/fn.txt TSN_V2_ACC_OUT=$H/acc.txt
  CASES="${TRAIN:-oc_* tool_* sess_* tui_chat tui_tool}" PROG=$W/cnt/prog bash $TSN_HOME/tools/pi/v2-e2e.sh > $H/train.log 2>&1
  unset TSN_V2_FN_COUNT_OUT TSN_V2_ACC_OUT
  echo "training: $(tail -1 $H/train.log)"
  python3 $TSN_HOME/tools/ago-profile.py $H $H/out || exit 1
  ls $H/out/hints
fi
for v in ${BUILDS:-A B}; do
  if [ $v = A ]; then build $W/A -O2 || exit 1; else build $W/B -O2 TSN_V2_HINTS=$H/out/hints TSN_V2_AGO=${AGO:-} TSN_V2_STATS=1 || exit 1; grep -a "^v2 hints:" $W/B/build.log; fi
  P=$W/$v/prog
  echo "== $v: .text $(size -A $P | awk '$1==".text"{print $2}') bytes, file $(wc -c < $P)"
  /usr/bin/time -f "%M" -o $W/$v.rss $P --version > /dev/null 2>&1; echo "   --version peak RSS $(cat $W/$v.rss) KB"
  for r in 1 2 3; do s=$(date +%s%N); $P --version > /dev/null 2>&1; echo $(( ($(date +%s%N) - s) / 1000 )); done | sort -n | head -1 | sed 's/^/   --version best us /'
  PROG=$P bash $TSN_HOME/tools/pi/v2-e2e.sh > $W/$v.e2e 2>&1; echo "   $(tail -1 $W/$v.e2e)"
done
