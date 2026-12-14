#!/usr/bin/env bash
# Native check for the SSE2 guards and fast/ordinary loop paths on Linux x86-64.
set -euo pipefail
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export TSN_NO_TELEMETRY=1 V2_RTPGO=0
tsn=${STAGE0:-target/release/tsn}
"${CC:-gcc}" -O2 -ffp-contract=off -ffunction-sections -fdata-sections -Wl,--gc-sections \
  -fsanitize=undefined,float-cast-overflow -fno-sanitize-recover=all -Irt tools/fv/shadow_guard.c -lm -o "$work/guards"
"$work/guards"
for f in tests/v2/v2_opt_105_fastloop_fv_fixes.ts tests/v2/v2_opt_156_nested_tables.ts \
         tests/v2/v2_opt_nested_index_transfer.ts tests/v2/v2_ta_index_tail.ts tools/fv/fast_loops.ts; do
  node --no-warnings "$f" > "$work/node"
  for fast in 1 0; do
    TSN_V2_CACHE="$work/ir-$fast" TSN_V2_FAST="$fast" TSN_OUT="$work/out.c" "$tsn" build "$f"
    # Confirm the switch actually selects different code before comparing output.
    labels=$(grep -Ec '^f[0-9]+[iu]?_[0-9]+:' "$work/out.c" || true)
    if (( (fast == 1) != (labels > 0) )); then
      echo "unexpected fast-loop label count $labels in $f with TSN_V2_FAST=$fast" >&2
      exit 1
    fi
    if [[ $f == tests/v2/v2_ta_index_tail.ts && $fast == 1 ]]; then
      grep -Eq '^it[0-9]+i_[0-9]+:' "$work/out.c" || { echo "missing integer exit in $f" >&2; exit 1; }
    fi
    bash tools/v2-rtpgo-cc.sh "$work/out.c" "$work/program" -DTSN2_VERIFY
    "$work/program" > "$work/actual"
    diff -u "$work/node" "$work/actual"
    echo "PASS TSN_V2_FAST=$fast $f"
  done
done
