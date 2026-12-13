#!/usr/bin/env python3
"""Remote side of bench/vec/remote.sh. Layout: rv/{run_vec.py, harness.h, rt/, <kernel>/{main.ts,main.go,main.c,out.c,out_before.c}}.
For every kernel builds tsn (after / before) and the hand-written C at -O2 and -O3 -march=x86-64-v3, Go, and runs Node;
each program times itself (best of 3 batches of >= 200 ms) and prints "<label> <n> <GB/s> GB/s" lines on stderr.
Prints one JSON object: {kernel: {variant: {"same": bool, "gbps": {"<label> <n>": GB/s}}}}."""
import json, os, re, subprocess, sys
root = os.path.dirname(os.path.abspath(__file__))
env = dict(os.environ, GOFLAGS="", CGO_ENABLED="0", GOCACHE=os.path.join(root, ".gocache"))
only = sys.argv[1:]
rt = os.path.join(root, "rt")
zlib = os.path.exists("/usr/include/zlib.h")
O2 = "-O2 -ffp-contract=off -fno-strict-aliasing"
O3 = "-O3 -march=x86-64-v3 -ffp-contract=off -fno-strict-aliasing"
def sh(cmd, cwd):
    return subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True, env=env)
res = {"_info": {"gcc": sh("gcc --version | head -1", root).stdout.strip(), "go": sh("go version", root).stdout.strip(),
                 "node": sh("node --version", root).stdout.strip(), "cpu": sh("grep -m1 'model name' /proc/cpuinfo", root).stdout.strip(),
                 "zlib": sh("ls -l /usr/lib/x86_64-linux-gnu/libz.so* 2>/dev/null | tail -1", root).stdout.strip()}}
for k in sorted(os.listdir(root)):
    d = os.path.join(root, k)
    if not os.path.isfile(os.path.join(d, "main.ts")) or (only and k not in only):
        continue
    builds = {}
    for src, tag in (("out.c", "tsn"), ("out_before.c", "tsn_before")):
        if os.path.exists(os.path.join(d, src)):
            # node:zlib: the system zlib (the machine has libz.so.1 but no headers: zlib.h is shipped in zinc/)
            z = f"-DTSN_USE_ZLIB -I{root}/zinc" if "__tsn_zlib_" in open(os.path.join(d, src)).read() else ""
            zl = "/usr/lib/x86_64-linux-gnu/libz.so.1" if z else ""
            builds[f"{tag}_O2"] = f"gcc {O2} -w {z} -I{rt} {src} -o {tag}_O2 {zl} -lm"
            builds[f"{tag}_O3"] = f"gcc {O3} -w {z} -I{rt} {src} -o {tag}_O3 {zl} -lm"
    builds["c_O2"] = f"gcc {O2} -I.. main.c -o c_O2 -ldl -lm"
    builds["c_O3"] = f"gcc {O3} -I.. main.c -o c_O3 -ldl -lm"
    builds["go"] = "go build -o go_bin main.go"
    runs = {}
    for name, cmd in builds.items():
        r = sh(cmd, d)
        if r.returncode != 0:
            runs[name] = {"error": r.stderr[-400:]}
            continue
        runs[name] = ["./" + ("go_bin" if name == "go" else name)]
    runs["node"] = ["node", "--experimental-strip-types", "--no-warnings", "main.ts"]
    ref = None
    out = {}
    for name in ["node"] + [n for n in runs if n != "node"]:
        argv = runs[name]
        if isinstance(argv, dict):
            out[name] = argv
            continue
        p = subprocess.run(argv, cwd=d, capture_output=True, text=True, env=env, timeout=300)
        if name == "node":
            ref = p.stdout
        g = {}
        for line in p.stderr.splitlines():
            m = re.match(r"(\S+) (\d+) ([\d.]+) GB/s", line)
            if m:
                g[f"{m.group(1)} {m.group(2)}"] = float(m.group(3))
        out[name] = {"same": p.stdout == ref, "rc": p.returncode, "gbps": g}
        if p.returncode != 0:
            out[name]["stderr"] = p.stderr[-400:]
    res[k] = out
    print(k, {n: v.get("gbps") for n, v in out.items()}, file=sys.stderr, flush=True)
print(json.dumps(res))
