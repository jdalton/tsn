#!/usr/bin/env python3
"""tools/forge/libbench.py <outdir> <lib...> — bench/compare library workloads (unchanged upstream trees from
tools/libs-pristine.py fetch) built with emit_c (multi-unit, prebuilt runtime) and with --backend=forge. Per library: forge
coverage, build times (comp = tsn to C [+ object], cc = C compiler + link; runtime archives warm), best-of-RUNS run time,
stripped size, output equality. RUNS (default 3)."""
import json, os, shutil, subprocess, sys, time
TSN = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
X = os.path.join(TSN, "target/release/tsn")
out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True)
env = dict(os.environ, TSN_NO_TELEMETRY="1")
arch = subprocess.check_output([os.path.join(TSN, "tools/forge/build-rt.sh"), "-DTSN2_CTR=1", "-DTSN2_GETM_PROTO=1"], text=True).strip()
env["TSN_FORGE_RTSYMS"] = arch + ".syms"
libs = {l["name"]: l for l in json.load(open(os.path.join(TSN, "bench/compare/libs/libs.json")))}
RUNS = int(os.environ.get("RUNS", "3"))

def timed(cmd, cwd, e, log):
    t = time.time()
    r = subprocess.run(cmd, cwd=cwd, env=e, stdout=log, stderr=subprocess.STDOUT)
    return time.time() - t, r.returncode

def best(exe, cwd):
    b = 1e9
    for _ in range(RUNS):
        t = time.time(); subprocess.run([exe], cwd=cwd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=300); b = min(b, time.time() - t)
    return b

rows = []
hdr = f"{'lib':<12} {'fn%':>6} {'inst%':>6} | {'c.comp':>6} {'c.cc':>6} {'c.tot':>6} | {'f.comp':>6} {'f.cc':>6} {'f.tot':>6} | {'run.c':>7} {'run.f':>7} {'x':>5} | {'size.c':>9} {'size.f':>9} {'x':>5} | out | hot coverage, top hot fallbacks"
print(hdr); print("-" * len(hdr))
for n in sys.argv[2:]:
    w = os.path.join(out, n); shutil.rmtree(w, ignore_errors=True)
    shutil.copytree(os.path.join(TSN, "../tsnative/libs-pristine", n), w, symlinks=True)
    m = os.path.join(TSN, "bench/compare/libs", n)
    for f in os.listdir(m):
        if f not in ("bench.ts", "bench-v1.ts", "tsconfig.json", "upstream.sha256") and os.path.isfile(os.path.join(m, f)):
            shutil.copy(os.path.join(m, f), w)
    shutil.copy(os.path.join(m, "bench.ts"), os.path.join(w, "cmp-bench.ts"))
    shutil.copy(os.path.join(m, "tsconfig.json"), os.path.join(w, "cmp-bench.tsconfig.json"))
    e = dict(env)
    if libs[n].get("no_typecheck"): e["TSN_NO_TYPECHECK"] = "1"
    e.update(libs[n].get("env", {}))
    log = open(os.path.join(w, "build.log"), "w")
    c1, r1 = timed([X, "build", "cmp-bench.tsconfig.json"], w, dict(e, TSN_OUT="ref.c"), log)
    c2, r2 = timed(["bash", os.path.join(TSN, "tools/v2-rtpgo-cc.sh"), "ref.c", "ref"], w, e, log)
    ef = dict(e, TSN_BACKEND="forge", TSN_FORGE_OBJ=os.path.join(w, "f.o"), TSN_FORGE_STATS="2", TSN_OUT="f.c")
    flog = open(os.path.join(w, "f.log"), "w")
    f1, r3 = timed([X, "build", "cmp-bench.tsconfig.json"], w, ef, flog)
    f2, r4 = timed(["bash", os.path.join(TSN, "tools/forge/forge-cc.sh"), "f.c", "f.o", "fprog"], w, e, flog)
    flog.close()
    if r1 or r2 or r3 or r4:
        print(f"{n:<12} build failed: emit_c {r1}/{r2} forge {r3}/{r4} (see {w})"); continue
    ro = subprocess.run(["./ref"], cwd=w, capture_output=True, timeout=300).stdout
    fo = subprocess.run(["./fprog"], cwd=w, capture_output=True, timeout=300).stdout
    rc, rf = best("./ref", w), best("./fprog", w)
    # hot coverage: the counting build's entries per function x its LIR ops (src/fncount.rs), the share Forge compiled; the
    # fallback reasons weighted the same way
    hot = {}
    cl = open(os.path.join(w, "cnt.log"), "w")
    if not timed([X, "build", "cmp-bench.tsconfig.json"], w, dict(e, TSN_OUT="cnt.c", TSN_V2_FN_COUNT="1", TSN_V2_FN_TABLE=os.path.join(w, "fn.tsv")), cl)[1] \
            and not timed(["bash", os.path.join(TSN, "tools/v2-rtpgo-cc.sh"), "cnt.c", "cnt"], w, e, cl)[1]:
        subprocess.run(["./cnt"], cwd=w, env=dict(e, TSN_V2_FN_COUNT_OUT=os.path.join(w, "cnt.tsv")), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=600)
        ops = {l.split("\t")[0]: int(l.split("\t")[3]) for l in open(os.path.join(w, "fn.tsv")) if l.count("\t") >= 3 and l.split("\t")[3].isdigit()}
        if os.path.exists(os.path.join(w, "cnt.tsv")):
            for l in open(os.path.join(w, "cnt.tsv")):
                x = l.split("\t")
                if len(x) >= 2 and x[1].isdigit():
                    hot[x[0]] = int(x[1]) * max(ops.get(x[0], 1), 1)
    why = {}
    for l in open(os.path.join(w, "f.log")):
        if l.startswith("forge fn "):
            x = l.rstrip("\n").split(" ")
            why[x[2]] = x[-1]
    tot = sum(hot.values()) or 1
    hotf = 100 * sum(v for k, v in hot.items() if why.get(k) == "ok") / tot
    agg = {}
    for k, v in hot.items():
        r = why.get(k, "?")
        if r != "ok": agg[r] = agg.get(r, 0) + v
    top = sorted(agg.items(), key=lambda kv: -kv[1])[:3]
    subprocess.run(["strip", "-o", "ref.s", "ref"], cwd=w); subprocess.run(["strip", "-o", "f.s", "fprog"], cwd=w)
    sc, sf = os.path.getsize(os.path.join(w, "ref.s")), os.path.getsize(os.path.join(w, "f.s"))
    cov = [l for l in open(os.path.join(w, "f.log")) if l.startswith("forge: ")][0].split()
    # (that line counts every function lowered, also those link leaves out; the table's columns are about the program)
    fa, fb = map(int, cov[1].split("/")); ia, ib = map(int, cov[3].split("/"))
    row = dict(lib=n, fn=100 * fa / fb, inst=100 * ia / ib, c1=c1, c2=c2, f1=f1, f2=f2, rc=rc, rf=rf, sc=sc, sf=sf, same=ro == fo, hot=hotf, top=[(r, round(100 * v / tot, 1)) for r, v in top])
    rows.append(row)
    print(f"{n:<12} {row['fn']:6.1f} {row['inst']:6.1f} | {c1:6.2f} {c2:6.2f} {c1+c2:6.2f} | {f1:6.2f} {f2:6.2f} {f1+f2:6.2f} | {rc:7.3f} {rf:7.3f} {rf/rc:5.2f} | {sc:9d} {sf:9d} {sf/sc:5.2f} | {'same' if row['same'] else 'DIFF'} | hot {hotf:5.1f}% fallback: {', '.join(f'{r} {p}%' for r, p in row['top'])}", flush=True)
if rows:
    import math
    g = lambda k1, k2: math.exp(sum(math.log(r[k1] / r[k2]) for r in rows) / len(rows))
    print(f"geomean: run forge/emit_c {g('rf','rc'):.3f}, size {g('sf','sc'):.3f}")
json.dump(rows, open(os.path.join(out, "rows.json"), "w"), indent=1)
