#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): the runtime PGO of pi's split build (docs/ago-v2.md "Runtime PGO").
#   A = pi split at -O2 (as tools/pi/v2-pibench.sh builds it); G = the same with the runtime unit instrumented (make RTGEN=1),
#   run on the training set (the e2e cases of tools/pi/v2-e2e.sh; TRAIN=<cases> a subset) → $W/rt.gcda;
#   B = A's objects with the runtime unit rebuilt with that profile (make RTPROF=). Per side: .text, file size, `--version` peak
#   RSS and best time, the 40 e2e cases.
#   EXTRA=<file.gcda ...>: more profiles merged into B's (tools/v2-gcda.py: e.g. the shipped rt/prof/rt.gcda)
#   NOPART=1: B's runtime unit without -fprofile-partial-training (make RTPART=: never-entered functions optimized for size)
#   SKIP_TRAIN=1: no G, $W/rt.gcda is reused
#   SKIP_A=1: no A rebuild ($W/s must exist); OUT=<file>: B's profile is also copied there
set -u
W=/data/home/census/rtpgo-pi; JOBS=${JOBS:-16}; mkdir -p $W
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
mk() { make -s -k -C $W/s -j$JOBS RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $(libs $W/s/main.c))" "$@" > $W/make.log 2>&1 || { echo "make $* failed"; grep -a ' error: \|undefined reference' $W/make.log | head; exit 1; }; }
side() {   # side <name>: the numbers of $W/prog.<name>
  local P=$W/$1/prog
  echo "== $1: .text $(size -A $P | awk '$1 == ".text" { print $2 }') bytes, file $(wc -c < $P)"
  /usr/bin/time -f "%M" -o $W/$1.rss $P --version > /dev/null 2>&1; echo "   --version peak RSS $(cat $W/$1.rss) KB"
  for r in 1 2 3 4 5; do s=$(date +%s%N); $P --version > /dev/null 2>&1; echo $(( ($(date +%s%N) - s) / 1000 )); done | sort -n | head -1 | sed 's/^/   --version best us /'
  PROG=$P bash $TSN_HOME/tools/pi/v2-e2e.sh > $W/$1.e2e 2>&1; echo "   $(tail -1 $W/$1.e2e)"; grep -a DIFF $W/$1.e2e | head -5
}
if [ -z "${SKIP_A:-}" ]; then
  rm -rf $W/s; mkdir -p $W/s
  env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_SPLIT=$W/s TSN_OUT=$W/s/main.c $TSN build tsconfig.tsn-cli.json > $W/build.log 2>&1 || { echo "build failed"; tail -5 $W/build.log; exit 1; }
  mk; rm -rf $W/A; mkdir -p $W/A; cp $W/s/prog $W/s/prog.debug $W/A/ 2>/dev/null
fi
grep -a '^DEFS' $W/s/Makefile
if [ -z "${SKIP_TRAIN:-}" ]; then
# G: the instrumented runtime unit, the training runs
rm -f $W/s/rt.o $W/s/rt.gcda $W/s/prog; mk RTGEN=1
PROG=$W/s/prog CASES="${TRAIN:-}" bash $TSN_HOME/tools/pi/v2-e2e.sh > $W/train.log 2>&1; echo "training: $(tail -1 $W/train.log)"
[ -f $W/s/rt.gcda ] || { echo "no profile written"; exit 1; }
cp $W/s/rt.gcda $W/rt.gcda
fi
cp $W/rt.gcda $W/s/rt.gcda
python3 -I $TSN_HOME/tools/v2-gcda.py info $W/rt.gcda
if [ -n "${EXTRA:-}" ]; then python3 -I $TSN_HOME/tools/v2-gcda.py merge -o $W/rtx.gcda $W/rt.gcda $EXTRA && cp $W/rtx.gcda $W/s/rt.gcda; fi
[ -n "${OUT:-}" ] && cp $W/s/rt.gcda $OUT
# B: the runtime unit with the profile
rm -f $W/s/rt.o $W/s/prog; mk RTPROF=rt.gcda ${NOPART:+RTPART=}; rm -rf $W/B; mkdir -p $W/B; cp $W/s/prog $W/s/prog.debug $W/B/ 2>/dev/null
for v in A B; do side $v; done
