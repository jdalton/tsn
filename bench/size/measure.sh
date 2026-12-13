#!/bin/bash
# bench/size/measure.sh — measure executable size of tsn programs and where the bytes go. Runs ON the remote machine
# (tools/remote-size.sh packs this worktree and runs it); it can also run locally on a machine that has gcc, go and the libs.
#   bench/size/measure.sh <out-dir>
# Env: TSN_LIBS_ROOT (library sources, tests/libs.txt), TSN_TYPES_NODE (@types/node, for mini-agent),
#      SIZE_ONLY=a,b (only programs whose name contains one of these), SIZE_VARIANTS="name ..." (default: all below),
#      SIZE_JOBS (parallel programs, default nproc/2), SIZE_RUN=1 (also run each build once, stdout kept as p/<name>/<variant>.out),
#      SIZE_TIME=N (time the variants: N interleaved runs each, best wall time; use SIZE_JOBS=1).
# Programs: bench/*/ (15 benchmarks, each with a Go version), bench/size/hello (Go version), bench/size/intl-{seg,num,locale}, the libraries of tests/libs.txt,
#   examples/mini-agent (fetch + TLS + child_process; Go reference bench/size/go-mini).
# Variants (each built from the same out.c):
#   malloc   gcc -O2 -w -fno-strict-aliasing -ffp-contract=off out.c   (+ rt-libs / net as tests/run-mini.sh does): the current "tsn-malloc"
#   mallocS  the same through tools/cc.sh (the size-tuned driver; what tsn-malloc is built with after this branch)
#   gc       tools/cc-gc.sh out.c                                      (Whippet, zig cc thin LTO): "tsn-gc"
#   gc0      the same with TSN_CC_SIZE=0 (no size flags; the default since timing showed --gc-sections slows this build)
#   gcS      TSN_CC_SIZE=1 tools/cc-gc.sh (size flags opted in)
#   <name>=<flags>     experiment: the malloc command plus <flags> (+ becomes a space), e.g. gs=-ffunction-sections+-Wl,--gc-sections
#   gc0=<flags>        experiment: tools/cc-gc.sh without the size flags, plus <flags>
#   gc=<flags>         experiment: tools/cc-gc.sh plus <flags> (compile and link step)
# Per program: stripped size of each variant; Go stripped size (go build -trimpath -ldflags=-s -w is NOT used: plain `go build` then
# strip, as bench/remote does); a breakdown of the malloc build (built with -g: same code) by source of each symbol (nm -l):
# generated code (out.c), each rt/*.h, libregexp, llhttp, Rust static libraries (icu / net), libc-static glue; plus ELF sections.
# Output: <out-dir>/sizes.json (everything) and <out-dir>/sizes.md (tables).
set -u
OUT=${1:?usage: measure.sh <out-dir>}
mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
TSN=$(cd "$(dirname "$0")/../.." && pwd)
VARIANTS=${SIZE_VARIANTS:-malloc mallocS gc}
JOBS=${SIZE_JOBS:-$(( $(nproc) / 2 ))}
export TSN OUT VARIANTS
export PATH=$HOME/.local/bin:$PATH

# programs: name<TAB>dir<TAB>tsconfig<TAB>go-dir(or -)<TAB>env
progs() {
  echo -e "hello\t$TSN/bench/size/hello\ttsconfig.json\t$TSN/bench/size/hello\t"
  for n in intl-seg intl-num intl-locale intl-collate; do echo -e "$n\t$TSN/bench/size/$n\ttsconfig.json\t-\t"; done
  # the ICU locale subset (TSN_ICU_LOCALES at tsn build time, rt/tsn_icu.h): no dictionary / only cjdict
  echo -e "intl-seg-en\t$TSN/bench/size/intl-seg\ttsconfig.json\t-\tTSN_ICU_LOCALES=en"
  echo -e "intl-seg-en,zh\t$TSN/bench/size/intl-seg\ttsconfig.json\t-\tTSN_ICU_LOCALES=en,zh"
  for d in $TSN/bench/*/; do
    n=$(basename $d); [[ -f $d/main.ts && -f $d/main.go ]] || continue
    echo -e "b-$n\t$d\ttsconfig.json\t$d\t"
  done
  if [[ -n "${TSN_LIBS_ROOT:-}" ]]; then
    grep -v '^ *#' $TSN/tests/libs.txt | grep . | while read -r name dir cfg want envs; do
      echo -e "l-$name\t$(dirname $TSN_LIBS_ROOT/$dir/$cfg)\t$(basename $cfg)\t-\t$envs"
    done
  fi
  echo -e "mini-agent\t$OUT/.mini\ttsconfig.json\t$TSN/bench/size/go-mini\t"
}
# mini-agent needs a tsconfig + @types/node next to it (as tests/run-mini.sh sets up)
mkdir -p $OUT/.mini/node_modules/@types
cp $TSN/examples/mini-agent/main.ts $OUT/.mini/
[[ -n "${TSN_TYPES_NODE:-}" ]] && ln -sfn "$TSN_TYPES_NODE" $OUT/.mini/node_modules/@types/node
[[ -n "${TSN_TYPES_NODE:-}" && -d "$TSN_TYPES_NODE/../../undici-types" ]] && ln -sfn "$(cd "$TSN_TYPES_NODE/../../undici-types" && pwd)" $OUT/.mini/node_modules/undici-types
echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > $OUT/.mini/tsconfig.json

one() {
  IFS=$'\t' read -r name dir cfg godir envs <<< "$1"
  d=$OUT/p/$name; rm -rf $d; mkdir -p $d
  r=$d/r.txt; : > $r
  if ! (cd $dir && env $envs TSN_OUT=$d/out.c timeout 900 $TSN/target/release/tsn build $cfg > $d/build.log 2>&1); then
    echo "unsupported	$(grep -v '^生成' $d/build.log | head -1 | cut -c1-200)" >> $r; return
  fi
  echo "c_bytes	$(stat -c %s $d/out.c)" >> $r
  NET=""; grep -q '#include "tsn_net.h"' $d/out.c && NET="$TSN/net/target/release/libtsn_net.a"
  LIBS=$($TSN/tools/rt-libs.sh $d/out.c | tr '\n' ' ')
  for v in $VARIANTS; do
    case $v in
      malloc) gcc -O2 -w -fno-strict-aliasing -ffp-contract=off -I$TSN/rt $d/out.c -o $d/$v $NET $LIBS -lpthread -ldl -lm > $d/$v.log 2>&1 ;;
      mallocS) $TSN/tools/cc.sh $d/out.c $d/$v > $d/$v.log 2>&1 ;;
      gc) $TSN/tools/cc-gc.sh $d/out.c $d/$v > $d/$v.log 2>&1 ;;
      gc0) TSN_CC_SIZE=0 $TSN/tools/cc-gc.sh $d/out.c $d/$v > $d/$v.log 2>&1 ;;
      gcS) TSN_CC_SIZE=1 $TSN/tools/cc-gc.sh $d/out.c $d/$v > $d/$v.log 2>&1 ;;
      gc0=*) f=${v#gc0=}; TSN_CC_SIZE=0 TSN_LDFLAGS="${f//+/ }" $TSN/tools/cc-gc.sh $d/out.c $d/$v ${f//+/ } > $d/$v.log 2>&1 ;;
      gc=*) f=${v#gc=}; TSN_LDFLAGS="${f//+/ }" $TSN/tools/cc-gc.sh $d/out.c $d/$v ${f//+/ } > $d/$v.log 2>&1 ;;
      *=*) f=${v#*=}; gcc -O2 -w -fno-strict-aliasing -ffp-contract=off -I$TSN/rt ${f//+/ } $d/out.c -o $d/$v $NET $LIBS -lpthread -ldl -lm > $d/$v.log 2>&1 ;;
      *) echo "unknown variant $v" > $d/$v.log; false ;;
    esac
    if [[ $? -eq 0 && -f $d/$v ]]; then
      strip -o $d/$v.s $d/$v && echo "size_$v	$(stat -c %s $d/$v.s)" >> $r
      size -A $d/$v.s | awk -v v=$v 'NR>2 && $1 ~ /^\./ {print "sec\t" v "\t" $1 "\t" $2}' >> $r
    else
      echo "fail_$v	$(grep -m1 -i error $d/$v.log | cut -c1-200)" >> $r
    fi
  done
  # breakdown: the malloc build again with -g (the same machine code), every symbol attributed by nm -l to its source file
  if gcc -g -O2 -w -fno-strict-aliasing -ffp-contract=off -I$TSN/rt $d/out.c -o $d/dbg $NET $LIBS -lpthread -ldl -lm > /dev/null 2>&1; then
    python3 $TSN/bench/size/attrib.py $d/dbg $TSN $d/top-gen.txt >> $r
    rm -f $d/dbg
  fi
  # JS single-executable references for hello and mini-agent: `bun build --compile` (bun's own SEA) and Node's SEA, which is
  # the node binary plus a blob (we report the node binary + the script: a lower bound of a Node SEA)
  if [[ ( $name == hello || $name == mini-agent ) && -n "$(command -v bun)" ]]; then
    (cd $dir && bun build --compile main.ts --outfile $d/bunexe > $d/bun.log 2>&1) && echo "size_bun	$(stat -c %s $d/bunexe)" >> $r
    rm -f $d/bunexe
    echo "size_node	$(( $(stat -c %s $(readlink -f $(command -v node))) + $(stat -c %s $dir/main.ts) ))" >> $r
  fi
  if [[ "$godir" != "-" ]]; then
    mkdir -p $d/go; cp $godir/main.go $d/go/
    (cd $d/go && GOFLAGS= CGO_ENABLED=0 GOCACHE=$OUT/.gocache go mod init sz > /dev/null 2>&1; GOFLAGS= CGO_ENABLED=0 GOCACHE=$OUT/.gocache go build -o gopro . > ../go.log 2>&1) \
      && strip -o $d/go/gopro.s $d/go/gopro 2>/dev/null && echo "size_go	$(stat -c %s $d/go/gopro.s)" >> $r
  fi
  # SIZE_TIME=N: run the variants N times each, interleaved, and keep the best wall time (use with SIZE_JOBS=1)
  if [[ -n "${SIZE_TIME:-}" ]]; then
    python3 - "$d" "$dir" "$SIZE_TIME" $VARIANTS >> $r <<'PY'
import os, subprocess, sys, time
d, cwd, n, vs = sys.argv[1], sys.argv[2], int(sys.argv[3]), [v for v in sys.argv[4:] if os.access(os.path.join(sys.argv[1], v), os.X_OK)]
best = {v: 1e9 for v in vs}
for _ in range(n):
    for v in vs:
        t = time.perf_counter(); p = subprocess.run([os.path.join(d, v)], cwd=cwd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); dt = time.perf_counter() - t
        if p.returncode == 0: best[v] = min(best[v], dt)
for v in vs:
    if best[v] < 1e9: print("ms_%s\t%.1f" % (v, best[v] * 1000))
PY
  fi
  # SIZE_RUN=1: run each variant once and keep its stdout (p/<name>/<variant>.out) for a sanity check
  if [[ -n "${SIZE_RUN:-}" ]]; then for v in $VARIANTS; do [[ -x $d/$v ]] && (cd $dir && env $envs timeout 60 $d/$v > $d/$v.out 2>&1); done; fi
  for v in $VARIANTS; do rm -f "$d/$v"; done
}
export -f one
progs | { if [[ -n "${SIZE_ONLY:-}" ]]; then grep -E "^[^	]*($(echo $SIZE_ONLY | tr , '|'))"; else cat; fi; } \
  | xargs -P $JOBS -d '\n' -I{} bash -c 'one "$1"' _ {}

python3 - "$OUT" "$VARIANTS" <<'PY'
import json, os, sys
out, variants = sys.argv[1], sys.argv[2].split()
res = {}
for name in sorted(os.listdir(os.path.join(out, "p"))):
    p = os.path.join(out, "p", name, "r.txt")
    if not os.path.exists(p): continue
    r = {"brk": {}, "sec": {}}
    for line in open(p):
        f = line.rstrip("\n").split("\t")
        if f[0] == "brk": r["brk"][f[1]] = [int(f[2]), int(f[3])]
        elif f[0] == "sec": r["sec"].setdefault(f[1], {})[f[2]] = int(f[3])
        elif f[0].startswith("size_") or f[0] == "c_bytes": r[f[0]] = int(f[1])
        elif f[0].startswith("ms_"): r[f[0]] = float(f[1])
        else: r[f[0]] = f[1]
    res[name] = r
json.dump(res, open(os.path.join(out, "sizes.json"), "w"), indent=1, sort_keys=True)
kb = lambda b: "—" if b is None else "%.0f" % (b / 1024)
L = ["Stripped executable size (KB). go = `go build` + strip.", "",
     "| program | C KB | " + " | ".join(variants) + " | go | bun --compile | node + script |", "|---|---|" + "---|" * (len(variants) + 3)]
for n, r in res.items():
    if "unsupported" in r: L.append("| %s | unsupported: %s |" % (n, r["unsupported"][:80])); continue
    L.append("| %s | %s | %s | %s | %s | %s |" % (n, kb(r.get("c_bytes")), " | ".join(kb(r.get("size_" + v)) for v in variants), kb(r.get("size_go")), kb(r.get("size_bun")), kb(r.get("size_node"))))
cats = {}
for r in res.values():
    for c, (b, k) in r["brk"].items(): cats[c] = cats.get(c, 0) + b
top = [c for c, _ in sorted(cats.items(), key=lambda x: -x[1])][:12]
L += ["", "Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):", "",
      "| program | " + " | ".join(top) + " | rest |", "|---|" + "---|" * (len(top) + 1)]
for n, r in res.items():
    if not r["brk"]: continue
    rest = sum(b for c, (b, k) in r["brk"].items() if c not in top)
    L.append("| %s | %s | %s |" % (n, " | ".join(kb(r["brk"].get(c, [0])[0]) for c in top), kb(rest)))
secs = ["text", "rodata", "data", "data.rel.ro", "eh_frame", "eh_frame_hdr", "gcc_except_table"]
L += ["", "ELF sections of the malloc build (KB):", "", "| program | " + " | ".join("." + s for s in secs) + " |", "|---|" + "---|" * len(secs)]
for n, r in res.items():
    s = r["sec"].get("malloc", {})
    if s: L.append("| %s | %s |" % (n, " | ".join(kb(s.get("." + x, 0)) for x in secs)))
if any(k.startswith("ms_") for r in res.values() for k in r):
    L += ["", "Best wall time of the variants (ms, SIZE_TIME runs, interleaved):", "", "| program | " + " | ".join(variants) + " |", "|---|" + "---|" * len(variants)]
    for n, r in res.items():
        if any(("ms_" + v) in r for v in variants): L.append("| %s | %s |" % (n, " | ".join("%.1f" % r["ms_" + v] if ("ms_" + v) in r else "—" for v in variants)))
open(os.path.join(out, "sizes.md"), "w").write("\n".join(L) + "\n")
print("\n".join(L))
PY
