#!/usr/bin/env python3
"""Remote side of bench/compare/libperf/run.sh: inside a package made by bench/compare/prepare.py --groups lib,
build each library bench with tsn (GC build, tools/cc-gc.sh), time it against Node (interleaved, median of N),
`perf record` the tsn executable and `node --cpu-prof` the same driver, and write per-library results to res/<name>/.

  prof.py [--runs N] [--no-prof] [--no-node] [name ...]
Output per library: time.json, perf.txt (self samples by symbol), perf-callers.txt (children), node-prof.txt (self time by function),
out.c (generated C), build.log.
"""
import json, os, subprocess, sys, time, glob, statistics, shutil
from concurrent.futures import ThreadPoolExecutor

P = os.path.dirname(os.path.abspath(__file__))
TSN = P + "/tsn"
RES = P + "/res"
args = sys.argv[1:]
RUNS = 5; PROF = True; NODE = True
while args and args[0].startswith("--"):
    a = args.pop(0)
    if a == "--runs": RUNS = int(args.pop(0))
    elif a == "--no-prof": PROF = False
    elif a == "--no-node": NODE = False
man = json.load(open(P + "/manifest.json"))
ws = [w for w in man["workloads"] if w["group"] == "lib" and (not args or w["title"] in args)]
os.makedirs(RES, exist_ok=True)
SHIM = P + "/tsnative/scriptc-try/shim"


def sh(cmd, cwd=None, env=None, timeout=900):
    e = dict(os.environ); e.update(env or {})
    t = time.time()
    try:
        p = subprocess.run(cmd, cwd=cwd, env=e, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout)
        return p.returncode, p.stdout, p.stderr, time.time() - t
    except subprocess.TimeoutExpired:
        return -9, b"", b"timeout", time.time() - t


def build(w):
    wd = P + "/w/" + w["id"]; r = RES + "/" + w["title"]; os.makedirs(r, exist_ok=True)
    outc = wd + "/out.c"
    rc, o, e, dt = sh([TSN + "/target/release/tsn", "build", w["tsn_tsconfig"]], cwd=wd + "/" + w["tsn_proj"],
                      env=dict(w.get("env", {}), TSN_OUT=outc))
    open(r + "/build.log", "wb").write(o + e)
    if rc != 0: return w, "tsn build failed: " + (o + e).decode("utf-8", "replace")[-300:]
    shutil.copy(outc, r + "/out.c")
    env = {"PATH": "/data/home/cmp/tools/zigvenv/bin:" + os.environ["PATH"]}
    rc, o, e, _ = sh([TSN + "/tools/cc-gc.sh", outc, wd + "/tsn-gc"], env=env)
    if rc != 0: return w, "cc-gc failed: " + e.decode("utf-8", "replace")[-300:]
    if PROF:
        rc, o, e, _ = sh([TSN + "/tools/cc-gc.sh", outc, wd + "/tsn-gc-fp", "-fno-omit-frame-pointer", "-g"], env=env)
        if rc != 0: return w, "cc-gc (fp) failed: " + e.decode("utf-8", "replace")[-300:]
    return w, None


CT = "/data/home/cmp/tools"
NODE_CMD = [CT + "/node/bin/node"]
BUN = CT + "/bun/bun"


def runone(cmd, w):
    return sh(cmd, cwd=P + "/w/" + w["id"] + "/src", env=w.get("env", {}), timeout=300)


with ThreadPoolExecutor(4) as ex:
    built = list(ex.map(build, ws))

for w, err in built:
    r = RES + "/" + w["title"]; wd = P + "/w/" + w["id"]
    res = {"name": w["title"]}
    if err:
        res["error"] = err; json.dump(res, open(r + "/time.json", "w"), indent=1); print(w["title"], "ERROR", err[:200]); continue
    tcmd = [wd + "/tsn-gc"] + w.get("args", [])
    rcb, o, e, _ = sh([BUN, "build", w["bundle_src"], "--target=node", "--format=esm", "--outfile", wd + "/bundle.mjs"], cwd=wd + "/src")
    if rcb != 0: res["bundle_error"] = e.decode("utf-8", "replace")[-300:]
    ncmd = NODE_CMD + [wd + "/bundle.mjs"] + w.get("args", [])
    rc, to, te, _ = runone(tcmd, w)
    res["tsn_rc"] = rc
    if NODE:
        rc2, no, ne, _ = runone(ncmd, w)
        res["node_rc"] = rc2; res["same_output"] = (to == no)
        if to != no: res["diff"] = [to.decode("utf-8", "replace")[:300], no.decode("utf-8", "replace")[:300], ne.decode("utf-8", "replace")[:1500]]
    tt, nt = [], []
    if rc == 0:
        for i in range(RUNS):
            x = runone(tcmd, w); tt.append(x[3]); res["tsn_stderr"] = x[2].decode("utf-8", "replace")[-3000:]
            if NODE: y = runone(ncmd, w); nt.append(y[3]); res["node_stderr"] = y[2].decode("utf-8", "replace")[-3000:]
    res["tsn_ms"] = round(statistics.median(tt) * 1000, 1) if tt else None
    res["node_ms"] = round(statistics.median(nt) * 1000, 1) if nt else None
    res["tsn_all"] = [round(x * 1000, 1) for x in tt]; res["node_all"] = [round(x * 1000, 1) for x in nt]
    if os.environ.get("STRSTAT") and rc == 0:  # STRSTAT=1: a build with -DTSN_STRSTAT (rt/tsn_str.h), its counters in time.json
        outc = wd + "/out.c"
        rs = sh([TSN + "/tools/cc-gc.sh", outc, wd + "/tsn-gc-ss", "-DTSN_STRSTAT"], env={"PATH": "/data/home/cmp/tools/zigvenv/bin:" + os.environ["PATH"]})
        if rs[0] != 0: res["strstat"] = ["build failed: " + rs[2].decode("utf-8", "replace")[-300:]]
        else:
            res["strstat"] = [l for l in runone([wd + "/tsn-gc-ss"] + w.get("args", []), w)[2].decode("utf-8", "replace").splitlines() if l.startswith("strstat")]
    if PROF and rc == 0:
        pd = wd + "/perf.data"
        sh(["perf", "record", "-F", "2999", "-g", "-o", pd, "--", wd + "/tsn-gc-fp"] + w.get("args", []), cwd=wd + "/src", env=w.get("env", {}))
        rc3, o, e, _ = sh(["perf", "report", "-i", pd, "--stdio", "--no-children", "--sort", "sym", "-g", "none", "--percent-limit", "0.2"])
        open(r + "/perf.txt", "wb").write(o)
        rc3, o, e, _ = sh(["perf", "report", "-i", pd, "--stdio", "--children", "--sort", "sym", "-g", "none", "--percent-limit", "1"])
        open(r + "/perf-children.txt", "wb").write(o)
        rc3, o, e, _ = sh(["perf", "report", "-i", pd, "--stdio", "--no-children", "--sort", "sym", "-g", "caller,0.5,callee,function,percent", "--percent-limit", "1.5"])
        open(r + "/perf-callers.txt", "wb").write(o[:400000])
        for sym in [x for x in os.environ.get("ANNOTATE", "").split(",") if x]:  # ANNOTATE=sym1,sym2: perf annotate of these symbols
            rc3, o, e, _ = sh(["perf", "annotate", "-i", pd, "--stdio", "-s", sym])
            open(r + "/annotate-" + sym + ".txt", "wb").write(o[:200000])
        os.remove(pd)
    if PROF and NODE:
        pdir = wd + "/nprof"; shutil.rmtree(pdir, ignore_errors=True)
        runone(NODE_CMD + ["--cpu-prof", "--cpu-prof-dir=" + pdir, wd + "/bundle.mjs"] + w.get("args", []), w)
        fs = glob.glob(pdir + "/*.cpuprofile")
        if fs:
            prof = json.load(open(fs[0])); nodes = {n["id"]: n for n in prof["nodes"]}
            self_t = {}
            dts = prof.get("timeDeltas", [])
            for sid, dt in zip(prof.get("samples", []), dts):
                cf = nodes[sid]["callFrame"]
                k = "%s %s:%d" % (cf["functionName"] or "(anon)", os.path.basename(cf["url"]), cf["lineNumber"] + 1)
                self_t[k] = self_t.get(k, 0) + dt
            tot = sum(self_t.values()) or 1
            with open(r + "/node-prof.txt", "w") as f:
                for k, v in sorted(self_t.items(), key=lambda kv: -kv[1])[:60]:
                    f.write("%6.2f%%  %s\n" % (100.0 * v / tot, k))
    json.dump(res, open(r + "/time.json", "w"), indent=1)
    print(w["title"], "tsn", res["tsn_ms"], "node", res["node_ms"], "same", res.get("same_output"), "rc", rc, flush=True)
