#!/bin/bash
# Systems workloads in the performance gate: bench/sysperf/run.sh <label>
# Workloads: bench/compare/sys/{hash,hashbin,json} (docs/EVIDENCE-compare.md §1) and bench/sysperf/json-dyn (the same JSON input
# parsed to `any`: the dynamic-value path). This worktree's target/release/tsn (with lib/, rt/ and @types/node) is shipped to the remote
# idle bench machine (the one bench/remote/remote.sh uses) and generates each workload's C there, under the bench lock (nothing is
# compiled here); then it is built with tools/cc-gc.sh (the Whippet build, as
# the library benches of the gate), timed (fastest of TSN_SYS_RUNS, default 5; peak RSS) next to Node, and its stdout compared
# with Node's. Inputs come from bench/compare/sys/gen/gen.ts, generated once per machine (/data/home/sysdata-<hash of gen.ts>).
# Results are merged into bench/remote/results-<label>.json as items "sys/<name>": {"tsn": {ms, rss_mb, same_output}, "node": {...}}
# (the item format of tools/perf-gate.sh). Used by tools/perf-gate.sh; runs alone too.
#   TSN_SYS_ONLY=a,b    only these workloads
# Needs @types/node: $TSN_TYPES_NODE, <worktree>/node_modules/@types/node, or the main checkout's (<root>/tsn/node_modules/@types/node).
set -eu
LABEL=${1:?usage: bench/sysperf/run.sh <label>}
TSN=$(cd "$(dirname "$0")/../.." && pwd)
ROOT=$(cd "$(dirname "$(git -C "$TSN" rev-parse --path-format=absolute --git-common-dir)")/.." && pwd)
M=${TSN_BENCH_MACHINE:-m_agrdzri3vw33jfhjhwba2guy5m}
TYPES=""
for c in "${TSN_TYPES_NODE:-}" "$TSN/node_modules/@types/node" "$ROOT/tsn/node_modules/@types/node"; do
  [[ -n "$c" && -f "$c/index.d.ts" ]] && { TYPES=$(cd "$c" && pwd); break; }
done
[[ -n "$TYPES" ]] || { echo "sysperf: no @types/node (set TSN_TYPES_NODE)" >&2; exit 2; }
WH=${TSN_WHIPPET:-$ROOT/tsnative/gc/whippet}
W=$(mktemp -d); trap 'rm -rf $W' EXIT
D=sp-$LABEL-$$; P=$W/$D
mkdir -p $P/src/node_modules/@types $P/tsn/tools $P/tsn/rt $P/tsn/target/release $P/wh
cp -r "$TYPES" $P/src/node_modules/@types/node
[[ -d "$(dirname "$TYPES")/../undici-types" ]] && cp -r "$(cd "$(dirname "$TYPES")/../undici-types" && pwd)" $P/src/node_modules/undici-types
WL="hash:bench/compare/sys/hash hashbin:bench/compare/sys/hashbin json:bench/compare/sys/json json-dyn:bench/sysperf/json-dyn"
names=""
for w in $WL; do
  n=${w%%:*}; dir=${w#*:}
  if [[ -n "${TSN_SYS_ONLY:-}" && ",$TSN_SYS_ONLY," != *",$n,"* ]]; then continue; fi
  mkdir -p $P/src/$n; cp $TSN/$dir/main.ts $TSN/$dir/tsconfig.json $P/src/$n/
  names="$names $n"
done
# laid out like a checkout: tsn/target/release/tsn finds tsn/lib (../../lib) and tsn/rt (its tsn home)
cp $TSN/target/release/tsn $P/tsn/target/release/; cp -r $TSN/lib $P/tsn/lib
cat > $P/gen.sh <<'GEN'
# on the bench machine, inside the bench lock: each workload's C with the shipped compiler
for n in "$@"; do
  (cd src/$n && TSN_OUT=../../$n.c timeout 300 ../../tsn/target/release/tsn build tsconfig.json > build.log 2>&1) || \
    { rm -f $n.c; echo "sysperf: tsn cannot build $n: $(grep -v '^生成' src/$n/build.log | head -1)" >&2; }
  cp src/$n/main.ts $n.ts
done
rm -rf src
GEN
cp -r $TSN/rt/. $P/tsn/rt/; rm -rf $P/tsn/rt/tests
cp $TSN/tools/cc-gc.sh $TSN/tools/rt-libs.sh $P/tsn/tools/
cp -r $WH/api $P/wh/; mkdir -p $P/wh/benchmarks; cp $WH/benchmarks/*.h $P/wh/benchmarks/
cp $TSN/bench/compare/sys/gen/gen.ts $TSN/bench/sysperf/measure.py $P/
(cd $W && tar czf $D.tgz $D)
IBX="python3 $TSN/tools/ibx.py"
$IBX put $M $W/$D.tgz /data/home/$D.tgz
# zig's clang for cc-gc.sh: pip ziglang 0.17.1 (installed once per machine when missing, as bench/libs does on gate machines)
$IBX exec $M "cd /data/home && tar xzf $D.tgz && cd $D && (python3 -c 'import ziglang' 2>/dev/null || [ -f /data/home/pyzig/ziglang/__init__.py ] || python3 -m pip install -q --target /data/home/pyzig ziglang==0.17.1 >&2) && PYTHONPATH=/data/home/pyzig flock /tmp/tsn-bench.lock sh -c 'bash gen.sh $names && python3 measure.py ${TSN_SYS_RUNS:-5} $names > out.json 2> log.txt'; tail -5 log.txt >&2; cat out.json; cd / && rm -rf /data/home/$D /data/home/$D.tgz" 3600 > $W/out.json
$IBX idle-suspend $M
python3 - "$TSN/bench/remote/results-$LABEL.json" $W/out.json <<'PY'
import json, os, sys
res_p, out_p = sys.argv[1], sys.argv[2]
try: out = json.load(open(out_p))
except ValueError: print("sysperf: no results:\n" + open(out_p).read()[-2000:]); sys.exit(1)
res = json.load(open(res_p)) if os.path.exists(res_p) else {}
for n, r in out.items():
    res["sys/" + n] = r
    t, nd = r.get("tsn"), r.get("node")
    print("sys/%-10s tsn %s  node %s%s" % (n, "%.0f ms %d MB" % (t["ms"], t["rss_mb"]) if t else "-", "%.0f ms %d MB" % (nd["ms"], nd["rss_mb"]) if nd else "-",
          "" if not t or t["same_output"] else "  OUTPUT DIFFERS" ) + ("  (" + r["error"] + ")" if r.get("error") else ""))
json.dump(res, open(res_p, "w"), indent=1)
PY
