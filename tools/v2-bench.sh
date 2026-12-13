#!/bin/bash
# v2-bench.sh — the benchmark set (tests/v2/bench/*.ts) on a remote machine: tsn (one column per optimization setting)
# and Node; each program's output must be the same everywhere. Times: best of RUNS wall-clock seconds.
#   tools/v2-bench.sh [names...]                     e.g. tools/v2-bench.sh fib scalar
#   VARIANTS="all all@on all@on:param,call"          type facts (src/types.rs): TSN_V2_OPT@TSN_V2_TYPES[:TSN_V2_TYPES_KINDS]
#   VARIANTS="all all+nofast@on"                     without the fast loops (emit_c_fast.rs)
#   VARIANTS="all none -sr" tools/v2-bench.sh        v2 columns: TSN_V2_OPT values (default "all none")
#   tools/v2-bench.sh --gate [names...]           the v1 performance-gate programs (bench/<name>/main.ts with a main.go; all of them
#                                                  when no names): one row each, `fail` when v2 cannot build / compile / run it
#   RUNS=5 (default 3); TSN_BENCH_MACHINE picks the machine (tools/remote-run.sh)
#   LONG=1: steady-state variants of the micro benchmarks (the program body K times, Node >= ~2 s; LONG_K=n overrides K)
#   --gate also times bench/<name>/main.go (column go, v2/go) when the machine has go
#   RTMODE=single|multi|both (default single): how a v2 program is compiled — `single`: one file, the runtime `static` in it
#   (what `tsn build` makes); `multi`: a -DTSN2_MULTI unit linked against the prebuilt runtime object (tools/v2-rt-obj.sh,
#   what the test suites do); `both`: a column of each per variant (v2:<variant> single, v2m:<variant> multi). State the
#   mode with the numbers: multi loses the inlining of runtime functions that are not `static inline`.
# Columns: tsn per variant, Node (wall clock, includes Node's start-up), node-40ms (Node minus ~40 ms start-up, the measured
# `node -e 0` time on the bench machine is printed first), tsn/(node-40ms) of the first variant; last line: the geometric
# mean over the rows where everything ran, and the sum of the first variant's .text sizes (`size -A`; single
# mode: the runtime functions the program uses are in it).
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
mkdir -p $W/t
cp "$TSN/target/release/tsn" $W/tsn
cp -r "$TSN/rt" $W/rt
# programs whose link set has net (tools/v2-libs.sh) link net's static library (as tools/cc-gc.sh)
[ -f "$TSN/net/target/release/libtsn_net.a" ] && cp "$TSN/net/target/release/libtsn_net.a" $W/
mkdir -p $W/tools && cp "$TSN/tools/v2-rt-obj.sh" $W/tools/
mkdir -p $W/lib && cp -r "$TSN/lib/." $W/lib/   # the lib modules (bootstrap built-ins, node modules) of this worktree
if [ "${1:-}" = --gate ]; then
  shift
  if [ $# -eq 0 ]; then set -- $(for d in "$TSN"/bench/*/; do [ -f $d/main.ts ] && [ -f $d/main.go ] && basename $d; done); fi
  # (a script — no import / export — becomes a module: its top-level names would otherwise clash with lib.dom's globals,
  # e.g. `top`, `Body`, in the harness's tsconfig)
  for n in "$@"; do
    if grep -qE '^(import|export) ' "$TSN/bench/$n/main.ts"; then cp "$TSN/bench/$n/main.ts" $W/t/$n.ts; else { echo "export {};"; cat "$TSN/bench/$n/main.ts"; } > $W/t/$n.ts; fi
    [ -f "$TSN/bench/$n/main.go" ] && cp "$TSN/bench/$n/main.go" $W/t/$n.go
  done
elif [ $# -eq 0 ]; then for f in "$TSN"/tests/v2/bench/*.ts; do cp "$f" $W/t/; done
else for n in "$@"; do cp "$TSN/tests/v2/bench/$n.ts" $W/t/; done; fi
# LONG=1 (micro benchmarks): steady state — the whole program body runs K times inside one function (Node >= ~2 s on the
# bench machine; start-up and warm-up amortised); LONG_K=<n> overrides every K
if [ -n "${LONG:-}" ] && [ "${1:-}" != --gate ]; then
  declare -A K=([arrays]=9 [classes]=50 [closures]=17 [fib]=20 [loop]=12 [objects]=50 [scalar]=20 [tokens]=17)
  for f in $W/t/*.ts; do
    n=$(basename $f .ts); k=${LONG_K:-${K[$n]:-10}}
    { echo "export {};"; echo "function __bench_body(): void {"; grep -v '^export {};$' $f; echo "}"; echo "for (let __r = 0; __r < $k; __r++) __bench_body();"; } > $f.tmp && mv $f.tmp $f
  done
fi
cat > $W/run.sh <<'SH'
NODE=node; [ -x /data/home/node24/bin/node ] && NODE=/data/home/node24/bin/node
best() { # best wall time of RUNS runs of "$@" (stdout to out.txt)
  local b=""
  for r in $(seq $RUNS); do
    local s=$(date +%s%N); "$@" > out.txt 2>&1; local e=$(date +%s%N)
    local t=$(( (e - s) / 1000000 )); if [ -z "$b" ] || [ $t -lt $b ]; then b=$t; fi
  done
  printf "%d.%03d" $((b / 1000)) $((b % 1000))
}
case $RTMODE in single) MODES=s;; multi) MODES=m;; *) MODES="s m";; esac
s=$(date +%s%N); $NODE -e 0; e=$(date +%s%N); NODE0=$(( (e - s) / 1000000 )); echo "node start-up: ${NODE0} ms (subtracted as 40 ms)"
printf "%-14s" bench; for v in $VARIANTS; do for m in $MODES; do printf " %10s" "v2$([ $m = m ] && echo m):$v"; done; done; printf " %10s %10s  %7s %8s %7s\n" node node-40ms tsn/node go tsn/go
lg2=0; ng=0; txt=0
for f in t/*.ts; do
  n=$(basename $f .ts); d=w/$n; mkdir -p $d; cp $f $d/main.ts
  echo '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "es2022", "noEmit": true }, "files": ["main.ts"] }' > $d/tsconfig.json
  (cd $d && $NODE --experimental-strip-types --no-warnings main.ts > exp.txt 2>&1)
  row=$(printf "%-14s" $n); first=""; bad=""
  for v in $VARIANTS; do
    vv=${v%%@*}; vv=${vv%+nofast}; [ "$vv" = all ] && vv=""; fast=; case $v in *+nofast*) fast=0;; esac
    tym=""; case $v in *@*) tym=${v#*@};; esac; tyk=""; case $tym in *:*) tyk=${tym#*:}; tym=${tym%%:*};; esac
    for m in $MODES; do
      cc() { local NET=""; grep -qE 'tsn_net_|^// tsn2-link: net$' $d/v2.c && [ -f libtsn_net.a ] && NET="$PWD/libtsn_net.a -lpthread -ldl"
        if [ $m = s ]; then gcc -O2 -w -I rt -o $d/v2 $d/v2.c -lm $NET; else R=$(bash tools/v2-rt-obj.sh $d/v2.c -O2 -w) && gcc -O2 -w -DTSN2_MULTI -I rt -o $d/v2 $d/v2.c $R -lm $NET; fi; }
      if (cd $d && TSN_LIB=$PWD/../../lib TSN_V2=1 TSN_V2_OPT="$vv" TSN_V2_TYPES=$tym TSN_V2_TYPES_KINDS=$tyk TSN_V2_FAST=$fast TSN_OUT=v2.c ../../tsn build tsconfig.json > b2.log 2>&1) && cc; then
        t=$(cd $d && best ./v2); cmp -s $d/out.txt $d/exp.txt || bad="$bad v2$m:$v"
      else t=fail; fi
      if [ -z "$first" ]; then first=$t; [ -x $d/v2 ] && txt=$((txt + $(size -A $d/v2 | awk '$1 == ".text" { print $2 }'))); fi
      [ -x $d/v2 ] && echo "$v $n $(size -A $d/v2 | awk '$1 == ".text" { print $2 }') $t" >> vtext.txt
      row="$row $(printf "%10s" $t)"
    done
  done
  tn=$(cd $d && best $NODE --experimental-strip-types --no-warnings main.ts)
  tn40=$(awk -v n=$tn 'BEGIN { printf "%.3f", (n - 0.040 > 0.001 ? n - 0.040 : 0.001) }')
  r2=$(awk -v a=$first -v b=$tn40 'BEGIN { if (a+0 > 0 && b+0 > 0) printf "%.2f", a / b; else print "-" }')
  if [ "$r2" != - ] && [ -z "$bad" ]; then
    lg2=$(awk -v s=$lg2 -v a=$first -v b=$tn40 'BEGIN { printf "%.6f", s + log((a > 0.001 ? a : 0.001) / b) }'); ng=$((ng + 1))
  fi
  # Go (bench/<name>/main.go, --gate): the same program in Go, when the machine has go
  tg=-; r3=-
  if [ -f t/$n.go ] && command -v go > /dev/null; then
    cp t/$n.go $d/main.go
    if (cd $d && GO111MODULE=off go build -o gop main.go > bg.log 2>&1); then
      tg=$(cd $d && best ./gop); r3=$(awk -v a=$first -v b=$tg 'BEGIN { if (a+0 > 0 && b+0 > 0) printf "%.2f", a / b; else print "-" }')
    else tg=fail; fi
  fi
  echo "$row $(printf "%10s %10s  %7s %8s %7s" $tn $tn40 $r2 $tg $r3)${bad:+  OUTPUT DIFFERS:$bad}"
done
echo "tsn .text total (first variant): $txt bytes"
# several variants: each one's .text total and time against the first one (geomean over the rows both ran)
if [ $(echo $VARIANTS | wc -w) -gt 1 ]; then awk -v vs="$VARIANTS" '{ t[$1] += $3; tx[$1, $2] = $3; tm[$1, $2] = $4; n[$2] = 1 } END { k = split(vs, V, " "); for (i = 1; i <= k; i++) { l = 0; c = 0; for (p in n) { a = tm[V[i], p] + 0; b = tm[V[1], p] + 0; if (a > 0 && b > 0) { l += log(a / b); c++ } }
  printf "variant %-24s .text %10d (%+.2f%%)  time %+.1f%% over %d rows\n", V[i], t[V[i]], (t[V[i]] / t[V[1]] - 1) * 100, (exp(l / (c ? c : 1)) - 1) * 100, c } }' vtext.txt; fi
[ $ng -gt 0 ] && awk -v b=$lg2 -v n=$ng 'BEGIN { printf "geomean over %d rows: tsn/(node-40ms) %.2f\n", n, exp(b / n) }'
SH
TSN_BENCH_MACHINE=${TSN_BENCH_MACHINE:-$(python3 "$TSN/tools/ibx.py" default-machine bench)} bash "$TSN/tools/remote-run.sh" $W "RUNS=${RUNS:-3} VARIANTS='${VARIANTS:-all none}' RTMODE=${RTMODE:-single} bash run.sh"
