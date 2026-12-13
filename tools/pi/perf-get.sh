#!/bin/bash
# perf for the pool machines (as tools/v2-gap.sh): Debian trixie's linux-perf and its libraries unpacked, not installed, into
# /data/home/v2gap-perf on first use. Prints the command to run it with (`$(bash tools/pi/perf-get.sh) record ...`).
PD=/data/home/v2gap-perf
if [ ! -x $PD/x/usr/bin/perf ]; then
  ( set -e; mkdir -p $PD; cd $PD
    curl -s -m 120 https://deb.debian.org/debian/dists/trixie/main/binary-amd64/Packages.xz | xz -dc > P
    fn() { awk -v p="$1" '$1=="Package:"{cur=$2} $1=="Filename:" && cur==p {print $2; exit}' P; }
    for p in linux-perf libbabeltrace1 libdebuginfod1t64 libdw1t64 libelf1t64 libnuma1 libopencsd1 libperl5.40 libpython3.13 libslang2 \
             libtraceevent1 libunwind8 libtracefs1 libjson-c5 libglib2.0-0t64 libpcre2-8-0; do
      f=$(fn $p); curl -s -m 120 -O https://deb.debian.org/debian/$f; dpkg -x $(basename $f) x; rm -f $(basename $f); done
    rm -f P; find $PWD/x -name '*.so*' -printf '%h\n' | sort -u | tr '\n' ':' > ldpath ) > /dev/null 2>&1 || { echo "perf: unpacking failed" >&2; exit 1; }
fi
echo "env LD_LIBRARY_PATH=$(cat $PD/ldpath) $PD/x/usr/bin/perf"
