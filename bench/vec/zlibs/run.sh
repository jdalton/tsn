# Remote side (bench/vec/zlibs): build zlib-ng (zlib-compat) from the release tarball, time system zlib vs zlib-ng.
set -e
V=2.2.4
curl -sL https://github.com/zlib-ng/zlib-ng/archive/refs/tags/$V.tar.gz | tar xz
(cd zlib-ng-$V && CFLAGS=-O2 ./configure --zlib-compat > /dev/null && make -j4 libz.so > /dev/null 2>&1 || make -j4 > /dev/null)
ls zlib-ng-$V/libz.so* | head -3
mkdir -p vec && cp harness.h vec/ 2>/dev/null || true
gcc -O2 -I. zbench.c -o zbench -ldl
./zbench /usr/lib/x86_64-linux-gnu/libz.so.1 $PWD/zlib-ng-$V/libz.so.1
