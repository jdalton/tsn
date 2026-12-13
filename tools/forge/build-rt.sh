#!/bin/bash
# tools/forge/build-rt.sh <defs...>  — build (once, cached) libtsn_rt.a for --backend=forge: the multi-unit runtime unit
# (rt/tsn2_rt.c, -DTSN2_MULTI -DTSN2_RT_IMPL, as tools/v2-rtpgo-cc.sh) plus the generated extern wrappers of the static
# inline helpers (tools/forge/gen_shim.py: tsn2x_*). Prints the archive path. defs: e.g. -DTSN2_CTR=1 -DTSN2_GETM_PROTO=1
set -eu
CC=${TSN_FORGE_CC:-gcc}  # a cross compiler (aarch64-linux-gnu-gcc) for a TSN_FORGE_TRIPLE build
TSN=$(cd "$(dirname "$0")/../.." && pwd); RT=$TSN/rt
defs=$(printf '%s\n' "$@" | LC_ALL=C sort -u | tr '\n' ' ')
D=${TSN_FORGE_RTCACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/tsn/forge-rt}
mkdir -p "$D"
h=$( (cd "$RT" && find . -type f ! -name '*.gcda' ! -path './prof/*' | LC_ALL=C sort | xargs md5sum; md5sum < "$TSN/tools/forge/gen_shim.py"; md5sum < "$0"; $CC --version | head -1; echo "$defs") | md5sum | cut -c1-16)
A=$D/libtsn_rt-$h.a
if [ ! -f "$A" ]; then
  ( flock 9
    [ -f "$A" ] && exit 0
    t=$(mktemp -d "$D/b.XXXXXX")
    printf '#include "tsn2.h"\n#include "tsn2_node.h"\n' > "$t/s.c"
    $CC -E -P -w $defs -DTSN2_MULTI -I "$RT" "$t/s.c" -o "$t/s.i"
    python3 "$TSN/tools/forge/gen_shim.py" "$t/s.i" "$t/shim.c" 2>/dev/null
    $CC -O2 -ffp-contract=off -g1 -w $defs -DTSN2_MULTI -I "$RT" -ffunction-sections -fdata-sections -c "$t/shim.c" -o "$t/shim.o" &
    $CC -O2 -ffp-contract=off -g1 -falign-functions=64 -w $defs -DTSN2_MULTI -DTSN2_RT_IMPL -I "$RT" -ffunction-sections -fdata-sections -c "$RT/tsn2_rt.c" -o "$t/rt.o"
    wait
    ar rcs "$t/lib.a" "$t/rt.o" "$t/shim.o"
    # the names src/emit_forge.rs resolves: `x <name>` a static inline helper (called as its tsn2x_ wrapper), `f <name>` an
    # extern function or variable of the runtime unit
    { sed -n 's/^.* tsn2x_[A-Za-z0-9_]*(.*{ \(return \)\{0,1\}\([A-Za-z0-9_]*\)(.*$/x \2/p' "$t/shim.c"
      nm -g --defined-only "$t/rt.o" | awk '{ print "f " $3 }'; } > "$t/syms"
    mv -f "$t/syms" "$A.syms"
    mv -f "$t/lib.a" "$A"; rm -rf "$t" ) 9> "$D/lock-$h"
  rm -f "$D/lock-$h"
fi
echo "$A"
