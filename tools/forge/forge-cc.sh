#!/bin/bash
# tools/forge/forge-cc.sh <glue.c> <forge.o> <exe> [gcc flags...] — link a --backend=forge program: the glue unit (the
# program's C without the functions Forge compiled, src/emit_forge.rs `glue`) compiled as one unit of a multi-unit program,
# Forge's object and its linker script (<forge.o>.ld), the runtime archive of the program's configuration
# (tools/forge/build-rt.sh) and the program's link set (tools/v2-libs.sh).
set -eu
OUTC=$1; OBJ=$2; EXE=$3; shift 3
TSN=$(cd "$(dirname "$0")/../.." && pwd); RT=$TSN/rt
LIBS=$(bash "$TSN/tools/v2-libs.sh" "$OUTC")
defs=$(grep -E '^#define TSN2_[A-Z0-9_]+ 1$' "$OUTC" | awk '{ print "-D" $2 "=1" }' | LC_ALL=C sort -u | tr '\n' ' ')
A=$("$TSN/tools/forge/build-rt.sh" $defs)
G=${OBJ%.o}.glue.o
gcc -O2 -g1 -w "$@" -DTSN2_MULTI -DTSN2_MULTI_INLINE -I "$RT" -c -o "$G" "$OUTC"
exec gcc -o "$EXE" "$G" "$OBJ" "$OBJ.ld" "$A" $LIBS -lm -Wl,--gc-sections
