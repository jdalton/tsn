#!/bin/bash
# tools/forge/build-rt.sh <defs...>  — build (once, cached) libtsn_rt.a for --backend=forge: the multi-unit runtime unit
# (rt/tsn2_rt.c, -DTSN2_MULTI -DTSN2_RT_IMPL, as tools/v2-rtpgo-cc.sh) plus the generated extern wrappers of the static
# inline helpers (tools/forge/gen_shim.py: tsn2x_*). Prints the archive path. defs: e.g. -DTSN2_CTR=1 -DTSN2_GETM_PROTO=1
set -eu
# the C compiler: gcc on Linux, the system's clang on macOS; TSN_FORGE_CC: a cross compiler (aarch64-linux-gnu-gcc)
OS=$(uname -s)
if [ "$OS" = Darwin ]; then CC=${TSN_FORGE_CC:-cc}; US=_; else CC=${TSN_FORGE_CC:-gcc}; US=; fi
ARCHF=()
if [ -n "${TSN_FORGE_PREBUILT:-}" ] && [ "$OS" = Linux ] && [ "$(uname -m)" = x86_64 ] && [ -z "${TSN_FORGE_CC:-}" ]; then
  # Portable baseline x86-64 for release tarballs: avoids AVX2/x86-64-v3 SIGILL on older CPUs and ensures
  # !defined(__AVX__) fast-call symbols (tsn2p_get_fast / tsn2p_set_fast / tsn2p_pcall_tramp) are present for baseline callers.
  ARCHF=(-march=x86-64)
fi
hsh() { if command -v md5sum > /dev/null; then md5sum; else md5 -r; fi; }
TSN=$(cd "$(dirname "$0")/../.." && pwd); RT=$TSN/rt
defs=$(printf '%s\n' "$@" | LC_ALL=C sort -u | tr '\n' ' ')
D=${TSN_FORGE_RTCACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/tsn/forge-rt}
mkdir -p "$D"
# (a stamp per checkout and configuration: its archive while nothing the key reads is newer than it — the hash of the
# runtime's text was 70 ms of every link; a compiler upgraded in place is not seen, remove $D/stamp-* then)
S=$D/stamp-$( (echo "$TSN"; echo "$defs"; echo "${TSN_FORGE_CC:-}"; command -v "$CC" || true; echo "${ARCHF[*]:-}") | hsh | cut -c1-16)
if [ -z "${TSN_FORGE_PREBUILT:-}" ] && [ -f "$S" ]; then
  A=$(cat "$S")
  # A tar overlay can restore old mtimes. Compare input ctime as well
  # against the stamp's mtime. A failed scan must take the hash path.
  if [ -f "$A" ] && [ -f "$A.syms" ] &&
     changed=$(find "$RT" "$TSN/tools/forge/gen_shim.py" "$TSN/tools/forge/build-rt.sh" \
       \( -newer "$S" -o -newercm "$S" \) ! -name '*.gcda' ! -path "$RT/prof/*" -print 2>/dev/null) &&
     [ -z "$changed" ]; then echo "$A"; exit 0; fi
fi
# Preserve the start time across both the write and the atomic rename:
# changes during hashing or compilation must invalidate the next lookup.
St=$(mktemp -d "$D/stamp.XXXXXX"); trap 'rm -rf "$St"' EXIT
touch "$St/start"
stamp() {
  echo "$1" > "$St/path"
  touch -r "$St/start" "$St/path"
  mv -f "$St/path" "$S"
}
# the key: the runtime's text, the generator, this script, the configuration (hs) and the compiler (h)
hs=$(set -eo pipefail; (cd "$RT"; find . -type f ! -name '*.gcda' ! -path './prof/*' | LC_ALL=C sort | while read -r f; do echo "$f"; cat "$f"; done; cat "$TSN/tools/forge/gen_shim.py" "$TSN/tools/forge/build-rt.sh"; echo "$defs") | hsh | cut -c1-16)
# a release ships the archive of the default configuration (tools/package-release.sh: <tsn>/forge-rt/): any C compiler
# of the platform links it, so no compiler (nor python3, for the generator) is needed for it here
P=$TSN/forge-rt/libtsn_rt-$hs.a
if [ -z "${TSN_FORGE_CC:-}" ] && [ -z "${TSN_FORGE_PREBUILT:-}" ] && [ -f "$P" ] && [ -f "$P.syms" ]; then stamp "$P"; echo "$P"; exit 0; fi
h=$( (echo "$hs"; $CC --version | head -1; echo "${ARCHF[*]:-}") | hsh | cut -c1-16)
A=$D/libtsn_rt-$h.a
if [ ! -f "$A" ]; then
  ( command -v flock > /dev/null && flock 9  # (macOS has no flock: two builds at once both build; the mv's are atomic)
    [ -f "$A" ] && exit 0
    t=$(mktemp -d "$D/b.XXXXXX")
    printf '#include "tsn2.h"\n#include "tsn2_node.h"\n' > "$t/s.c"
    $CC -E -P -w ${ARCHF[@]+"${ARCHF[@]}"} $defs -DTSN2_MULTI -I "$RT" "$t/s.c" -o "$t/s.i"
    python3 "$TSN/tools/forge/gen_shim.py" "$t/s.i" "$t/shim.c" 2>/dev/null
    $CC -O2 -ffp-contract=off -g1 -w ${ARCHF[@]+"${ARCHF[@]}"} $defs -DTSN2_MULTI -I "$RT" -ffunction-sections -fdata-sections -c "$t/shim.c" -o "$t/shim.o" &
    $CC -O2 -ffp-contract=off -g1 -falign-functions=64 -w ${ARCHF[@]+"${ARCHF[@]}"} $defs -DTSN2_MULTI -DTSN2_RT_IMPL -I "$RT" -ffunction-sections -fdata-sections -c "$RT/tsn2_rt.c" -o "$t/rt.o"
    wait
    ar rcs "$t/lib.a" "$t/rt.o" "$t/shim.o"
    # the names src/emit_forge.rs resolves: `x <name>` a static inline helper (called as its tsn2x_ wrapper), `f <name>` an
    # extern function or variable of the runtime unit
    { sed -n 's/^.* tsn2x_[A-Za-z0-9_]*(.*{ \(return \)\{0,1\}\([A-Za-z0-9_]*\)(.*$/x \2/p' "$t/shim.c"
      nm -g --defined-only "$t/rt.o" | awk -v us="$US" '$3 != "" { n = $3; if (us != "" && substr(n, 1, 1) == us) n = substr(n, 2); print "f " n }'; } > "$t/syms"
    mv -f "$t/syms" "$A.syms"
    mv -f "$t/lib.a" "$A"; rm -rf "$t" ) 9> "$D/lock-$h"
  rm -f "$D/lock-$h"
fi
# tools/package-release.sh: keep it as the release's prebuilt archive (TSN_FORGE_PREBUILT=<tsn>/forge-rt)
if [ -n "${TSN_FORGE_PREBUILT:-}" ]; then
  mkdir -p "$TSN_FORGE_PREBUILT"; cp "$A" "$TSN_FORGE_PREBUILT/libtsn_rt-$hs.a"; cp "$A.syms" "$TSN_FORGE_PREBUILT/libtsn_rt-$hs.a.syms"
fi
stamp "$A"
echo "$A"
