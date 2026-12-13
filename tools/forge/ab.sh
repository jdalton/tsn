#!/bin/bash
# tools/forge/ab.sh <outdir> <case.ts...> — tools/forge/ab-one.sh over the cases in parallel; summary + coverage
set -u
TSN=$(cd "$(dirname "$0")/../.." && pwd); O=$1; shift; mkdir -p "$O"
A=$("$TSN/tools/forge/build-rt.sh" -DTSN2_CTR=1 -DTSN2_GETM_PROTO=1); export TSN_FORGE_RTSYMS=$A.syms
printf '%s\n' "$@" | xargs -P "${JOBS:-16}" -I{} bash "$TSN/tools/forge/ab-one.sh" {} "$O" > "$O/results.txt"
awk '{ n[$1]++ } END { for (k in n) print k, n[k] }' "$O/results.txt" | sort
# coverage over the forge builds (the `forge: a/b functions, c/d instructions` lines)
cat "$O"/*/f.log 2>/dev/null | awk '/^forge: /{ split($2,f,"/"); split($4,i,"/"); fa+=f[1]; fb+=f[2]; ia+=i[1]; ib+=i[2] } /^ +[0-9]+ /{ w[$2]+=$1 } END { printf "coverage: %d/%d functions (%.1f%%), %d/%d instructions (%.1f%%)\n", fa, fb, 100*fa/fb, ia, ib, 100*ia/ib; for (k in w) print w[k], k | "sort -rn | head -25" }'
