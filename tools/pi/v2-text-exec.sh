#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): which program code `pi --version` executes, in .text bytes (REPORT-v2pi §24).
#   1. the counting build (TSN_V2_FN_COUNT=1, -O1) in $C and the normal -O2 build in $N (as tools/pi/v2-fncount.sh)
#   2. `--version` on the counting build: the functions entered (count > 0)
#   3. tools/pi/text-exec-report.py: their -O2 bytes (symbols f_/e_/c_/r_<id> and gcc's clones), the top 30, by category,
#      and how many 4 KB pages / 64 KB windows of .text hold executed program code (page fault-around maps the window)
#   4. the resident text of `--version` (smaps), three runs each, of the -O2 build linked with: the default order
#      (order.ld, src/emit_c_layout.rs), no order file (make ORDERLD=), and TSN_V2_ORDER=<the counts of 2.>; each also
#      with the kernel's fault-around at 4 KB (then resident ≈ the pages touched), when that setting is writable
# SKIP_BUILD=1 reuses the builds of 1. JOBS (make -j, default 16).
set -u
C=/data/home/census/v2cnt-split; N=/data/home/census/v2o2-split; JOBS=${JOBS:-16}
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
BUILD_ENV="TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib"
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
build() {   # dir opt extra-env
  mkdir -p $1; rm -f $1/rt.o; cp $1/Makefile $1/Makefile.old 2>/dev/null
  env $BUILD_ENV $3 TSN_V2_SPLIT=$1 TSN_V2_CACHE=$1.cache TSN_OUT=$1/main.c $TSN build tsconfig.tsn-cli.json > $1/build.log 2>&1 || { echo "build $1 failed"; tail -5 $1/build.log; exit 1; }
  # other compiler flags: nothing is up to date
  cmp -s <(grep -v '^OBJS' $1/Makefile) <(grep -v '^OBJS' $1/Makefile.old) || rm -f $1/*.o
  make -s -k -C $1 -j$JOBS RT=$TSN_HOME/rt CFLAGS="$2" LIBS="$(echo $(libs $1/main.c))" > $1/make.log 2>&1 || { echo "make $1 failed"; grep -a ' error: \|undefined reference' $1/make.log | head; exit 1; }
  echo "built $1/prog ($2): $(wc -c < $1/prog) bytes"
}
if [ -z "${SKIP_BUILD:-}" ]; then
  build $C -O1 "TSN_V2_FN_COUNT=1 TSN_V2_FN_TABLE=$C/fntable.tsv"
  build $N -O2 ""
fi
nm -S $N/prog > $C/nm-O2-addr.txt
rm -f $C/counts-version.raw
TSN_V2_FN_COUNT_OUT=$C/counts-version.raw $C/prog --version > /dev/null
python3 -I $TSN_HOME/tools/pi/text-exec-report.py $C/fntable.tsv $C/counts-version.raw $C/nm-O2-addr.txt
text_rss() {   # resident kB of the program's r-x mapping at --version (the census prints smaps groups)
  rm -f $C/census-tx.txt   # (the census appends)
  TSN2_HEAP_CENSUS=1 TSN2_HEAP_CENSUS_OUT=$C/census-tx.txt $1 --version > /dev/null 2>&1
  grep -a 'program text (r-x)' $C/census-tx.txt | awk '{ print $4 " kB resident of " $6 " kB" }'
}
rss3() { echo "$(for k in 1 2 3; do text_rss $N/prog; done | sort | uniq -c | sed 's/^ *\([0-9]*\) /\1x /' | paste -sd ';')"; }
F=/sys/kernel/debug/fault_around_bytes
old=$(sudo -n cat $F 2>/dev/null)
fa() { [ -n "$old" ] && echo $1 | sudo -n tee $F > /dev/null; }
trap 'fa $old' EXIT   # the machine's setting comes back on any exit
measure() {
  echo "$1: $(rss3)"
  fa 4096 && { echo "$1, fault-around $(sudo -n cat $F): $(rss3)"; fa $old; }
}
relink() {
  t0=$(date +%s.%N)
  make -s -C $N RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $(libs $N/main.c))" "$@" > $N/make.log 2>&1 || { tail -5 $N/make.log; exit 1; }
  echo "link: $(awk "BEGIN { print $(date +%s.%N) - $t0 }") s; $(grep -c '^  \*' $N/order.ld) lines in order.ld"
}
touch $N/order.ld; relink;            measure "default order"
touch $N/order.ld; relink ORDERLD=;   measure "no order file"
env $BUILD_ENV TSN_V2_ORDER=$C/counts-version.raw TSN_V2_SPLIT=$N TSN_V2_CACHE=$N.cache TSN_OUT=$N/main.c $TSN build tsconfig.tsn-cli.json > $N/build.log 2>&1 || { tail -5 $N/build.log; exit 1; }
touch $N/order.ld; relink;            measure "TSN_V2_ORDER"
