#!/bin/bash
# v2-rt-obj.sh — the runtime's own unit for a test program, compiled once and cached on the machine.
#
#   tools/v2-rt-obj.sh <out.c> <gcc flags...>     prints the path of the object to link with `gcc <flags> -DTSN2_MULTI out.c <it>`
#
# The test suites (tools/v2-try-run.sh, tools/v2-corpus-run.sh) compile a program as one unit of a multi-unit program
# (-DTSN2_MULTI: the runtime's functions are C99 inline definitions there, rt/tsn2_linkage.h) and link it against
# rt/tsn2_rt.c compiled with -DTSN2_MULTI -DTSN2_RT_IMPL. A small program then compiles in ~1 s at -O2 instead of ~8 s
# with the whole runtime in its unit (measured 2026-12-07: 0.98 s vs 7.62 s). The object depends on the runtime's text,
# the flags and the program's configuration — its `#define TSN2_<X> 1` lines (link set, elements kinds) — so those are the
# key: V2_RTHASH (hash of rt/, computed when unset: export it once per process to save the hashing), gcc's version, the
# flags, the defines. Cache directory: V2_RTCACHE, else $TSN_EXE_CACHE/rt-obj (tools/cc-cache.sh), else
# /data/home/v2-rtcache, else ./rtcache. Written atomically (parallel processes share the directory). Exit 1 when the
# runtime does not compile (its errors on stderr). Objects unused for 2 days are removed on the next miss.
set -u
OUTC=${1:?usage: v2-rt-obj.sh <out.c> <gcc flags...>}; shift
RT=$(cd "$(dirname "$0")/../rt" && pwd)
OS=$(uname -s)
if [ "$OS" = Darwin ]; then
  CC=${CC:-clang}; CC_EXTRA="-ffp-contract=off"; MD5_CMD="md5 -q"
else
  CC=gcc; CC_EXTRA=""; MD5_CMD="md5sum"
fi
if [ -z "${V2_RTHASH:-}" ]; then
  V2_RTHASH=$( (cd "$RT" && find . -type f | LC_ALL=C sort | xargs $MD5_CMD; $CC --version | head -1) | $MD5_CMD | cut -c1-16)
fi
D=${V2_RTCACHE:-}
for c in "${TSN_EXE_CACHE:+$TSN_EXE_CACHE/rt-obj}" /data/home/v2-rtcache "$PWD/rtcache"; do
  [ -n "$D" ] && break
  [ -n "$c" ] && mkdir -p "$c" 2>/dev/null && [ -w "$c" ] && D=$c
done
mkdir -p "$D"
defs=$(grep -E '^#define TSN2_[A-Z0-9_]+ 1$' "$OUTC" | awk '{ print "-D" $2 "=1" }' | LC_ALL=C sort -u | tr '\n' ' ')
# (-I paths are not part of the key: the suites run in fresh directories; the runtime's text is in V2_RTHASH)
flags=$(printf '%s\n' "$@" | grep -v '^-I' | tr '\n' ' ')
# V2_RTPGO_GEN=<dir> (the runtime's training, tools/v2-rtm-train.sh): the object is instead <dir>/<key>/rtg.o, instrumented
# (-fprofile-generate, libgcov linked in) so that every program linked with it adds to <dir>/<key>/rt.gcda; <key> = the
# configuration only (as tools/v2-libab.sh RTM keys its runtime units)
if [ -n "${V2_RTPGO_GEN:-}" ]; then
  K=$V2_RTPGO_GEN/$(echo "$defs" | md5sum | cut -c1-12); mkdir -p "$K"
  ( flock 9; [ -f "$K/rtg.o" ] || { cd "$K" && gcc "$@" $defs -DTSN2_MULTI -DTSN2_RT_IMPL -I "$RT" -ffunction-sections -fdata-sections -fprofile-generate -fprofile-update=atomic -ftest-coverage -c "$RT/tsn2_rt.c" -o rt.o && gcc -r -nostdlib -o rtg.o rt.o "$(gcc -print-file-name=libgcov.a)" && echo "$defs" > defs; } >&2 ) 9> "$K.lock" || exit 1
  [ -f "$K/rtg.o" ] || exit 1
  echo "$K/rtg.o"; exit 0
fi
key=$(echo "$V2_RTHASH $flags $defs" | $MD5_CMD | cut -c1-16)
o=$D/rt-$key.o
if [ -f "$o" ]; then
  touch -c "$o" 2>/dev/null
else
  # (every rt/ change makes new objects: the ones unused for 2 days go)
  find "$D" -maxdepth 1 -name 'rt-*.o*' -mtime +2 -delete 2>/dev/null
  $CC $CC_EXTRA "$@" $defs -DTSN2_MULTI -DTSN2_RT_IMPL -I "$RT" -c "$RT/tsn2_rt.c" -o "$o.$$" || { rm -f "$o.$$"; exit 1; }
  mv -f "$o.$$" "$o"
fi
echo "$o"
