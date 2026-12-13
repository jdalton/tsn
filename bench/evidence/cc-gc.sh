#!/bin/bash
# Same as tools/cc-gc.sh (Whippet collector, clang thin LTO, -O2), with two additions:
# target glibc 2.36 (the local glibc is newer than the remote machine's; without pinning, the built program can't run remotely); the runtime header dir is optional.
#   bench/evidence/cc-gc.sh <out.c> <output> [runtime dir, default master's rt/] [extra compile options…]
# NOGC=1: same clang, same options, but no collector (malloc build), used to separate "collector" from "different compiler".
set -e
E=$(cd "$(dirname "$0")" && pwd); TSN=$(cd "$E/../.." && pwd); ROOT=$(cd "$TSN/.." && pwd)
W=$ROOT/tsnative/gc/whippet
export PATH=$ROOT/tsnative/scriptc-try/shim:$PATH
src=$1; out=$2; RTD=${3:-$TSN/rt}; shift 2; [ $# -gt 0 ] && shift
T="-target x86_64-linux-gnu.2.36"
tmp=$(mktemp -d)
if [ "${NOGC:-}" = 1 ]; then
  clang $T -flto=thin -fno-strict-aliasing -w -O2 -ffp-contract=off -I$RTD "$@" "$src" -o "$out" -lm; exit 0
fi
clang $T -flto=thin -fno-strict-aliasing -fvisibility=hidden -w -O2 -ffp-contract=off -DTSN_GC -I$RTD -I$W/api -I$W/benchmarks \
  -DGC_CONSERVATIVE_ROOTS=1 -DGC_CONSERVATIVE_TRACE=0 -DGC_ATTRS=\"$W/api/mmc-attrs.h\" "$@" -c "$src" -o $tmp/prog.o
clang $T -flto=thin -o "$out" $TSN/rt/gc/*.o $tmp/prog.o -lpthread -lm
rm -rf $tmp
