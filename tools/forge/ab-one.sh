#!/bin/bash
# tools/forge/ab-one.sh <case.ts> <outdir> — build one program with emit_c (multi-unit) and with --backend=forge, run both,
# compare stdout + exit status. Prints one line: <status> <case> where status is
# SAME, DIFF, FORGE_BUILD (forge path failed to build), REF_BUILD (emit_c failed: case skipped).
# Needs TSN_FORGE_RTSYMS (tools/forge/ab.sh sets it).
# Cross (Linux arm64 on an x86_64 host): TSN_FORGE_TRIPLE=aarch64-unknown-linux-gnu TSN_FORGE_CC=aarch64-linux-gnu-gcc
# TSN_FORGE_RUN='qemu-aarch64-static -L /usr/aarch64-linux-gnu': the forge program runs under the emulator; the reference
# stays native (built without TSN_FORGE_TRIPLE).
set -u
TSN=$(cd "$(dirname "$0")/../.." && pwd); X=$TSN/target/release/tsn
c=$(cd "$(dirname "$1")" && pwd)/$(basename "$1"); n=$(basename "$c" .ts); mkdir -p "$2/$n"; d=$(cd "$2/$n" && pwd); cd "$d"
export TSN_NO_TELEMETRY=1
FRUN=${TSN_FORGE_RUN:-}
# (macOS has no timeout(1): perl's alarm)
if command -v timeout > /dev/null; then TO=(timeout "${TIMEOUT:-10}"); else TO=(perl -e 'alarm shift; exec @ARGV' "${TIMEOUT:-10}"); fi
run() { "${TO[@]}" ${3:-} "$1" < /dev/null > "$2.out" 2> "$2.err"; echo $? > "$2.code"; }
if ! (unset TSN_FORGE_TRIPLE; TSN_OUT=ref.c "$X" build "$c" > ref.log 2>&1 && bash "$TSN/tools/v2-rtpgo-cc.sh" ref.c ref >> ref.log 2>&1); then echo "REF_BUILD $n"; exit 0; fi
if ! (TSN_BACKEND=forge TSN_FORGE_OBJ=$d/f.o TSN_FORGE_STATS=1 TSN_OUT=f.c "$X" build "$c" > f.log 2>&1 && bash "$TSN/tools/forge/forge-cc.sh" f.c f.o fprog >> f.log 2>&1); then echo "FORGE_BUILD $n"; exit 0; fi
run ./ref ref; run ./fprog f "$FRUN"
if cmp -s ref.out f.out && cmp -s ref.code f.code; then echo "SAME $n"; rm -f ref ref.c f.c fprog f.o f.glue.o; else echo "DIFF $n"; fi
