#!/bin/bash
# bench/vec/build.sh [kernel...]: tsn-compile each kernel, build -O2 and -O3 -march=x86-64-v3 with
# -fopt-info-vec-all (logs in <k>/vec-O2.txt, <k>/vec-O3.txt), and compare stdout with Node.
cd "$(dirname "$0")"; V=$PWD; TSN=$(cd ../.. && pwd)
ks=${@:-$(for d in */; do [ -f $d/kernel.ts ] && echo ${d%/}; done)}
for k in $ks; do
  (cd $k
   TSN_OUT=out.c $TSN/target/release/tsn build tsconfig.json 2> tsn.err || { echo "$k: tsn failed: $(head -2 tsn.err)"; exit; }
   F="-w -fno-strict-aliasing -ffp-contract=off -I $TSN/rt"
   Z=""; grep -q __tsn_zlib_ out.c && Z="-DTSN_USE_ZLIB -lz"   # node:zlib
   gcc -O2 $F -fopt-info-vec-all=vec-O2.txt out.c -o prog $Z -lm || { echo "$k: gcc failed"; exit; }
   gcc -O3 -march=x86-64-v3 $F -fopt-info-vec-all=vec-O3.txt out.c -o prog3 $Z -lm
   [ -f node.txt ] || node --experimental-strip-types --no-warnings main.ts > node.txt 2>/dev/null
   ./prog > tsn.txt 2>/dev/null
   cmp -s tsn.txt node.txt && echo "$k: same as Node" || { echo "$k: DIFFERENT"; diff tsn.txt node.txt | head -5; })
done
