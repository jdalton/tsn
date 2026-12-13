#!/bin/bash
# GC-build comparison of several collector variants on the remote bench machine (docs/REPORT-gc2.md).
#   bench/gc/var.sh <runs> <label>=<tree>[@<extra cc-gc.sh options>] ... -- <prog> ...
# <extra cc-gc.sh options> may include env:K=V tokens: run-time environment for that variant only (A/B of a run-time switch).
# <tree>: a tsn tree (a worktree or a `git archive` snapshot) with target/release/tsn, rt/ (incl. rt/gc/*.o) and tools/cc-gc.sh;
#   each variant compiles the program with its own tsn and links with its own rt/gc objects and cc-gc.sh.
# <prog>: a bench/compare library name (minimatch, ufo, ...: the library tree from bench/compare/libs/libs.json plus its bench.ts),
#   bench/<dir> (main.ts + tsconfig.json), or <name>=<dir>[:<tsconfig>].
# One remote job per program (the exec cap is 600 s): build every variant there (zig cc 0.17.1 like cc-gc.sh), one untimed run
# (outputs compared with the first variant), then <runs> rounds alternating the variants. TSN_STATS=1 for every run (Whippet basic
# stats). Env for the runs: GC_ENV (default "TSN_STATS=1"). GC_PROG_ARGS: the programs' arguments, expanded on the remote machine
# (bench/sysperf/json-dyn: GC_PROG_ARGS='$(ls /data/home/sysdata-*/data.json | head -1)').
# Prints per program and variant: median / min wall s, max peak RSS MB, collections (major+minor), GC total ms (median run) and its
# share of the run, pause median / p95 / max ms, peak live MB.
set -eu
RUNS=$1; shift
TSN=$(cd "$(dirname "$0")/../.." && pwd); ROOT=$(cd "$TSN/.." && pwd)
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
VARS=()
while [[ $1 != -- ]]; do VARS+=("$1"); shift; done; shift
for spec in "$@"; do
  # resolve the program into name / project dir / tsconfig
  if [[ $spec == *=* ]]; then n=${spec%%=*}; rest=${spec#*=}; d=${rest%%:*}; cfg=tsconfig.json; [[ $rest == *:* ]] && cfg=${rest#*:}
  elif [[ -d $TSN/$spec && -f $TSN/$spec/main.ts ]]; then n=$(basename $spec); d=$TSN/$spec; cfg=tsconfig.json
  else
    n=$spec; lib=$(python3 -c "
import json,sys
for l in json.load(open('$TSN/bench/compare/libs/libs.json')):
    if l['name']==sys.argv[1]: print('|'.join([l['dir'], l.get('subdir',''), l.get('as_node_module','')]))" "$spec")
    [[ -n $lib ]] || { echo "unknown program $spec" >&2; exit 2; }
    IFS='|' read ldir sub asmod <<< "$lib"; [[ $ldir == @repo/* ]] && ldir=$TSN/${ldir#@repo/} || ldir=$ROOT/$ldir
    d=$W/src/$n; mkdir -p $d
    if [[ -n $asmod ]]; then mkdir -p $d/node_modules; ln -s $ldir $d/node_modules/$asmod
    else (cd $ldir && tar cf - --exclude=./node_modules --exclude=.git .) | (cd $d && tar xf -); [[ -e $ldir/node_modules ]] && ln -s $ldir/node_modules $d/node_modules; fi
    [[ -n $sub ]] && d=$d/$sub
    cp $TSN/bench/compare/libs/$n/bench.ts $d/cmp-bench.ts; cp $TSN/bench/compare/libs/$n/tsconfig.json $d/cmp-bench.tsconfig.json; cfg=cmp-bench.tsconfig.json
    # @types/node from an ancestor node_modules, as tsc resolves it
    mkdir -p $W/src/node_modules/@types; ln -sfn $ROOT/tsn/node_modules/@types/node $W/src/node_modules/@types/node
    [[ -e $ROOT/tsn/node_modules/undici-types ]] && ln -sfn $ROOT/tsn/node_modules/undici-types $W/src/node_modules/undici-types
  fi
  P=$W/p-$n; mkdir -p $P/progs
  labels=()
  for v in "${VARS[@]}"; do
    lab=${v%%=*}; rest=${v#*=}; tree=${rest%%@*}; opts=""; [[ $rest == *@* ]] && opts=${rest#*@}
    tree=$(cd $tree && pwd); labels+=($lab)
    (cd $d && TSN_OUT=$P/progs/$lab.c $tree/target/release/tsn build $cfg > /dev/null 2>$W/err) || { echo "$lab does not compile $n" >&2; head -5 $W/err >&2; exit 1; }
    if [[ ! -d $P/t-$lab ]]; then
      mkdir -p $P/t-$lab/tools; cp -r $tree/rt $P/t-$lab/rt; rm -rf $P/t-$lab/rt/tests; cp $tree/tools/cc-gc.sh $tree/tools/rt-libs.sh $P/t-$lab/tools/
      for o in $P/t-$lab/rt/gc/*.o; do mv $o ${o%.o}.gco; done   # remote-run.sh does not ship *.o
    fi
    # programs using Intl / fetch (hono): ship the tree's icu / net static library (cc-gc.sh links it)
    for l in icu/target/release/libtsn_icu.a net/target/release/libtsn_net.a; do k=${l%%/*}; [[ -f $P/t-$lab/$l ]] || ! grep -q "#include \"tsn_$k.h\"" $P/progs/$lab.c || { mkdir -p $P/t-$lab/$(dirname $l) && cp $tree/$l $P/t-$lab/$l; }; done
    echo "$lab $opts" >> $P/variants.txt
  done
  mkdir -p $P/wh; WH=${TSN_WHIPPET:-$ROOT/tsnative/gc/whippet}; cp -r $WH/api $P/wh/api; mkdir -p $P/wh/benchmarks; cp $WH/benchmarks/*.h $P/wh/benchmarks/
  cat > $P/go.sh <<'GO'
set -u
export PATH=$HOME/.local/bin:$PATH; H=$(pwd)
for o in t-*/rt/gc/*.gco; do mv $o ${o%.gco}.o; done
cat > meas.py <<'PY'
import os, sys, time, resource, subprocess
t = time.time(); p = subprocess.run(sys.argv[2:], stdout=open(sys.argv[1] + ".out", "wb"), stderr=open(sys.argv[1] + ".err", "wb"))
print("%.4f %d %d" % (time.time() - t, resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss // 1024, p.returncode))
PY
while read lab opts; do
  # env:K=V tokens in the options are run-time environment of that variant only (e.g. cur=.@env:TSN_GC_EVAC=0)
  ve=""; co=""; for o in $opts; do [[ $o == env:* ]] && ve="$ve ${o#env:}" || co="$co $o"; done; opts=$co; echo "$ve" > venv-$lab
  # the tree's own whippet (rt/gc/whippet, vendored) wins over the shipped copy
  wh=$H/wh; [[ -d $H/t-$lab/rt/gc/whippet/api ]] && wh=$H/t-$lab/rt/gc/whippet
  ld=""; [[ " $opts " == *" -g "* ]] && ld=-g   # debug info for the site census symbols (thin LTO generates code at link time)
  TSN_LDFLAGS=$ld TSN_WHIPPET=$wh bash t-$lab/tools/cc-gc.sh progs/$lab.c progs/$lab $opts 2> cc-$lab.log || { echo "$lab: build failed"; head -5 cc-$lab.log; }
done < variants.txt
labs=$(awk '{print $1}' variants.txt)
PA=$(eval echo "$PROG_ARGS")
for l in $labs; do env $GC_ENV $(cat venv-$l) python3 meas.py w-$l ./progs/$l $PA > /dev/null; done
for i in $(seq $RUNS); do for l in $labs; do echo "$l $(env $GC_ENV $(cat venv-$l) python3 meas.py r$i-$l ./progs/$l $PA)" >> times.txt; done; done
python3 - "$NAME" $RUNS $labs <<'PY'
import sys, re, subprocess, statistics as st
name, runs, labs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
rows = {l: [] for l in labs}
for line in open("times.txt"):
    l, t, m, rc = line.split(); rows[l].append((float(t), int(m), int(rc)))
ref = open("w-%s.out" % labs[0], "rb").read()
def gcstats(f):
    s = open(f, errors="replace").read()
    g = lambda p: re.search(p, s)
    c = g(r"Completed (\d+) major collections \((\d+) minor\)"); t = g(r"([\d.]+) ms total time \(([\d.]+) stopped\)")
    p = g(r"([\d.]+) ms median pause time, ([\d.]+) p95, ([\d.]+) max"); h = g(r"peak live data ([\d.]+) MB")
    a = g(r"tsn 分配 堆\S*\s+\d+ 次\s+(\d+) 字节")  # bytes allocated in the collected heap (tsn_report)
    if not (c and t and p): return None
    return dict(coll=int(c[1]) + int(c[2]), minor=int(c[2]), total=float(t[1]), gc=float(t[2]), pm=float(p[1]), p95=float(p[2]), pmax=float(p[3]), live=float(h[1]) if h else 0,
                agb=int(a[1]) / 1e9 if a else 0.0)
for l in labs:
    r = rows[l]; ts = [t for t, _, _ in r]; med = st.median(ts)
    i = min(range(len(r)), key=lambda k: abs(r[k][0] - med)); g = gcstats("r%d-%s.err" % (i + 1, l))
    same = open("w-%s.out" % l, "rb").read() == ref
    gs = "gc: n/a" if not g else "coll %d (%d minor) gc %.1f ms = %.1f%% pause med/p95/max %.2f/%.2f/%.2f ms live %.2f MB alloc %.2f GB gc %.0f ms/GB" % (
        g["coll"], g["minor"], g["gc"], 100 * g["gc"] / max(g["total"], 1e-9), g["pm"], g["p95"], g["pmax"], g["live"], g["agb"], g["gc"] / max(g["agb"], 1e-9))
    print("%-12s %-8s med %.3f min %.3f s rss %d MB rc=%s same=%s | %s" % (name, l, med, min(ts), max(m for _, m, _ in r),
          ",".join(sorted({str(c) for _, _, c in r})), same, gs))
    for line in open("r%d-%s.err" % (i + 1, l), errors="replace"):
        if line.startswith("gc census"): print("%-12s %-8s %s" % (name, l, line.rstrip()))
        if line.startswith("gc site "):  # allocation-site census (TSN_GC_SITES build): symbolize with the inline chain
            pc = line.split()[2]
            sym = subprocess.run(["addr2line", "-f", "-i", "-s", "-e", "progs/" + l, pc], capture_output=True, text=True).stdout.split("\n")
            chain = " < ".join("%s(%s)" % (sym[k], sym[k + 1]) for k in range(0, len(sym) - 1, 2))
            print("%-12s %-8s %s  %s" % (name, l, " ".join(line.split()[3:]), chain[:300]))
PY
GO
  sed -i "1i RUNS=$RUNS; NAME=$n; GC_ENV='${GC_ENV:-TSN_STATS=1}'; PROG_ARGS='${GC_PROG_ARGS:-}'" $P/go.sh
  M=${TSN_BENCH_MACHINE:-m_agrdzri3vw33jfhjhwba2guy5m}
  "$TSN/tools/remote-run.sh" $P 'bash go.sh' || echo "$n: remote job failed" >&2
done
