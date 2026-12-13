#!/bin/bash
# v2-rtpgo-cc.sh — compile a one-file v2 program (`TSN_V2=1 tsn build` C) with the shipped PGO runtime when there is a profile for
# its runtime configuration, else exactly as one file (docs/ago-v2.md "Runtime PGO"). This is how a v2 program is compiled:
# `TSN_V2=1 tsn run` / `tsn build -o` (src/driver.rs) and tools/v2-libbench.sh call it.
#
#   tools/v2-rtpgo-cc.sh <out.c> <exe> [gcc flags...]
#
# With a profile: the program is one unit of a multi-unit program (-DTSN2_MULTI -DTSN2_MULTI_INLINE: the runtime's functions are
# C99 inline definitions it may inline, rt/tsn2_linkage.h) linked with the runtime's own unit rt/tsn2_rt.c compiled with
# -fprofile-use, -ffunction-sections and --gc-sections. The runtime is not compiled with the program: a small program's -O2
# build takes ~1 s instead of ~13 s.
# The runtime unit is compiled once and cached: V2_RTCACHE, else $TSN_EXE_CACHE/rtpgo, else $TSN_CACHE_DIR/rtpgo, else
# ${XDG_CACHE_HOME:-~/.cache}/tsn/rtpgo (the driver's cache), else ./rtcache; key = the runtime's text, the profile, gcc's version,
# the configuration, V2_RTOPT. The first program of a configuration pays for it (the runtime at -O2 with the profile: about the
# time of one one-file build); parallel first builds wait for one compile (a lock). Objects unused for 2 days are removed.
# The profile: $V2_RTPROF/rt.gcda (default rt/prof/: trained on workloads outside the library table, rt/prof/README.md) —
# one file for every runtime configuration (the program's `#define TSN2_<X> 1` lines: its link sets), merged by
# tools/v2-gcda.py; $V2_RTPROF/<key>.gcda first when there is one (<key> = md5 of the configuration's -D list, as
# tools/v2-rt-obj.sh and tools/v2-libab.sh RTM key it: a profile of that configuration alone).
# The one-file build instead: V2_RTPGO=0; no profile; a diagnostic configuration (TSN2_VERIFY, counting builds); gcc is not the release that wrote the profile (gcc
# reads only its own release's profiles); the program asked for full stacks (TSN_V2_STACKS=full) or the flags given change code
# generation for the whole program (-m..., -fsanitize..., -flto, -pg, -O0 / -Og, -fprofile...): the prebuilt unit would not have them.
# V2_RTPGO_SAY=<file>: written with the profile used, or `none`. V2_RTOPT: more flags for the runtime unit; V2_RTBASE: its
# profile flags (below).
# A stale profile (the runtime changed since the training) loses the functions whose control flow changed; the others keep theirs
# (gcc matches a function by its name and its control-flow checksum; tools/v2-libab.sh prints `profile match:` for a profile).
set -u
OUTC=${1:?usage: v2-rtpgo-cc.sh <out.c> <exe> [gcc flags...]}; EXE=${2:?usage: v2-rtpgo-cc.sh <out.c> <exe> [gcc flags...]}; shift 2
TSN=$(cd "$(dirname "$0")/.." && pwd); RT=$TSN/rt
LIBS=$(bash "$TSN/tools/v2-libs.sh" "$OUTC") || exit 1
if [ "$(uname -s)" = Darwin ]; then
  [ -n "${V2_RTPGO_SAY:-}" ] && echo none > "$V2_RTPGO_SAY"
  exec "${CC:-clang}" -O2 -ffp-contract=off -w "$@" -I "$RT" -o "$EXE" "$OUTC" $LIBS -lm
fi
defs=$(grep -E '^#define TSN2_[A-Z0-9_]+ 1$' "$OUTC" | awk '{ print "-D" $2 "=1" }' | LC_ALL=C sort -u | tr '\n' ' ')
key=$(echo "$defs" | md5sum | cut -c1-12)
P=${V2_RTPROF:-$RT/prof}/$key.gcda; [ -f "$P" ] || P=${V2_RTPROF:-$RT/prof}/rt.gcda
# (rt.gcda holds the runtime's functions of every link set; the diagnostic configurations — TSN2_VERIFY, the counting builds —
# change the functions' bodies: one file)
for d in $defs; do case $d in -DTSN2_CTR=1|-DTSN2_ICU=1|-DTSN2_ICUSEG=1|-DTSN2_NET=1|-DTSN2_ZLIB=1|-DTSN2_HTTP=1|-DTSN2_WASM=1|-DTSN2_SQLITE=1|-DTSN2_OSSL=1) ;; *) P=/nonexistent;; esac; done
# the profile is only read by the gcc release that wrote it (the gcda header's version, e.g. `B42*` = 14.2; another release ignores it
# and -fprofile-use's own unrolling and peeling would only add code): another gcc builds as one file
gv=$(gcc -dumpfullversion 2>/dev/null); gmaj=${gv%%.*}; gmin=${gv#*.}; gmin=${gmin%%.*}
want="*$gmin$((gmaj % 10))$(printf "\\$(printf %o $((65 + gmaj / 10)))")"
[ -f "$P" ] && [ "$(od -An -c -j4 -N4 "$P" | tr -d ' \n')" != "$want" ] && P=/nonexistent
for f in $LIBS "$@"; do case $f in -m*|-fsanitize*|-flto*|-pg|-O0|-Og|-fprofile*|-fno-inline-functions) P=/nonexistent;; esac; done
if [ "${V2_RTPGO:-1}" = 0 ] || [ ! -f "$P" ]; then
  [ -n "${V2_RTPGO_SAY:-}" ] && echo none > "$V2_RTPGO_SAY"
  # (the release path's one-file fallback takes the training's alignment list, rt/tsn2_rtheat.h; V2_RTPGO=0 — the build
  # without anything from the training, the contract column — does not)
  H=-DTSN2_RTHEAT; [ "${V2_RTPGO:-1}" = 0 ] && H=
  exec gcc -O2 -w $H "$@" -I "$RT" -o "$EXE" "$OUTC" $LIBS -lm
fi
D=${V2_RTCACHE:-}
for c in "${TSN_EXE_CACHE:+$TSN_EXE_CACHE/rtpgo}" "${TSN_CACHE_DIR:+$TSN_CACHE_DIR/rtpgo}" "${XDG_CACHE_HOME:+$XDG_CACHE_HOME/tsn/rtpgo}" "${HOME:+$HOME/.cache/tsn/rtpgo}" "$PWD/rtcache"; do
  [ -n "$D" ] && break
  [ -n "$c" ] && mkdir -p "$c" 2>/dev/null && [ -w "$c" ] && D=$c
done
mkdir -p "$D"
# The runtime unit's flags besides the profile (docs/REPORT-v2ago.md round 3, pool-22 under the lock): no
# -fprofile-partial-training — the functions no training workload entered are compiled for size and kept apart from the hot
# ones (0.989 of the time with it, .text -0.8 points) — and -falign-functions=64, which gcc applies to the functions it does
# not optimize for size, i.e. the ones the training entered (0.992 on top, +1.7 points): together 0.98 of the previous default
# (partial training, no loop peeling) at +0.9 points of .text, twice. V2_RTBASE replaces them (V2_RTBASE="-fprofile-partial-training
# -fno-peel-loops": the previous default, never-entered functions at -O2), V2_RTOPT adds to them.
RTF="${V2_RTBASE--falign-functions=64} ${V2_RTOPT:-}"
h=$( (cd "$RT" && find . -type f ! -name '*.gcda' ! -path './prof/*' | LC_ALL=C sort | xargs md5sum; md5sum < "$P"; gcc --version | head -1; echo "$defs $RTF") | md5sum | cut -c1-16)
o=$D/rt-$h.o
if [ ! -f "$o" ]; then
  ( flock 9
    [ -f "$o" ] && exit 0
    find "$D" -maxdepth 1 -name 'rt-*.o' -atime +2 -delete 2>/dev/null
    t=$(mktemp -d "$D/b.XXXXXX") || exit 1
    # (compiled as v2/tsn2_rt.c -> rt.o next to rt.gcda, as the training compiles it: gcc keys the profile of a static function by
    # the file name as written and the output's name)
    cp "$P" "$t/rt.gcda"; ln -s "$RT" "$t/v2"
    (cd "$t" && gcc -O2 -g1 $RTF -w $defs -DTSN2_MULTI -DTSN2_RT_IMPL -I v2 -ffunction-sections -fdata-sections -fprofile-use -fprofile-correction \
        -Wno-missing-profile -Wno-error=coverage-mismatch -c v2/tsn2_rt.c -o rt.o) || { rm -rf "$t"; exit 1; }
    mv -f "$t/rt.o" "$o"; rm -rf "$t" ) 9> "$D/rt-$h.lock" || exit 1
  rm -f "$D/rt-$h.lock"
fi
[ -n "${V2_RTPGO_SAY:-}" ] && echo "$P" > "$V2_RTPGO_SAY"
exec gcc -O2 -w "$@" -DTSN2_MULTI -DTSN2_MULTI_INLINE -I "$RT" -o "$EXE" "$OUTC" "$o" $LIBS -lm -Wl,--gc-sections
