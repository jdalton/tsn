#!/bin/bash
# v2-types-libs.sh — the library workloads of bench/compare (group lib; tools/v2-libbench.sh) built by v2 with and without type
# facts (src/types.rs), timed on the bench machine.
#   tools/v2-types-libs.sh [names...]      TYPES="off on trust" (TSN_V2_TYPES values, the first is the baseline), RUNS=3, PERF=1 (the hottest functions)
# Columns: time (ms, best of RUNS, the modes take turns) and .text per mode, and `points`: the program's primitive check points
# proven / pass / open (src/types.rs `report`); 0 points: the library is .js, type facts cannot change it.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
libs=(); [ $# -gt 0 ] && libs=(--libs "$(IFS=,; echo "$*")")
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib "${libs[@]}" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; }
P=$W/pkg
cp "$TSN/tools/v2-libs.sh" $P/tsn/tools/
python3 - $P <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    for w in json.load(open(p + "/manifest.json"))["workloads"]:
        f.write("%s %s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"], w["bundle_src"]))
PY
cat > $P/build.sh <<'SH'
# build.sh <id> <dir> <tsconfig> <entry>
R=$PWD; T=$R/tsn; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
bun build $4 --target=node --format=esm --outfile $O/bundle.mjs > $O/bun.log 2>&1
for m in $TYPES; do
  rm -f $O/st.$m
  if ! TSN_V2=1 TSN_V2_TYPES=${m%%-again} TSN_V2_TYPES_STATS=$O/st.$m TSN_OUT=$O/$m.c timeout 600 $T/target/release/tsn build $3 > $O/$m.log 2>&1; then echo "build: $(grep -v '^$' $O/$m.log | head -1)" > $O/fail.$m
  elif ! timeout 900 gcc -O2 -w -I $T/rt -o $O/$m $O/$m.c $(bash $T/tools/v2-libs.sh $O/$m.c) -lm > $O/cc.$m 2>&1; then echo "cc: $(head -1 $O/cc.$m)" > $O/fail.$m; fi
done
exit 0
SH
cat > $P/run.py <<'PY'
import math, os, subprocess, sys, time
modes, runs, limit = os.environ["TYPES"].split(), int(os.environ["RUNS"]), int(os.environ["LIMIT"])
node = "/data/home/node24/bin/node" if os.path.exists("/data/home/node24/bin/node") else "node"
def run(cmd, cwd):
    s = time.perf_counter()
    try: p = subprocess.run(cmd, cwd=cwd, stdin=subprocess.DEVNULL, capture_output=True, timeout=limit, env=dict(os.environ, TSN2_TYPES_OUT=os.path.abspath("ty-run.txt")))
    except subprocess.TimeoutExpired: return None, b"timeout"
    t = (time.perf_counter() - s) * 1000
    return (t, p.stdout) if p.returncode == 0 else (None, b"exit %d " % p.returncode + p.stderr[-200:])
print("%-26s" % "program" + "".join("%12s" % m for m in modes) + "%9s" % "node" + "".join("%9s" % (m + "/" + modes[0])[:9] for m in modes[1:]) + "".join("%11s" % ("txt." + m) for m in modes) + "  points")
rat, txt, notes = {m: [] for m in modes}, {m: [] for m in modes}, []
for line in open("list"):
    id, d, conf, entry = line.split(); o = os.path.abspath("w/%s/o" % id); cwd = "w/%s/%s" % (id, d)
    tn, exp = run([node, o + "/bundle.mjs"], cwd)
    best, text, bad = {}, {}, set()
    for r in range(runs):
        for m in modes:
            if m in bad or not os.path.exists(o + "/" + m):
                if m not in bad: notes.append((id, m, open(o + "/fail." + m).read().strip()[:200] if os.path.exists(o + "/fail." + m) else "?")); bad.add(m)
                continue
            t, out = run([o + "/" + m], cwd)
            if t is None or out != exp: bad.add(m); notes.append((id, m, out.decode("latin1")[-200:] if t is None else "output differs")); best.pop(m, None); continue
            best[m] = min(best.get(m, 1e9), t)
    for m in modes:
        if m not in bad: text[m] = int(next(l.split()[1] for l in subprocess.run(["size", "-A", o + "/" + m], capture_output=True, text=True).stdout.splitlines() if l.startswith(".text")))
    pts = {}
    sm = next((m for m in modes if os.path.exists(o + "/st." + m) and os.path.getsize(o + "/st." + m)), None)
    if sm:
        for l in open(o + "/st." + sm): pts[l.split()[0]] = pts.get(l.split()[0], 0) + 1
    b = modes[0]
    if not sum(pts.values()): tag = "0 (.js)"
    else: tag = "%d/%d/%d" % (pts.get("proven", 0), pts.get("pass", 0), pts.get("open", 0))
    row = "%-26s" % id.replace("lib-", "") + "".join("%12s" % ("%.0f" % best[m] if m in best else "-") for m in modes) + "%9s" % ("%.0f" % tn if tn else "-")
    for m in modes[1:]:
        if m in best and b in best:
            if sum(pts.values()): rat[m].append(best[m] / best[b]); txt[m].append(text[m] / text[b])
            row += "%9.3f" % (best[m] / best[b])
        else: row += "%9s" % "-"
    print(row + "".join("%11s" % text.get(m, "-") for m in modes) + "  " + tag, flush=True)
g = lambda l: math.exp(sum(map(math.log, l)) / len(l)) if l else 0
for m in modes[1:]: print("geomean %s/%s over the %d programs with check points: time %.4f, .text %.4f" % (m, modes[0], len(rat[m]), g(rat[m]), g(txt[m])))
for n in notes: print("note:", *n)
# TSN_V2_TYPES=stat (src/types.rs RECV): executions of property operations by the receiver's type
for line in open("list") if "stat" in modes else []:
    id, d, conf, entry = line.split(); o = os.path.abspath("w/%s/o" % id)
    if os.path.exists("ty-run.txt"): os.remove("ty-run.txt")
    if os.path.exists(o + "/stat"): run([o + "/stat"], "w/%s/%s" % (id, d))
    if os.path.exists("ty-run.txt"): print("recv", id.replace("lib-", ""), "; ".join(l.strip() for l in open("ty-run.txt")))
PY
cat > $P/run.sh <<'SH'
export PATH=/data/home/.local/bin:/data/home/.bun/bin:$PATH
xargs -P 6 -L 1 bash build.sh < list
python3 run.py
[ -n "$PERF" ] && while read id dir rest; do for m in $TYPES; do O=$PWD/w/$id/o; [ -x $O/$m ] || continue; echo "== perf ${id#lib-} $m"
  (cd w/$id/$dir; perf record -o $O/perf.data $O/$m > /dev/null 2>&1; perf report -i $O/perf.data --stdio -g none 2>/dev/null | grep -E '^ +[0-9]' | head -22 | cut -c1-130); done; done < list
exit 0
SH
D=lt-$$; IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:-$($IBX default-machine bench)}; A=/data/home/.tsn-active/$D
tar czf $W/$D.tgz -C $P .
$IBX put $M $W/$D.tgz /data/home/$D.tgz
set +e
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -f $A' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && export TYPES='${TYPES:-off on trust}' RUNS=${RUNS:-3} PERF=${PERF:-} LIMIT=${LIMIT:-60} && flock ${LOCK:-/tmp/tsn-bench.lock} bash run.sh 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-6600}
rc=$?
[ $rc = 0 ] || $IBX exec $M "rm -rf $A /data/home/$D /data/home/$D.tgz" 60
$IBX idle-suspend $M
exit $rc
