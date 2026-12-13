#!/bin/bash
# Locally build out.c against a given rt into a GC-linked executable (like tools/cc-gc.sh, but the rt dir is selectable), for ab.sh to use directly.
#   bench/rtperf/ab-gc.sh <rt dir> out.c prog
set -e
TSN=$(cd "$(dirname "$0")/../.." && pwd)
ROOT=$(cd "$TSN/.." && pwd)
W=$ROOT/tsnative/gc/whippet
export PATH=$ROOT/tsnative/scriptc-try/shim:$PATH
RT=$(cd "$1" && pwd); src=$2; out=$3
tmp=$(mktemp -d)
clang -flto=thin -fno-strict-aliasing -fvisibility=hidden -w -O2 -ffp-contract=off -DTSN_GC -I$RT -I$W/api -I$W/benchmarks \
  -DGC_CONSERVATIVE_ROOTS=1 -DGC_CONSERVATIVE_TRACE=0 -DGC_ATTRS=\"$W/api/mmc-attrs.h\" -c "$src" -o $tmp/prog.o
clang -flto=thin -o "$out" $TSN/rt/gc/*.o $tmp/prog.o -lpthread -lm
rm -rf $tmp
