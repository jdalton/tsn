#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): the function census of pi (docs/REPORT-v2pi.md §20).
#   1. the counting build (TSN_V2_FN_COUNT=1, src/fncount.rs) of pi's cli in $C, -O1; its static table $C/fntable.tsv
#   2. the normal build at -O2 in $N: machine-code bytes per function from `nm -S` (symbols f_/e_/c_/r_<id>, clones too)
#   3. the whole tools/pi/v2-e2e.sh set (and --help / --version) on the counting build, counts appended to $C/counts.raw
#   4. tools/pi/toplevel-classify.mjs: every module's top level, class A / B / C
#   5. tools/pi/fncount-report.py: the tables
#   6. the memory census (TSN2_HEAP_CENSUS=1, rt/tsn2_census.h) of the -O2 build at --version and after one TUI chat
#      turn (e2e case tui_chat), and of a malloc-census build ($M, -DTSN2_MALLOC_CENSUS=1) for malloc by caller
# SKIP_BUILD=1 reuses the builds (BUILDS=M: only the malloc-census one); SKIP_E2E=1 reuses the counts; SKIP_MEM=1 no memory census. JOBS (make -j, default 16).
set -u
C=/data/home/census/v2cnt-split; N=/data/home/census/v2o2-split; M=/data/home/census/v2mc-split; JOBS=${JOBS:-16}
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
BUILD_ENV="TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib"
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
build() {   # dir opt extra-env
  mkdir -p $1
  env $BUILD_ENV $3 TSN_V2_SPLIT=$1 TSN_V2_CACHE=$1.cache TSN_OUT=$1/main.c $TSN build tsconfig.tsn-cli.json > $1/build.log 2>&1 || { echo "build $1 failed"; tail -5 $1/build.log; exit 1; }
  make -s -k -C $1 -j$JOBS RT=$TSN_HOME/rt CFLAGS="$2" LIBS="$(echo $(libs $1/main.c))" > $1/make.log 2>&1 || { echo "make $1 failed"; grep -a ' error: \|undefined reference' $1/make.log | head; exit 1; }
  echo "built $1/prog ($2): $(wc -c < $1/prog) bytes"
}
# BUILDS: which builds (C counting, N -O2, M malloc census; default all)
if [ -z "${SKIP_BUILD:-}" ]; then
  B=${BUILDS:-CNM}
  [[ $B == *C* ]] && build $C -O1 "TSN_V2_FN_COUNT=1 TSN_V2_FN_TABLE=$C/fntable.tsv"
  [[ $B == *N* ]] && build $N -O2 ""
  [[ $B == *M* ]] && [ -z "${SKIP_MEM:-}" ] && build $M "-O1 -DTSN2_MALLOC_CENSUS=1" ""
fi
nm -S --size-sort $N/prog > $C/nm-O2.txt
size -A $N/prog > $C/size-O2.txt
if [ -z "${SKIP_E2E:-}" ]; then
  rm -f $C/counts.raw
  export TSN_V2_FN_COUNT_OUT=$C/counts.raw
  $C/prog --version > /dev/null; $C/prog --help > /dev/null
  PROG=$C/prog bash $TSN_HOME/tools/pi/v2-e2e.sh > $C/e2e.log 2>&1
  unset TSN_V2_FN_COUNT_OUT
  tail -1 $C/e2e.log
  # --version alone (startup): its own counts
  rm -f $C/counts-version.raw; TSN_V2_FN_COUNT_OUT=$C/counts-version.raw $C/prog --version > /dev/null
fi
echo "dumps: $(grep -c . $C/counts.raw) lines"
awk -F'\t' '$6 == 1 { print $2 }' $C/fntable.tsv | sort -u > $C/modules.txt
TSJS=$(find $PWD -path '*/node_modules/typescript/lib/typescript.js' 2>/dev/null | head -1) node $TSN_HOME/tools/pi/toplevel-classify.mjs $C/modules.txt > $C/classes.tsv || echo "classify failed"
echo "modules: $(grep -c . $C/modules.txt); classes: $(cut -f2 $C/classes.tsv | sort | uniq -c | tr '\n' ' ')"
python3 $TSN_HOME/tools/pi/fncount-report.py $C/fntable.tsv $C/counts.raw $C/nm-O2.txt $C/counts-version.raw $C/classes.tsv
[ -n "${SKIP_MEM:-}" ] && exit 0
# 6. memory census
mem() {   # label prog
  rm -f $C/census-$1-*.txt
  TSN2_GC_STATS=1 TSN2_HEAP_CENSUS=1 TSN2_HEAP_CENSUS_OUT=$C/census-$1-version.txt $2 --version > /dev/null 2>$C/gcstats-$1-version.txt
  TSN2_HEAP_CENSUS=1 TSN2_HEAP_CENSUS_OUT=$C/census-$1-tui.txt CASES=tui_chat PROG=$2 bash $TSN_HOME/tools/pi/v2-e2e.sh > $C/e2e-mem-$1.log 2>&1
  echo "== census $1 --version (TSN2_GC_STATS: $(head -1 $C/gcstats-$1-version.txt | cut -c1-120))"; cat $C/census-$1-version.txt
  echo "== census $1 after one TUI chat turn (tui_chat: $(grep -a '^e2e:' $C/e2e-mem-$1.log))"; cat $C/census-$1-tui.txt
}
mem O2 $N/prog
mem mc $M/prog
# malloc callers named from the symbol table
python3 - $M/prog $C/census-mc-tui.txt $C/census-mc-version.txt <<'PY'
import bisect, subprocess, sys
syms = []
for l in subprocess.run(["nm", "-n", sys.argv[1]], capture_output=True, text=True).stdout.splitlines():
    f = l.split()
    if len(f) == 3 and f[1] in "tTwW":
        syms.append((int(f[0], 16), f[2]))
addrs = [a for a, _ in syms]
pie = subprocess.run(["file", "-L", sys.argv[1]], capture_output=True, text=True).stdout
base = 0 if ("pie" in pie or "shared object" in pie) else 0x400000
for p in sys.argv[2:]:
    print(f"== malloc by caller, named: {p}")
    for l in open(p):
        if l.strip().startswith("mc ") and "exe+0x" in l:
            f = l.split()
            a = int(f[3].split("+0x")[1], 16) + base
            i = bisect.bisect_right(addrs, a) - 1
            print(f"  {f[1]:>10} {f[2]:>8}  {syms[i][1] if i >= 0 else '?'}")
        elif l.strip().startswith("mc "):
            print("  " + l.strip()[3:])
PY
