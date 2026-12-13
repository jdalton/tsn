#!/bin/bash
# v2-rtheat.sh — the runtime heat marks of the one-file build, rt/tsn2_rtheat.h (docs/ago-v2.md "Runtime heat marks"), from the
# shipped profile rt/prof/rt.gcda (trained only on workloads outside the library table).
#
#   TSN_BENCH_MACHINE=<pool machine with gcc 14.2> tools/v2-rtheat.sh [--out FILE.h] [--profile FILE.gcda]
#
# The runtime unit (rt/tsn2_rt.c, every link set) is compiled with the profile as tools/v2-rtpgo-cc.sh compiles it
# (-ffunction-sections, no partial training) and gcc's own verdict is read off the object's sections: a function in
# .text.unlikely.<f> is one no training workload entered (cold), one in .text.hot.<f> is hot, one in .text.<f> was entered
# (by default only the entered ones are marked: aligned to 64);
# the functions gcc found no profile for or whose profile no longer fits (-Wmissing-profile, coverage-mismatch) get no mark.
# tools/v2-rtheat.py then writes the header: the marks as redeclarations of the runtime's functions, each under the link-set
# conditions that define it (gcc -aux-info per configuration, local). Run after every retraining of rt.gcda (tools/v2-rtprof.sh).
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
M=${TSN_BENCH_MACHINE:?TSN_BENCH_MACHINE: a pool machine}; IBX="python3 $TSN/tools/ibx.py"
OUT=$TSN/rt/tsn2_rtheat.h; P=$TSN/rt/prof/rt.gcda
while [ $# -gt 0 ]; do case $1 in --out) OUT=$2; shift 2;; --profile) P=$2; shift 2;; *) echo "usage: v2-rtheat.sh [--out FILE.h] [--profile FILE.gcda]"; exit 2;; esac; done
W=$(mktemp -d); trap 'rm -rf $W' EXIT
N=rtheat-$$
DEFS="-DTSN2_CTR=1 -DTSN2_ICU=1 -DTSN2_ICUSEG=1 -DTSN2_NET=1 -DTSN2_ZLIB=1 -DTSN2_HTTP=1 -DTSN2_WASM=1 -DTSN2_SQLITE=1 -DTSN2_OSSL=1 -DTSN2_RELEGACY=1"
mkdir -p $W/$N && cp -r "$TSN/rt" $W/$N/rt && rm -f $W/$N/rt/tsn2_rtheat.h && : > $W/$N/rt/tsn2_rtheat.h && cp "$P" $W/$N/rt.gcda
cat > $W/$N/r.sh <<SH
cd \$(dirname \$0) && ln -s rt v2
gcc -O2 -Wmissing-profile -Wcoverage-mismatch $DEFS -DTSN2_MULTI -DTSN2_RT_IMPL -I v2 -I rt -ffunction-sections -fdata-sections -fprofile-use -fprofile-correction -Wno-error=coverage-mismatch -c v2/tsn2_rt.c -o rt.o 2> err.txt || { echo "the runtime unit does not compile:"; grep -m5 error err.txt; exit 1; }
f() { grep "\$1" err.txt | grep -o "function ‘[^’]*’" | sed 's/function ‘//; s/’//' | sort -u; }
{ f 'not found in profile data'; f 'control flow of function\|number of counters'; } | sed 's/^/none /'
readelf -SW rt.o | grep -o ' \.text\.[^ ]*' | sed 's/^ //' | while read s; do
  case \$s in .text.unlikely.*) echo "cold \${s#.text.unlikely.}";; .text.hot.*) echo "hot \${s#.text.hot.}";; .text.startup.*) ;; .text.*) echo "warm \${s#.text.}";; esac
done
SH
tar czf $W/$N.tgz -C $W $N; $IBX put $M $W/$N.tgz /data/home/$N.tgz
$IBX exec $M "cd /data/home && tar xzf $N.tgz && bash $N/r.sh; rc=\$?; rm -rf /data/home/$N /data/home/$N.tgz; exit \$rc" 900 > $W/classes.txt
python3 "$TSN/tools/v2-rtheat.py" --classes $W/classes.txt --rt "$TSN/rt" --out "$OUT"
