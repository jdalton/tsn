#!/bin/bash
# tools/forge/forge-cc.sh <glue.c> <forge.o> <exe> [gcc flags...] — link a --backend=forge program: the glue unit (the
# program's C without the functions Forge compiled, src/emit_forge.rs `glue`) compiled as one unit of a multi-unit program,
# Forge's object, the regular expression matchers' units (<forge.o>.rx/*.c, compiled
# in parallel with the glue, each cached by content in $TSN_CACHE_DIR/forge-rx), the runtime archive of the program's
# configuration (tools/forge/build-rt.sh) and the program's link set (tools/v2-libs.sh). The glue is compiled to GIMPLE
# (-flto) and optimized at the link in parallel partitions (-flto=<cores>): its gcc time is the C functions Forge does
# not cover, one unit (yaml: 11.6 -> 5.1 s). TSN_FORGE_LTO=0: plain -O2 object. A glue without such functions: -O0.
set -eu
# the C compiler: gcc on Linux, the system's clang on macOS; TSN_FORGE_CC: a cross compiler (aarch64-linux-gnu-gcc) for a
# TSN_FORGE_TRIPLE build
OS=$(uname -s)
if [ "$OS" = Darwin ]; then
  export CC=${TSN_FORGE_CC:-cc}; NCPU=$(sysctl -n hw.ncpu); GC=-Wl,-dead_strip
else
  export CC=${TSN_FORGE_CC:-gcc}; NCPU=$(nproc); GC=-Wl,--gc-sections
fi
sha() { if command -v sha1sum > /dev/null; then sha1sum; else shasum -a 1; fi; }
OUTC=$1; OBJ=$2; EXE=$3; shift 3
TSN=$(cd "$(dirname "$0")/../.." && pwd); RT=$TSN/rt
LIBS=$(bash "$TSN/tools/v2-libs.sh" "$OUTC")
defs=$(grep -E '^#define TSN2_[A-Z0-9_]+ 1$' "$OUTC" | awk '{ print "-D" $2 "=1" }' | LC_ALL=C sort -u | tr '\n' ' ')
A=$("$TSN/tools/forge/build-rt.sh" $defs)
G=${OBJ%.o}.glue.o
# (clang: ThinLTO, parallel at the link by itself)
LTO=(); [ "${TSN_FORGE_LTO:-1}" = 0 ] || { [ "$OS" = Darwin ] && LTO=(-flto=thin) || LTO=(-flto); }
# (a glue whose code only runs once, src/emit_forge.rs `glue` "tsn-forge-glue: cold": -O0, no LTO, a plain link)
OPT=-O2; if grep -q '^// tsn-forge-glue: cold$' "$OUTC"; then OPT=-O0; LTO=(); fi
$CC $OPT -ffp-contract=off -g1 -w ${LTO[@]+"${LTO[@]}"} ${1+"$@"} -DTSN2_MULTI -DTSN2_MULTI_INLINE -I "$RT" -c -o "$G" "$OUTC" &
GLUE=$!
RXO=()
if [ -d "$OBJ.rx" ]; then
  C=${TSN_CACHE_DIR:-$HOME/.cache/tsn}/forge-rx; mkdir -p "$C"
  # the key: the unit, the header it includes, the compiler and the flags
  salt=$( ($CC --version | head -1; echo "$*"; cat "$RT/tsn2_rxm.h") | sha | cut -c1-40)
  todo=()
  for f in "$OBJ.rx"/*.c; do
    k=$( (echo "$salt"; cat "$f") | sha | cut -c1-40)
    RXO+=("$C/$k.o")
    [ -f "$C/$k.o" ] || todo+=("$f=$C/$k.o")
  done
  if [ ${#todo[@]} -gt 0 ]; then
    printf '%s\n' "${todo[@]}" | xargs -P "$NCPU" -I{} sh -c 'f=${1%%=*}; o=${1#*=}; shift; $CC -O2 -ffp-contract=off -w "$@" -I "'"$RT"'" -c -o "$o.$$" "$f" && mv "$o.$$" "$o"' _ {} ${1+"$@"}
  fi
fi
wait $GLUE
if [ ${#LTO[@]} != 0 ]; then
  if [ "$OS" = Darwin ]; then LTO=(-O2 -ffp-contract=off -g1 -w -flto=thin ${1+"$@"}); else LTO=(-O2 -ffp-contract=off -g1 -w -flto="$NCPU" ${1+"$@"}); fi
fi
exec $CC ${LTO[@]+"${LTO[@]}"} -o "$EXE" "$G" "$OBJ" ${RXO[@]+"${RXO[@]}"} "$A" $LIBS -lm $GC
