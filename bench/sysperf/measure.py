#!/usr/bin/env python3
"""Runs on the bench machine (bench/sysperf/run.sh): measure.py <runs> <name>...
Builds <name>.c with tsn/tools/cc-gc.sh, times it and Node (<name>.ts) on the generated input, compares stdout; prints JSON."""
import hashlib, json, os, subprocess, sys, time

runs = int(sys.argv[1]); names = sys.argv[2:]
here = os.path.dirname(os.path.abspath(__file__))
gen = os.path.join(here, "gen.ts")
data = "/data/home/sysdata-" + hashlib.sha256(open(gen, "rb").read()).hexdigest()[:12]
if not os.path.exists(os.path.join(data, "blob.bin")):
    os.makedirs(data + ".tmp", exist_ok=True)
    subprocess.run(["node", "--experimental-strip-types", "--no-warnings", gen, data + ".tmp"], check=True)
    os.rename(data + ".tmp", data)
inputs = {"hash": "blob.txt", "hashbin": "blob.bin", "json": "data.json", "json-dyn": "data.json", "regex": "log.txt"}
env = dict(os.environ, TSN_WHIPPET=os.path.join(here, "wh"))

def measure(argv):
    best, rss, out = None, 0, None
    for _ in range(runs):
        t0 = time.perf_counter()
        p = subprocess.Popen(argv, cwd=here, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        o, e = p.communicate()
        dt = (time.perf_counter() - t0) * 1000
        if p.returncode != 0:
            return {"fail": e.decode("utf-8", "replace")[-300:]}
        best = dt if best is None else min(best, dt)
        out = o
    # peak RSS of one more run, through /usr/bin/time (Popen.communicate reaps the child before wait4 could read its rusage)
    r = subprocess.run(["/usr/bin/time", "-f", "%M"] + argv, cwd=here, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    try: rss = int(r.stderr.decode().strip().split("\n")[-1]) // 1024
    except ValueError: rss = 0
    return {"ms": round(best, 1), "rss_mb": rss, "out": out}

res = {}
for n in names:
    arg = os.path.join(data, inputs[n])
    r = {}
    nd = measure(["node", "--experimental-strip-types", "--no-warnings", n + ".ts", arg])
    if "fail" in nd: r["error"] = "node failed: " + nd["fail"]; nd = None
    if not os.path.exists(os.path.join(here, n + ".c")):
        r.setdefault("error", "tsn could not build it")
    else:
        b = subprocess.run([os.path.join(here, "tsn/tools/cc-gc.sh"), n + ".c", n], cwd=here, env=env, capture_output=True)
        if b.returncode != 0:
            r["error"] = "cc-gc: " + b.stderr.decode("utf-8", "replace")[-300:]
        else:
            t = measure(["./" + n, arg])
            if "fail" in t: r["error"] = "tsn failed: " + t["fail"]
            else:
                r["tsn"] = {"ms": t["ms"], "rss_mb": t["rss_mb"], "same_output": nd is None or t["out"] == nd["out"]}
    if nd: r["node"] = {"ms": nd["ms"], "rss_mb": nd["rss_mb"], "same_output": True}
    res[n] = r
    print(n, {k: v.get("ms") if isinstance(v, dict) else v for k, v in r.items()}, file=sys.stderr, flush=True)
print(json.dumps(res))
