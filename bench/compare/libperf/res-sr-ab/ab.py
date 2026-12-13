import json, os, subprocess, sys, time, shutil
P = os.path.dirname(os.path.abspath(__file__))
for root, dirs, files in os.walk(P, topdown=False):
    for d in dirs:
        if d == "nm_": os.rename(os.path.join(root, d), os.path.join(root, "node_modules"))
# a second runtime copy with master's string headers
shutil.copytree(P + "/tsn", P + "/tsnold", symlinks=True)
for f in os.listdir(P + "/rtold"): shutil.copy(P + "/rtold/" + f, P + "/tsnold/rt/" + f)
m = json.load(open(P + "/manifest.json"))
for w in m["workloads"]:
    wd = P + "/w/" + w["id"]; proj = wd + "/" + w["tsn_proj"]
    env = dict(os.environ, **w.get("env", {}))
    r = subprocess.run([P + "/tsn/target/release/tsn", "build", w["tsn_tsconfig"]], cwd=proj, env=dict(env, TSN_OUT=wd + "/out.c"), capture_output=True)
    if r.returncode: print(w["title"], "BUILD FAILED", r.stderr[-300:]); continue
    for tag, t, fl in (("new", "tsn", []), ("old", "tsnold", [])):
        r = subprocess.run([P + "/" + t + "/tools/cc.sh", wd + "/out.c", wd + "/p-" + tag, "-g", "-fno-omit-frame-pointer"] + fl, capture_output=True)
        if r.returncode: print(w["title"], tag, "CC FAILED", r.stderr[-400:]); continue
    ts = {"new": [], "old": []}
    for i in range(5):
        for tag in ("old", "new"):
            t0 = time.time(); r = subprocess.run([wd + "/p-" + tag] + w.get("args", []), cwd=proj, env=env, capture_output=True, timeout=900); ts[tag].append(time.time() - t0)
    print(w["title"], {k: round(sorted(v)[2] * 1000, 1) for k, v in ts.items()}, flush=True)
    if w["title"] == "strbench":
        for tag in ("old", "new"):
            r = subprocess.run([wd + "/p-" + tag], cwd=proj, env=env, capture_output=True)
            print(tag, " ".join(l for l in r.stderr.decode().splitlines()), flush=True)
    if w["title"] not in ("marked", "entities"): continue
    subprocess.run(["perf", "record", "-F", "999", "-g", "-o", wd + "/perf.data", "--", wd + "/p-new"] + w.get("args", []), cwd=proj, env=env, capture_output=True)
    r = subprocess.run(["perf", "report", "-i", wd + "/perf.data", "--stdio", "--no-children", "--sort", "sym", "-g", "none", "--percent-limit", "1.5"], capture_output=True)
    print("\n".join(l for l in r.stdout.decode("utf-8", "replace").splitlines() if "%" in l and not l.startswith("#")), flush=True)
