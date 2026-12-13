#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): the escape census (TSN_V2_ESC_COUNT=1, rt/tsn2_esc.h; docs/REPORT-v2stack.md) of pi's
# cli, split emission, -O1, then one print-mode turn (tools/pi/v2-print.sh, case text) on it. Dump: /data/home/census/v2esc.esc
# (summarize with tools/v2-esc.py after renaming to pi.sr.esc). NOSR=1 also builds and runs with TSN_V2_OPT=-sr (pi.nosr.esc).
set -u
JOBS=${JOBS:-16}
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
one() {   # one <name> <TSN_V2_OPT>
  S=/data/home/census/v2esc-$1; mkdir -p $S
  [ -n "${SKIP_BUILD:-}" ] && [ -x $S/prog ] || env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_OPT=$2 TSN_V2_ESC_COUNT=1 TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $S/build.log 2>&1 || { echo "build $1 failed"; tail -5 $S/build.log; return 1; }
  [ -n "${SKIP_BUILD:-}" ] && [ -x $S/prog ] || make -s -k -C $S -j$JOBS RT=$TSN_HOME/rt CFLAGS="-O1 -DTSN2_ESC=1" LIBS="$(echo $(libs $S/main.c))" > $S/make.log 2>&1 || { echo "make $1 failed"; grep -a ' error: \|undefined reference' $S/make.log | head; return 1; }
  echo "built $S/prog"
  # (through a wrapper: the print script may not pass the environment on)
  printf '#!/bin/bash\nTSN_V2_ESC_OUT=/data/home/census/pi.%s.esc exec %s "$@"\n' $1 $S/prog > $S/prog-esc; chmod +x $S/prog-esc
  rm -f /data/home/census/pi.$1.esc; PROG=$S/prog-esc CASES=text bash $TSN_HOME/tools/pi/v2-print.sh 2>&1 | tail -3
  ls -la /data/home/census/pi.$1.esc
  echo "=== begin pi.$1.esc.gz.b64"; gzip -c /data/home/census/pi.$1.esc | base64 -w0; echo; echo "=== end"
}
one sr ""
[ -n "${NOSR:-}" ] && one nosr -sr
true
