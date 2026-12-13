#!/bin/bash
# Rebuild the Whippet collector objects in rt/gc/ from the vendored sources rt/gc/whippet/{api,src} and the embedder
# rt/gc/tsn-embedder.h (docs/REPORT-pgc.md, docs/REPORT-gc2.md). tsn's changes to Whippet are made in the vendored sources (marked "tsn:";
# the heap-headroom rule of master's former rt/gc/whippet-heap-headroom.patch is in src/growable-heap-sizer.h):
#   tsn.heap-conservative-mmc.gc.o, tsn.gc-ephemeron.o, tsn.gc-finalizer.o, gc-options.o, gc-platform.o, gc-stack.o, gc-tracepoint.o
#   tools/gc-objs.sh            build on the remote bench machine (zig clang 0.17.1, the compiler cc-gc.sh uses) and fetch
#   tools/gc-objs.sh --local    build here with tsnative/scriptc-try/shim/clang
# Thin-LTO bitcode: the objects must be built by the same LLVM as the one linking them (zig 0.17.1).
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
ROOT=$(cd "$TSN/.." && pwd); WH=$TSN/rt/gc/whippet
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
mkdir -p $W/p/wh $W/p/out
cp -r $WH/api $WH/src $W/p/wh/; mkdir -p $W/p/wh/benchmarks; cp $WH/benchmarks/*.h $W/p/wh/benchmarks/; cp $TSN/rt/gc/tsn-embedder.h $W/p/wh/benchmarks/
cat > $W/p/go.sh <<'GO'
set -eu
H=$(pwd); CC=${CC:-"python3 -m ziglang cc -target x86_64-linux-gnu"}
F="-Wall -flto=thin -fno-strict-aliasing -fvisibility=hidden -Wno-unused -O2 -g -I$H/wh/api -I$H/wh/benchmarks -DNDEBUG -DGC_CONSERVATIVE_ROOTS=1 -DGC_CONSERVATIVE_TRACE=0 -DGC_ATTRS=\"$H/wh/api/mmc-attrs.h\" -DGC_EMBEDDER=\"$H/wh/benchmarks/tsn-embedder.h\""
$CC $F -c wh/src/mmc.c -o out/tsn.heap-conservative-mmc.gc.bc
$CC $F -c wh/src/gc-ephemeron.c -o out/tsn.gc-ephemeron.bc
$CC $F -c wh/src/gc-finalizer.c -o out/tsn.gc-finalizer.bc
for f in gc-options gc-stack gc-tracepoint; do $CC $F -c wh/src/$f.c -o out/$f.bc; done
$CC $F -c wh/src/gc-platform-gnu-linux.c -o out/gc-platform.bc
cd out && tar czf ../objs.tgz *.bc && base64 -w0 ../objs.tgz && echo
GO
if [[ ${1:-} == --local ]]; then
  (cd $W/p && CC="$ROOT/tsnative/scriptc-try/shim/clang" PATH=$ROOT/tsnative/scriptc-try/shim:$PATH bash go.sh) > $W/b64
else
  "$TSN/tools/remote-run.sh" $W/p 'PATH=$HOME/.local/bin:$PATH bash go.sh 2>err.txt || { cat err.txt; exit 1; }' > $W/b64
fi
grep -E '^[A-Za-z0-9+/=]{100,}$' $W/b64 | tail -1 | base64 -d > $W/objs.tgz || { cat $W/b64 >&2; exit 1; }
mkdir -p $W/o && tar xzf $W/objs.tgz -C $W/o || { echo "gc-objs.sh: no objects came back; the build said:" >&2; grep -vE '^[A-Za-z0-9+/=]{100,}$' $W/b64 | head -40 >&2; exit 1; }
rm -f $TSN/rt/gc/tsnprog.*.o
for f in $W/o/*.bc; do b=$(basename $f .bc); mv $f $TSN/rt/gc/$b.o; done
ls -la $TSN/rt/gc/
