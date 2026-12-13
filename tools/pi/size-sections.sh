#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): pi's split -O2 build (as tools/pi/v2-footprint.sh builds it), then where its bytes come from
# (tools/pi/v2-size-sections.py: every section by source) and `--version` start-up, best of 5.
#   DIR (default /data/home/census/v2size-split), SKIP_BUILD=1, BUILD_EXTRA (environment for tsn build), CFLAGS_EXTRA (more gcc flags)
set -u
D=${DIR:-/data/home/census/v2size-split}; JOBS=${JOBS:-16}
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
if [ -z "${SKIP_BUILD:-}" ]; then
  rm -rf $D; mkdir -p $D
  env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib ${BUILD_EXTRA:-} TSN_V2_SPLIT=$D TSN_V2_CACHE=$D.cache TSN_OUT=$D/main.c $TSN build tsconfig.tsn-cli.json > $D/build.log 2>&1 || { echo "build failed"; tail -5 $D/build.log; exit 1; }
  make -s -k -C $D -j$JOBS RT=$TSN_HOME/rt CFLAGS="-O2 ${CFLAGS_EXTRA:-}" LIBS="$(echo $(libs $D/main.c))" > $D/make.log 2>&1 || { echo "make failed"; grep -a ' error: \|undefined reference' $D/make.log | head; exit 1; }
fi
P=$D/prog
best=; for i in 1 2 3 4 5; do /usr/bin/time -f "%e" -o $D/t1.txt $P --version > /dev/null 2>&1; t=$(tail -1 $D/t1.txt); best=$(echo "$t ${best:-$t}" | awk '{ print ($1 < $2) ? $1 : $2 }'); done
echo "--version best of 5: $best s"
python3 $TSN_HOME/tools/pi/v2-size-sections.py $P --c $D --rt $TSN_HOME/rt --icu $TSN_HOME/icu/target/release/libtsn_icu.a --net $TSN_HOME/net/target/release/libtsn_net.a --top 40 --json $D/sections.json
