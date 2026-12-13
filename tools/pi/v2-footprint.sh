#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): pi's footprint on the normal -O2 build (REPORT-v2pi.md §20/§21), for
# before / after numbers: binary sections (size -A), relocation count, `--version` startup (best of 5), and the memory
# census (TSN2_HEAP_CENSUS=1, rt/tsn2_census.h: smaps groups, live GC heap, hidden classes, malloc) at `--version`
# and after one TUI chat turn (e2e case tui_chat).
#   DIR (default /data/home/census/v2fp-split), OPT (default -O2), JOBS (default 16), SKIP_BUILD=1, BUILD_EXTRA (more
#   environment for tsn build, e.g. TSN_V2_PIE=1)
set -u
D=${DIR:-/data/home/census/v2fp-split}; OPT=${OPT:--O2}; JOBS=${JOBS:-16}
# the settings first (docs/REPORT-v2size.md "How pi's size is measured": two numbers only compare with the same line)
echo "footprint settings: tsn $(sha1sum < $TSN | cut -c1-12) ($(cd $TSN_HOME 2>/dev/null && git rev-parse --short HEAD 2>/dev/null || echo synced tree)), OPT='$OPT', BUILD_EXTRA='${BUILD_EXTRA:-}', TSN_V2_OPT='${TSN_V2_OPT:-}', split build, $(gcc -dumpfullversion), $(uname -n)"
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
if [ -z "${SKIP_BUILD:-}" ]; then
  mkdir -p $D
  /usr/bin/time -f "%e s, %M KB" -o $D/t.txt env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib ${BUILD_EXTRA:-} TSN_V2_SPLIT=$D TSN_V2_CACHE=$D.cache TSN_OUT=$D/main.c $TSN build tsconfig.tsn-cli.json > $D/build.log 2>&1 || { echo "build failed"; tail -5 $D/build.log; exit 1; }
  echo "tsn build: $(cat $D/t.txt)"
  /usr/bin/time -f "%e s, %M KB" -o $D/t.txt make -s -k -C $D -j$JOBS RT=$TSN_HOME/rt CFLAGS="$OPT" LIBS="$(echo $(libs $D/main.c))" > $D/make.log 2>&1 || { echo "make failed"; grep -a ' error: \|undefined reference' $D/make.log | head; exit 1; }
  echo "make -j$JOBS $OPT: $(cat $D/t.txt)"
fi
P=$D/prog
echo "prog: $(wc -c < $P) bytes (+ prog.debug: $(wc -c < $P.debug 2>/dev/null || echo 0) bytes, emit_c_split.rs DEBUGSPLIT); stripped: $(strip -o $D/prog.stripped $P && wc -c < $D/prog.stripped) bytes; $(file $P | grep -o 'pie executable\|LSB executable')"
size -A $P | awk '$1 ~ /^\./ || $1 ~ /^tsn2/ { if ($2 > 1000000) printf "  %-18s %10.1f MB  %11d B\n", $1, $2 / 1e6, $2 }'
echo "  relocations: $(readelf -r $P | grep -c R_X86_64)"
best=; for i in 1 2 3 4 5; do /usr/bin/time -f "%e" -o $D/t1.txt $P --version > /dev/null 2>&1; t=$(tail -1 $D/t1.txt); best=$(echo "$t ${best:-$t}" | awk '{ print ($1 < $2) ? $1 : $2 }'); done
echo "--version startup, best of 5: $best s; peak RSS $(/usr/bin/time -f %M $P --version 2>&1 >/dev/null | tail -1) KB"
rm -f $D/census-*.txt
TSN2_GC_STATS=1 TSN2_HEAP_CENSUS=1 TSN2_HEAP_CENSUS_OUT=$D/census-version.txt $P --version > /dev/null 2> $D/gc-version.txt
TSN2_HEAP_CENSUS=1 TSN2_HEAP_CENSUS_OUT=$D/census-tui.txt CASES=tui_chat PROG=$P bash $TSN_HOME/tools/pi/v2-e2e.sh > $D/e2e-tui.log 2>&1
echo "tui_chat: $(grep -a '^e2e:' $D/e2e-tui.log)"
for w in version tui; do
  echo "== $w: $(grep -a '^gc: [0-9]' $D/gc-$w.txt 2>/dev/null | head -1 | cut -c1-100)"
  sed -n '/census smaps/,/census gc heap/p' $D/census-$w.txt | grep -v 'census gc heap'
  grep -a '^census gc heap\|^census hidden\|^census malloc' $D/census-$w.txt
done
