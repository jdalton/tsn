#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): build pi with this tree's tsn (split, OPT, default -O1) in a directory of this run's own
# and run the 40 e2e cases (tools/pi/v2-e2e.sh) against Node; prints the build's stages and the `e2e: N SAME / M DIFF` line.
#   tools/remote-build.sh --all && TSN_ANY_PROFILE=1 tools/remote-pi.sh tools/pi/v2-e2e-check.sh
# Exit status: 0 all SAME, 1 a DIFF, 2 the build failed. KEEP=1 keeps the build directory (printed). BUILD_EXTRA: more
# environment for tsn build (e.g. TSN_V2_OPT=-closed).
set -u
D=/data/home/census/e2echeck.$$.$RANDOM; OPT=${OPT:--O1}
if [ -n "${KEEP:-}" ]; then trap 'echo "build directory: $D"' EXIT; else trap 'rm -rf $D' EXIT; fi
mkdir -p $D
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 2
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
s=$(date +%s)
env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib ${BUILD_EXTRA:-} TSN_V2_SPLIT=$D TSN_OUT=$D/main.c $TSN build tsconfig.tsn-cli.json > $D/build.log 2>&1 || { echo "tsn build failed:"; grep -av '^\[prof' $D/build.log | tail -5; exit 2; }
m=$(date +%s); echo "tsn build: $((m - s)) s"
make -s -k -C $D -j16 RT=$TSN_HOME/rt CFLAGS="$OPT" LIBS="$(echo $(libs $D/main.c))" > $D/make.log 2>&1 || { echo "make failed:"; grep -a ' error: \|undefined reference' $D/make.log | head -5; exit 2; }
echo "make -j16 $OPT: $(( $(date +%s) - m )) s"
PROG=$D/prog bash $TSN_HOME/tools/pi/v2-e2e.sh > $D/e2e.log 2>&1
grep -a '^DIFF' $D/e2e.log | cut -c1-200
grep -a '^e2e:' $D/e2e.log || { echo "e2e: no result"; tail -5 $D/e2e.log; exit 2; }
grep -aq '^e2e: [0-9]* SAME / 0 DIFF' $D/e2e.log
