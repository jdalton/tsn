#!/bin/bash
# tools/forge/forge-cc.sh <glue.c> <forge.o> <exe> [gcc flags...] — link a --backend=forge program: the glue unit (the
# program's C without the functions Forge compiled, src/emit_forge.rs `glue`) compiled as one unit of a multi-unit program,
# Forge's object and its linker script (<forge.o>.ld), the regular expression matchers' units (<forge.o>.rx/*.c, compiled
# in parallel with the glue, each cached by content in $TSN_CACHE_DIR/forge-rx), the runtime archive of the program's
# configuration (tools/forge/build-rt.sh) and the program's link set (tools/v2-libs.sh).
set -eu
OUTC=$1; OBJ=$2; EXE=$3; shift 3
TSN=$(cd "$(dirname "$0")/../.." && pwd); RT=$TSN/rt
LIBS=$(bash "$TSN/tools/v2-libs.sh" "$OUTC")
defs=$(grep -E '^#define TSN2_[A-Z0-9_]+ 1$' "$OUTC" | awk '{ print "-D" $2 "=1" }' | LC_ALL=C sort -u | tr '\n' ' ')
A=$("$TSN/tools/forge/build-rt.sh" $defs)
G=${OBJ%.o}.glue.o
gcc -O2 -g1 -w "$@" -DTSN2_MULTI -DTSN2_MULTI_INLINE -I "$RT" -c -o "$G" "$OUTC" &
GLUE=$!
RXO=()
if [ -d "$OBJ.rx" ]; then
  C=${TSN_CACHE_DIR:-$HOME/.cache/tsn}/forge-rx; mkdir -p "$C"
  # the key: the unit, the header it includes, the compiler and the flags
  salt=$( (gcc --version | head -1; echo "$*"; cat "$RT/tsn2_rxm.h") | sha1sum | cut -c1-40)
  todo=()
  for f in "$OBJ.rx"/*.c; do
    k=$( (echo "$salt"; cat "$f") | sha1sum | cut -c1-40)
    RXO+=("$C/$k.o")
    [ -f "$C/$k.o" ] || todo+=("$f=$C/$k.o")
  done
  if [ ${#todo[@]} -gt 0 ]; then
    printf '%s\n' "${todo[@]}" | xargs -P "$(nproc)" -I{} sh -c 'f=${1%%=*}; o=${1#*=}; shift; gcc -O2 -w "$@" -I "'"$RT"'" -c -o "$o.$$" "$f" && mv "$o.$$" "$o"' _ {} "$@"
  fi
fi
wait $GLUE
exec gcc -o "$EXE" "$G" "$OBJ" "$OBJ.ld" "${RXO[@]}" "$A" $LIBS -lm -Wl,--gc-sections
