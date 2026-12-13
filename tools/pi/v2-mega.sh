#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): the property-access caches (docs/REPORT-v2mega.md) on pi's cli, split emission:
# the runtime as it is (4-entry site caches, TSN2_PIC_N=4) and with 2 entries (-DTSN2_PIC_N=2, the cache before); per build
# the .text size (size -A) and one print-mode turn (tools/pi/v2-print.sh, case text) against Node.
# Round 3: picx0 = without the sites' second row (-DTSN2_PIC_XN=0), addic0 = without the store sites' transition entry (-DTSN2_SET_ADDIC=0), catcpy0 = concatenation copies by memcpy (-DTSN2_CAT_CPY=0), noinit = the compiler without the constructors' field
# runs (TSN_V2_INITRUN=0, its own emission), nomap = without the unused-map rule (TSN_V2_MAPUNUSED=0), nopick = without lit_pick (TSN_V2_LITPICK=0), nosink = closures not moved into the branch that reads them (TSN_V2_SINK=0, round 4), sink1 = closures moved but not object / array literals (TSN_V2_SINK=1), icache0 = without the fresh-key cache of tsn2_intern_str (-DTSN2_ICACHE=0); the difference to pic4 is the .text each one costs.
#   VARIANTS="pic4 pic2 picx0 addic0 catcpy0 noinit nomap nopick nosink sink1 icache0" (a subset), JOBS (make -j, default 16)
set -u
JOBS=${JOBS:-16}
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
S=/data/home/census/v2mega; mkdir -p $S
trap 'rm -rf /data/home/census/v2mega /data/home/census/v2mega.cache /data/home/census/v2mega-*' EXIT   # (any exit: the machine's /data is shared)
env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $S/build.log 2>&1 || { echo "build failed"; tail -5 $S/build.log; exit 1; }
one() {   # one <name> <extra cflags>
  rm -rf $S-$1; cp -r $S $S-$1
  make -s -k -C $S-$1 -j$JOBS RT=$TSN_HOME/rt CFLAGS="-O1 $2" LIBS="$(echo $(libs $S/main.c))" > $S-$1/make.log 2>&1 || { echo "$1: make failed"; grep -a ' error: \|undefined reference' $S-$1/make.log | head; return 1; }
  echo "$1: .text $(size -A $S-$1/prog | awk '$1 == ".text" { print $2 }') bytes"
  PROG=$S-$1/prog CASES=text bash $TSN_HOME/tools/pi/v2-print.sh 2>&1 | tail -3 | sed "s/^/$1: /"
  rm -rf $S-$1   # (1.1 GB each: the machine's /data is shared)
}
for v in ${VARIANTS:-pic4 pic2}; do
  case $v in
    pic4) one pic4 "" ;;
    pic2) one pic2 "-DTSN2_PIC_N=2" ;;
    picx0) one picx0 "-DTSN2_PIC_XN=0" ;;
    addic0) one addic0 "-DTSN2_SET_ADDIC=0" ;;
    catcpy0) one catcpy0 "-DTSN2_CAT_CPY=0" ;;
    icache0) one icache0 "-DTSN2_ICACHE=0" ;;
    noinit|nomap|nopick|nosink|sink1)   # the compiler with one switch off, its own emission
      case $v in noinit) E=TSN_V2_INITRUN=0 ;; nomap) E=TSN_V2_MAPUNUSED=0 ;; nopick) E=TSN_V2_LITPICK=0 ;; nosink) E=TSN_V2_SINK=0 ;; sink1) E=TSN_V2_SINK=1 ;; esac
      S0=$S; S=$S0-$v; rm -rf $S $S.cache; mkdir -p $S
      env TSN_V2=1 TSN_NO_TYPECHECK=1 $E TSN_LIB=$TSN_HOME/lib TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $S/build.log 2>&1 || { echo "$v: build failed"; tail -5 $S/build.log; }
      one $v ""; rm -rf $S $S.cache; S=$S0 ;;
  esac
done
rm -rf $S $S.cache
true
