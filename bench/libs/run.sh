#!/bin/bash
# Library perf gate: bench/libs/run.sh [name filter...]
#   TSN_PERFLIBS_ONLY=a,b  same as giving the filters as arguments
# Builds every library bench of bench/libs/libs.txt (in this shard: TSN_SHARD, see tests/shard.sh) with this worktree's tsn and
# tools/cc-gc.sh (Whippet-linked, -O2; the default heap options),
# then times them one at a time (whole process, fastest of TSN_BENCH_RUNS, default 5), and Node on the same driver (TSN_BENCH_NODE=0 skips).
# Meant to run on a gate machine through tools/perf-gate.sh (remote gate suite "perflibs", the machine to itself); prints one line
#   @@perf {"name": ..., "tsn": {"ms", "rss_mb", "same_output"}, "node": {...}, "out": <Node's stdout when expect.txt is missing>}
# per library, then the gate's summary line ("共 N 个：通过 P，出错 F" + the failing ones: build / run failure, output differs from
# bench/libs/<name>/expect.txt or from Node).
#   TSN_LIBS_ROOT  library sources (default: tsnative/ next to the main repo)
HERE=$(cd "$(dirname "$0")/../.." && pwd)
TSN=${TSN_ROOT:-$HERE}
B=$HERE/bench/libs
WORK=$HERE/bench/libs/.work
. $HERE/tests/shard.sh
unset TSN_QUICK
if [[ -z "$TSN_LIBS_ROOT" ]]; then
  TSN_LIBS_ROOT=$(cd "$(dirname "$(git -C "$HERE" rev-parse --path-format=absolute --git-common-dir 2>/dev/null)")/.." 2>/dev/null && pwd)/tsnative
fi
RUNS=${TSN_BENCH_RUNS:-5}
[[ $# -eq 0 && -n "$TSN_PERFLIBS_ONLY" ]] && set -- ${TSN_PERFLIBS_ONLY//,/ }
mkdir -p $WORK
build() {
  read -r name dir cfg envs <<< "$1"
  d=$WORK/$name; rm -rf $d; mkdir -p $d
  [[ -f $B/$name/bench.ts ]] || { echo "no bench/libs/$name/bench.ts" > $d/fail; return; }
  [[ -d $TSN_LIBS_ROOT/$dir ]] || { echo "library dir $dir missing (TSN_LIBS_ROOT=$TSN_LIBS_ROOT)" > $d/fail; return; }
  cp -a $TSN_LIBS_ROOT/$dir/. $d/lib/ 2>/dev/null || { mkdir -p $d/lib && cp -a $TSN_LIBS_ROOT/$dir/. $d/lib/; }
  cp $B/$name/bench.ts $d/lib/__tsnbench.ts
  echo "{\"extends\": \"./$cfg\", \"files\": [\"__tsnbench.ts\"]}" > $d/lib/__tsnbench.json
  if ! (cd $d/lib && TSN_OUT=$d/out.c timeout 600 $TSN/target/release/tsn build __tsnbench.json > $d/build.log 2>&1); then
    echo "tsn build failed: $(grep -v '^生成' $d/build.log | head -1 | cut -c1-200)" > $d/fail; return
  fi
  if [[ " $envs " == *" TSN_BENCH_CC=gcc "* ]]; then cc=( gcc -O2 -w -fno-strict-aliasing -ffp-contract=off -I$TSN/rt $d/out.c -o $d/prog $($TSN/tools/rt-libs.sh $d/out.c) -lm )
  else cc=( $TSN/tools/cc-gc.sh $d/out.c $d/prog ${TSN_BENCH_CCFLAGS:-} ); fi   # TSN_BENCH_CCFLAGS=-O0: the dev build's C level (docs/REPORT-devmode.md)
  if ! "${cc[@]}" > $d/cc.log 2>&1; then
    echo "C compile failed: $(grep error $d/cc.log | head -1 | cut -c1-200)" > $d/fail; return
  fi
}
export -f build; export WORK B TSN TSN_LIBS_ROOT
# the GC-linked build (tools/cc-gc.sh: the build meant for performance, README): needs zig's clang (pip ziglang, installed once per
# machine into /data/home/pyzig when missing); Whippet's program-side headers are vendored in rt/gc/whippet (cc-gc.sh's default)
if ! python3 -c 'import ziglang' 2>/dev/null && [[ ! -x $(cd $TSN/.. && pwd)/tsnative/scriptc-try/shim/clang ]]; then
  if [[ -d /data/home ]]; then
    [[ -f /data/home/pyzig/ziglang/__init__.py ]] || flock /data/home/pyzig.lock sh -c '[ -f /data/home/pyzig/ziglang/__init__.py ] || python3 -m pip install -q --target /data/home/pyzig ziglang==0.17.1' >&2
    export PYTHONPATH=/data/home/pyzig${PYTHONPATH:+:$PYTHONPATH}
  fi
fi
list=$(grep -v '^ *#' $B/libs.txt | grep . | while read -r name rest; do
  if [[ $# -gt 0 ]]; then keep=0; for f in "$@"; do [[ "$name" == *"$f"* ]] && keep=1; done; [[ $keep = 0 ]] && continue; fi
  tsn_shard_skip "$name" && continue; echo "$name $rest"; done)
[[ -z "$list" ]] && { echo "共 0 个：通过 0，出错 0"; exit 0; }
echo "$list" | xargs -P ${TSN_JOBS:-8} -d '\n' -I{} bash -c 'build "$1"' _ {}
# time them one at a time; hold the build lock of the machine meanwhile so no cargo build runs next to the timing
[[ -d /data/home/rb ]] && { exec 8>/data/home/rb/machine.lock; flock -w 300 8; }
NODE_FLAGS="--experimental-strip-types --experimental-transform-types --no-warnings --import file://$B/node-ts-hooks.mjs"
# TSN_BENCH_EXP='<shell>': an experiment instead of the timing: run it in each built library's work dir ($d: prog, out.c, lib/;
# $TSN = the compiler tree; tools/cc-gc.sh etc. usable), print its output (tools/perf-gate.sh does not use this; read the raw output)
if [[ -n "$TSN_BENCH_EXP" ]]; then
  while read -r name dir cfg envs; do d=$WORK/$name; echo "=== $name"; [[ -f $d/fail ]] && { cat $d/fail; continue; }
    (cd $d && export d TSN && env $envs bash -c "$TSN_BENCH_EXP" 2>&1 | tail -c 20000); done <<< "$list"
  echo "共 0 个：通过 0，出错 0"; exit 0
fi
total=0; pass=0; fails=""
while read -r name dir cfg envs; do
  total=$((total+1)); d=$WORK/$name
  if [[ -f $d/fail ]]; then fails+="  $name: $(cat $d/fail)"$'\n'; echo "@@perf {\"name\": \"$name\"}"; continue; fi
  ej=$(python3 -c 'import json,sys; print(json.dumps(dict(a.split("=",1) for a in sys.argv[1:])))' $envs)
  t=$(python3 $B/measure.py $RUNS $d/lib "$ej" $d/prog)
  n=null; [[ "${TSN_BENCH_NODE:-1}" != 0 ]] && n=$(python3 $B/measure.py $RUNS $d/lib "$ej" node $NODE_FLAGS __tsnbench.ts)
  tol=""; for e in $envs; do [[ $e == TSN_BENCH_TOL=* ]] && tol=${e#TSN_BENCH_TOL=}; done
  r=$(TSN_BENCH_TOL_ITEM=$tol python3 - "$name" "$B/$name/expect.txt" "$t" "$n" <<'PY'
import json, sys, hashlib, os
name, exp, t, n = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]), json.loads(sys.argv[4])
want = open(exp, "rb").read() if os.path.exists(exp) else None
r = {"name": name, "host": os.uname().nodename}; err = ""
tol = os.environ.get("TSN_BENCH_TOL_ITEM")
if tol: r["tol_pct"] = float(tol)
if n is not None and "fail" in n: n_fail = n["fail"]; n = None
else: n_fail = None
wmd5 = hashlib.md5(want).hexdigest() if want is not None else (n and n["md5"])
if "fail" in t: err = "tsn program failed: " + t["fail"][:200]
else:
    r["tsn"] = {"ms": t["ms"], "rss_mb": t["rss_mb"], "same_output": wmd5 is None or t["md5"] == wmd5}
    if not r["tsn"]["same_output"]: err = "output differs from %s: %s" % ("expect.txt" if want is not None else "Node", t["out"][:150].replace("\n", " | "))
if n is not None:
    r["node"] = {"ms": n["ms"], "rss_mb": n["rss_mb"], "same_output": wmd5 is None or n["md5"] == wmd5}
    if want is None: r["out"] = n["out"]
    elif not r["node"]["same_output"] and not err: err = "Node output differs from expect.txt (driver or library changed?)"
if n_fail: r["node_fail"] = n_fail[:300]
print(json.dumps(r)); print(err.replace("\n", " "))
PY
)
  echo "@@perf $(echo "$r" | head -1)"
  e=$(echo "$r" | sed -n 2p)
  if [[ -n "$e" ]]; then fails+="  $name: $e"$'\n'; else pass=$((pass+1)); fi
done <<< "$list"
echo "共 $total 个：通过 $pass，出错 $((total-pass))"
[[ -n "$fails" ]] && { echo "出错的："; printf %s "$fails"; }
exit 0
