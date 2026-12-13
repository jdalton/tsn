#!/usr/bin/env python3
"""bench/libs/run.sh helper: measure.py RUNS CWD ENV-JSON CMD... -> one JSON line {ms, rss_mb, md5, out} (fastest of RUNS),
or {"fail": <exit code and the end of stderr>}."""
import hashlib, json, os, resource, subprocess, sys, time
runs, cwd, envs, argv = int(sys.argv[1]), sys.argv[2], json.loads(sys.argv[3]), sys.argv[4:]
env = dict(os.environ, **envs)
best, out = None, None
for _ in range(runs):
    t0 = time.perf_counter()
    p = subprocess.Popen(argv, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    try:
        o, e = p.communicate(timeout=120)
    except subprocess.TimeoutExpired:
        p.kill(); p.wait(); print(json.dumps({"fail": "timeout (120 s)"})); sys.exit(0)
    dt = (time.perf_counter() - t0) * 1000
    if p.returncode != 0:
        print(json.dumps({"fail": "exit code %d: %s" % (p.returncode, e.decode("utf-8", "replace").strip()[-300:])})); sys.exit(0)
    best = dt if best is None or dt < best else best
    out = o
rss = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss // 1024
print(json.dumps({"ms": round(best, 1), "rss_mb": rss, "md5": hashlib.md5(out).hexdigest(), "out": out.decode("utf-8", "replace")[:4000]}))
