#!/usr/bin/env python3
"""The release bar (owner's decision, 2026-12-06 17:15): every criterion, its current value, the gap and the worst offenders,
computed from the perf runs only (nothing typed in by hand).

  (1) Unchanged code: every library, systems workload and pi/daemon workload is no slower than Node; the geomean beats
      Bun compile (0.57x Node); no outliers.
  (2) Unchanged code plus AGO hints (typed optimization hints outside the source, docs/ago.md; no code change) reaches
      typed-compute speed (0.28x Node), proven on the "<lib>-ago" library workloads (bench/compare/libs-hinted/<lib>/ago).
  (3) Startup, memory and size stay ahead.

Sources (both optional, each number says where it came from):
  --compare results/<label>.json ...   bench/compare runs (all toolchains incl. Bun compile; libraries, systems, algorithmic,
                                       startup, sizes; run every few days, ~2 h)
  --gate bench/remote/results-<label>.json   a tools/perf-gate.sh run (per merge: bench/ programs vs Node/Go, the library benches
                                       of bench/libs vs Node)
  (bench/compare/results/pi-<label>.json from tools/remote-pirun.sh --time is a compare-format file of group "pi": the pi / daemon
   workloads of criterion (1); pass it after the compare run)
Defaults: bench/compare/results/latest.json + results/pi-latest.json and the newest bench/remote/results-*.json that has library items.
Every worst offender carries the root-cause class and the Worker direction that owns it (bench/compare/owners.json, from the
profiles in the REPORTs), so the table can be handed out directly.

  python3 bench/compare/releasebar.py [--compare ...] [--gate ...] [--md out.md]     (Markdown to stdout or out.md)
  tools/release-bar.sh                                                             (regenerates docs/RELEASE-BAR.md)
bench/compare/site/gen.py leads its page with the same computation (html()).
"""
import argparse, glob, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TSN = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from report import load, med, geomean  # noqa: E402

TARGET_C1 = 0.57    # Bun compile's geomean vs Node (owner's figure)
TARGET_C2 = 0.28    # typed-compute speed vs Node (owner's figure)
JS_RUNTIMES = ("node", "bun", "deno", "bun-aot")
# library workloads in bench/compare/libs-hinted/libs.json: "<lib>-ago" (unchanged code + AGO hint file) is criterion (2);
# "<lib>-hinted"/"<lib>-perf" (source rewritten per tsn hints) are kept for reference; none of them belong to (1)
HINT_SUFFIXES = ("-ago",)                  # criterion (2): unchanged code + AGO hint files (docs/ago.md)
CHANGED = ("-ago", "-hinted", "-perf")     # not unchanged code (AGO hints, source rewrites): left out of criterion (1)


def changed(k):
    return k.endswith(CHANGED)


def hinted(k):
    return k.endswith(HINT_SUFFIXES)


def unhinted_name(k):
    return next(k[:-len(x)] for x in HINT_SUFFIXES if k.endswith(x))
OWNERS = json.load(open(os.path.join(HERE, "owners.json")))


def owner(wid, note=""):
    """(class, worker direction, evidence) for a workload id of either run ("lib-fuse.js", "lib/fuse.js", "sys/json-dyn" ...)."""
    key = wid.replace("lib/", "lib-").replace("sys/", "sys-")
    if note and ("crashed" in note or "incorrect" in note or "unsupported" in note):
        fo = OWNERS["workloads"].get(key, {}).get("fail_owner")
        return "correctness", fo or OWNERS["classes"]["correctness"]["owner"], note
    w = OWNERS["workloads"].get(key)
    if not w:
        return "unclassified", OWNERS["classes"]["unclassified"]["owner"], "no profile in the REPORTs yet"
    owners = []
    for c in w["classes"]:
        o = OWNERS["classes"].get(c, {}).get("owner", "?")
        if o not in owners: owners.append(o)
    return "+".join(w["classes"]), " / ".join(owners), w.get("evidence", "")


def gm(xs):
    xs = [x for x in xs if x]
    return math.exp(sum(map(math.log, xs)) / len(xs)) if xs else None


def newest_gate():
    """The newest full perf-gate result: among the results that time at least 80% of the most library items any result has
    against Node (partial runs such as TSN_PERFLIBS_ONLY lose; a full run that lost one item to a machine problem does not), the
    newest one."""
    cands = []
    for p in glob.glob(os.path.join(TSN, "bench/remote/results-*.json")):
        try:
            d = json.load(open(p))
        except Exception:
            continue
        n = sum(1 for k, v in d.items() if k.startswith("lib/") and (v.get("node") or {}).get("ms") and (v.get("tsn") or {}).get("ms"))
        if n: cands.append((n, p))
    if not cands: return None
    top = max(n for n, _ in cands)
    return max((p for n, p in cands if n >= 0.8 * top), key=when)


def when(p):
    """When a result file was made: the newer of its last commit time and (when it differs from the commit, i.e. a fresh run) its
    mtime. A checkout gives every committed file the same mtime, so mtime alone cannot order committed results."""
    import subprocess
    try:
        ct = int(subprocess.run(["git", "-C", TSN, "log", "-1", "--format=%ct", "--", p], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL).stdout.strip() or 0)
        dirty = subprocess.run(["git", "-C", TSN, "status", "--porcelain", "--", p], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL).stdout.strip()
    except Exception:
        ct, dirty = 0, b"?"
    return os.path.getmtime(p) if (dirty or not ct) else ct


def newest_hinted():
    """The newest bench/compare result that times AGO-hinted library workloads ("<lib>-ago", bench/compare/libs-hinted)."""
    best, key = None, None
    for p in glob.glob(os.path.join(HERE, "results/*.json")):
        try:
            d = json.load(open(p))
        except Exception:
            continue
        if any(hinted(k) for k in d.get("workloads", {})) and (key is None or when(p) > key):
            best, key = p, when(p)
    return best


def compute(compare_paths, gate_path, hinted_path=None):
    C = load(compare_paths) if compare_paths else None
    G = json.load(open(gate_path)) if gate_path else None
    out = {"sources": {"compare": compare_paths or [], "compare_when": (C or {}).get("meta", {}).get("started"),
                       "compare_commit": ((C or {}).get("meta", {}).get("local") or {}).get("tsn_commit"),
                       "gate": gate_path, "gate_when": None}}
    if gate_path:
        import datetime
        out["sources"]["gate_when"] = datetime.datetime.utcfromtimestamp(when(gate_path)).strftime("%Y-%m-%dT%H:%MZ")
    W = C["workloads"] if C else {}

    # ---- (1) unchanged code vs Node
    rows = []          # (source, name, tsn/node or None, note, bun-aot/node or None)
    pending = []       # pi / daemon workloads not runnable yet: (id, title, reason)
    for k, v in sorted(W.items()):
        if v.get("group") not in ("lib", "sys", "pi") or changed(k): continue   # hinted / rewritten: not criterion (1)
        src = "pi" if v.get("group") == "pi" else "compare"
        if v.get("pending"): pending.append((k, v.get("title", k), v["pending"])); continue
        R = v.get("results", {}); n = med(R.get("node", {}))
        if not n:
            if src == "pi":   # the pi timer runs Node only once tsn has built the program
                t = R.get("tsn-gc", {})
                rows.append((src, k, None, ("tsn-gc: " + t["status"]) if t.get("status", "ok") != "ok" else "node: " + R.get("node", {}).get("status", "no result"), None))
            continue
        t = R.get("tsn-gc", {})
        b = med(R.get("bun-aot", {})) if R.get("bun-aot", {}).get("status", "ok") == "ok" else None
        if t.get("status", "ok") != "ok" or not med(t):
            rows.append((src, k, None, "tsn-gc: " + t.get("status", "missing"), b / n if b else None))
        else:
            rows.append((src, k, med(t) / n, "", b / n if b else None))
    for k, v in sorted((G or {}).items()):
        if not k.startswith("lib/"): continue
        n = (v.get("node") or {}).get("ms")
        t = (v.get("tsn") or {}).get("ms")
        if not n: rows.append(("gate", k, None, "Node did not run", None)); continue
        rows.append(("gate", k, t / n if t else None, "" if t else "tsn: no result", None))
    c1 = {"rows": rows}
    for src in ("compare", "gate", "pi"):
        rs = [r for r in rows if r[0] == src]
        if not rs: continue
        ok = [r for r in rs if r[2] is not None]
        c1[src] = {"n": len(rs), "timed": len(ok), "not_slower": sum(1 for r in ok if r[2] <= 1.0),
                   "geomean": gm([r[2] for r in ok]),
                   "bun_aot_geomean_same": gm([r[4] for r in ok if r[4]]) if src == "compare" else None,
                   "tsn_geomean_where_bun": gm([r[2] for r in ok if r[4]]) if src == "compare" else None,
                   "failing": [r for r in rs if r[2] is None]}
    c1["outliers"] = sorted([r for r in rows if r[2] is not None and r[2] > 1.0], key=lambda r: -r[2])
    c1["pi_daemon"] = c1.get("pi")       # None: no pi / daemon workload timed
    c1["pi_pending"] = pending
    out["sources"]["pi"] = [p for p in (compare_paths or []) if os.path.basename(p).startswith("pi-")]
    # how long each run took (the refresh is ~2 h: worth knowing when planning it)
    import datetime
    rt = []
    for p in compare_paths or []:
        try: m = json.load(open(p)).get("meta", {})
        except Exception: continue
        el = m.get("elapsed_s")
        if el is None and m.get("started") and m.get("finished"):
            f = "%Y-%m-%dT%H:%M:%SZ"
            el = (datetime.datetime.strptime(m["finished"], f) - datetime.datetime.strptime(m["started"], f)).total_seconds()
        if el is not None:
            rt.append("%s %d min (%s runs, %s)" % (os.path.basename(p), round(el / 60), m.get("runs", "?"), m.get("machine", "tsn-bench-big")))
    out["sources"]["runtimes"] = rt

    # ---- (2) typed compute
    c2 = {"hinted": None}
    # unchanged library code + its AGO hint file ("<lib>-ago"): from the compare run itself, else the newest run that has them
    HD, hsrc = W, compare_paths
    if not any(hinted(k) for k in W) and hinted_path:
        HD, hsrc = load([hinted_path])["workloads"], [hinted_path]
    HW = {k: v for k, v in HD.items() if hinted(k)}
    hrows = []        # (name, hinted tsn-gc / node, unhinted tsn-gc / node in the same run or None)
    for k, v in sorted(HW.items()):
        R = v.get("results", {}); n = med(R.get("node", {})); t = med(R.get("tsn-gc", {})) if R.get("tsn-gc", {}).get("status", "ok") == "ok" else None
        if not n or not t: continue
        b = None
        src = HD.get(unhinted_name(k))   # the unhinted workload of the same run
        if src:
            bn, bt = med(src["results"].get("node", {})), med(src["results"].get("tsn-gc", {}))
            b = bt / bn if bn and bt else None
        hrows.append((k, t / n, b))
    if hrows:
        c2["hinted"] = {"rows": sorted(hrows, key=lambda r: -r[1]), "n": len(hrows), "geomean": gm([r[1] for r in hrows]), "source": hsrc}
    algo = []
    for k, v in sorted(W.items()):
        if v.get("group") != "algo": continue
        R = v.get("results", {}); n = med(R.get("node", {})); t = med(R.get("tsn-gc", {}))
        if n and t: algo.append(("compare", k, t / n))
    for k, v in sorted((G or {}).items()):
        if k.startswith("lib/"): continue
        n = (v.get("node") or {}).get("ms"); t = (v.get("tsn") or {}).get("ms")
        if n and t: algo.append(("gate", k, t / n))
    c2["rows"] = algo
    for src in ("compare", "gate"):
        rs = [r[2] for r in algo if r[0] == src]
        if rs: c2[src] = {"n": len(rs), "geomean": gm(rs)}
    c2["worst"] = sorted(algo, key=lambda r: -r[2])[:6]

    # ---- (3) startup, memory, size
    c3 = {}
    st = W.get("startup-hello", {})
    if st:
        R, S = st.get("results", {}), st.get("sizes", {})
        warm = {c: med(R[c]) for c in R if R[c].get("status", "ok") == "ok" and med(R[c])}
        cold = {c: R[c]["cold"]["wall_s"]["median"] for c in R if R[c].get("status", "ok") == "ok" and R[c].get("cold", {}).get("wall_s")}
        rss = {c: med(R[c], "rss_mb") for c in R if R[c].get("status", "ok") == "ok" and med(R[c], "rss_mb")}
        size = {}
        for c, sz in S.items():
            if "stripped_bytes" in sz: size[c] = sz["stripped_bytes"]
            elif "exe_bytes" in sz: size[c] = sz["exe_bytes"]
            elif "runtime_bytes" in sz: size[c] = sz["runtime_bytes"] + sz.get("script_bytes", 0)
        c3["startup"] = {"warm": warm, "cold": cold, "rss": rss, "size": size}
    mem = {}
    for c in JS_RUNTIMES:
        rs = []
        for k, v in W.items():
            if v.get("group") not in ("algo", "lib", "sys") or hinted(k): continue
            R = v.get("results", {}); a = med(R.get("tsn-gc", {}), "rss_mb"); b = med(R.get(c, {}), "rss_mb") if R.get(c, {}).get("status", "ok") == "ok" else None
            if a and b: rs.append((k, a / b))
        if rs: mem[c] = {"n": len(rs), "geomean": gm([x for _, x in rs]), "worst": sorted(rs, key=lambda r: -r[1])[:5]}
    c3["memory"] = mem
    sizes = []
    for k, v in W.items():
        if v.get("group") not in ("algo", "lib", "sys") or hinted(k): continue
        S = v.get("sizes", {}); a = S.get("tsn-gc", {}).get("stripped_bytes"); b = S.get("bun-aot", {}).get("exe_bytes")
        if a and b: sizes.append((k, a / b, a))
    c3["size_vs_bun_aot"] = {"n": len(sizes), "geomean": gm([x for _, x, _ in sizes]), "largest": sorted(sizes, key=lambda r: -r[2])[:5]} if sizes else None
    out.update(c1=c1, c2=c2, c3=c3)
    return out


def verdicts(r):
    """[(criterion, PASS/FAIL/NO DATA, one-line current value, one-line gap)]"""
    v = []
    c1 = r["c1"]
    parts, ok = [], True
    for src in ("compare", "gate", "pi"):
        s = c1.get(src)
        if not s: continue
        parts.append("%s: %d/%d no slower than Node, geomean %.2fx" % ("pi/daemon" if src == "pi" else src, s["not_slower"], s["n"], s["geomean"] or float("nan")))
        ok = ok and s["not_slower"] == s["n"] and (s["geomean"] or 9) <= TARGET_C1
    if c1["pi_daemon"] is None: parts.append("pi/daemon: not measured")
    if c1["pi_pending"]: parts.append("not runnable yet: " + ", ".join(k for k, _, _ in c1["pi_pending"]))
    worst = c1["outliers"][0] if c1["outliers"] else None
    gs = [c1[s]["geomean"] for s in ("compare", "gate", "pi") if c1.get(s) and c1[s]["geomean"]]
    gap = []
    if gs and max(gs) > TARGET_C1: gap.append("geomean %.2fx -> %.2fx needs %.0f%% less time" % (max(gs), TARGET_C1, 100 * (1 - TARGET_C1 / max(gs))))
    if c1["outliers"]: gap.append("%d slower than Node, worst %s %.1fx (%s)" % (len(c1["outliers"]), worst[1], worst[2], owner(worst[1])[1]))
    fails = sum(len(c1[s]["failing"]) for s in ("compare", "gate", "pi") if c1.get(s))
    if fails: gap.append("%d not timed (tsn or Node failed)" % fails)
    v.append(("(1) unchanged code: no slower than Node, geomean <= %.2fx, no outliers" % TARGET_C1,
              "NO DATA" if not parts else ("PASS" if ok and not fails and c1["pi_daemon"] is not None and not c1["pi_pending"] else "FAIL"), "; ".join(parts), "; ".join(gap) or "-"))
    c2 = r["c2"]
    parts = ["%s algorithmic (unhinted) geomean %.2fx (n=%d)" % (s, c2[s]["geomean"], c2[s]["n"]) for s in ("compare", "gate") if c2.get(s)]
    H = c2["hinted"]
    gs = [c2[s]["geomean"] for s in ("compare", "gate") if c2.get(s)]
    if H is None:
        parts.append("AGO-hinted workloads: none yet")
        gap = "no hinted workload to prove it on" + ("; unhinted typed programs at %.2fx vs %.2fx" % (max(gs), TARGET_C2) if gs else "")
        st = "NO DATA"
    else:
        parts.insert(0, "AGO-hinted workloads geomean %.2fx (n=%d)" % (H["geomean"], H["n"]))
        st = "PASS" if H["geomean"] <= TARGET_C2 else "FAIL"
        gap = "-" if st == "PASS" else "geomean %.2fx -> %.2fx needs %.0f%% less time; worst %s" % (
            H["geomean"], TARGET_C2, (1 - TARGET_C2 / H["geomean"]) * 100, ", ".join("%s %.2fx" % (k, x) for k, x, _ in H["rows"][:3]))
    v.append(("(2) unchanged code + AGO hints at typed-compute speed (%.2fx Node)" % TARGET_C2, st, "; ".join(parts), gap))
    c3 = r["c3"]
    parts, gap, ok = [], [], True
    s = c3.get("startup")
    if s and "tsn-gc" in s["warm"]:
        others = {c: x for c, x in s["warm"].items() if c in JS_RUNTIMES}
        best = min(others.items(), key=lambda kv: kv[1]) if others else None
        parts.append("hello warm %.1f ms (best JS runtime/Bun compile: %s %.1f ms)" % (s["warm"]["tsn-gc"] * 1000, best[0], best[1] * 1000) if best else "")
        if best and s["warm"]["tsn-gc"] > best[1]: ok = False; gap.append("startup behind " + best[0])
        if "tsn-gc" in s["size"] and "bun-aot" in s["size"]:
            parts.append("hello size %.0f KB vs Bun compile %.1f MB" % (s["size"]["tsn-gc"] / 1e3, s["size"]["bun-aot"] / 1e6))
            if s["size"]["tsn-gc"] > s["size"]["bun-aot"]: ok = False
    for c in ("node", "bun-aot"):
        m = c3["memory"].get(c)
        if m:
            parts.append("peak RSS %.2fx %s (geomean, n=%d)" % (m["geomean"], c, m["n"]))
            if m["geomean"] > 1: ok = False; gap.append("memory behind " + c)
            w = [x for x in m["worst"] if x[1] > 1]
            if w: gap.append("offenders: RSS above %s on %s" % (c, ", ".join("%s %.1fx" % x for x in w[:3])))
    z = c3.get("size_vs_bun_aot")
    if z: parts.append("executables %.3fx Bun compile's (geomean, n=%d)" % (z["geomean"], z["n"]))
    # status by the aggregates (startup, geomean RSS, size); single workloads above the others are listed as offenders
    v.append(("(3) startup, memory, size stay ahead", "NO DATA" if not parts else ("PASS" if ok else "FAIL"), "; ".join(p for p in parts if p), "; ".join(gap) or "-"))
    return v


def md(r):
    L = ["# Release bar", "",
         "Generated by `bench/compare/releasebar.py` from the perf runs; do not edit by hand (regenerate: `tools/release-bar.sh`).", ""]
    s = r["sources"]
    L.append("Sources: compare runs %s (tsn %s, %s); perf gate %s (%s)." % (
        ", ".join(os.path.relpath(p, TSN) if os.path.isabs(p) else p for p in s["compare"]) or "none", (s["compare_commit"] or "?")[:10], s["compare_when"] or "?",
        os.path.relpath(s["gate"], TSN) if s["gate"] else "none", s["gate_when"] or "?"))
    if s.get("runtimes"): L.append("Run times: " + "; ".join(s["runtimes"]) + ".")
    L += ["", "| criterion | status | current | gap |", "|---|---|---|---|"]
    for c, st, cur, gap in verdicts(r):
        L.append("| %s | **%s** | %s | %s |" % (c, st, cur, gap))
    c1 = r["c1"]
    L += ["", "## (1) Unchanged code vs Node", "",
          "tsn time ÷ Node time per workload (GC build; compare = bench/compare medians on the bench machines (tsn-bench-big, -4, -5, -6: one spec, calibrated to match), gate = bench/libs fastest of 5, "
          "pi = pi / daemon workloads, tools/remote-pirun.sh --time medians on a pool machine). "
          "Bun compile column: its time ÷ Node on the same workload (compare only). "
          "Owner: the root-cause class from the profiles in the REPORTs and the Worker direction that owns it (bench/compare/owners.json).", ""]
    for src in ("compare", "gate", "pi"):
        x = c1.get(src)
        if not x: continue
        extra = ""
        if src == "compare" and x["bun_aot_geomean_same"]:
            extra = "; where Bun compile also runs: tsn %.2fx, Bun compile %.2fx" % (x["tsn_geomean_where_bun"], x["bun_aot_geomean_same"])
        L.append("- %s: %d workloads, %d timed, %d no slower than Node, geomean %.2fx (target %.2fx)%s" % (
            src, x["n"], x["timed"], x["not_slower"], x["geomean"] or float("nan"), TARGET_C1, extra))
    if not c1.get("pi"): L.append("- pi / daemon workloads: none timed (run tools/remote-pirun.sh --time, or tools/release-bar.sh --run)")
    for k, t, why in c1["pi_pending"]:
        L.append("- pi / daemon, not runnable yet: %s (%s): %s" % (k, t, why))
    L += ["", "Worst offenders (slower than Node):", "", "| source | workload | tsn ÷ Node | Bun compile ÷ Node | class | owner | evidence |", "|---|---|---|---|---|---|---|"]
    for src, k, x, note, b in c1["outliers"][:20]:
        cl, ow, ev = owner(k)
        L.append("| %s | %s | %.2fx | %s | %s | %s | %s |" % (src, k, x, "%.2fx" % b if b else "–", cl, ow, ev))
    f = [row for s_ in ("compare", "gate", "pi") if c1.get(s_) for row in c1[s_]["failing"]]
    if f:
        L += ["", "Not timed (tsn or Node failed):", "", "| source | workload | why | class | owner |", "|---|---|---|---|---|"]
        for a, b, _, n, _ in f:
            cl, ow, _ = owner(b, n)
            L.append("| %s | %s | %s | %s | %s |" % (a, b, n, cl, ow))
    c2 = r["c2"]
    L += ["", "## (2) Typed compute", ""]
    H = c2["hinted"]
    if H is None:
        L += ["No AGO-hinted workload (`<lib>-ago`) exists yet, so the criterion cannot be checked.", ""]
    else:
        L += ["Unchanged library workloads with their AGO hint file (`<lib>-ago`, bench/compare/libs-hinted; source %s), tsn-gc ÷ Node:" % ", ".join(
            os.path.relpath(p, TSN) for p in H["source"]), "", "| workload | hinted ÷ Node | unhinted ÷ Node (same run) |", "|---|---|---|"]
        for k, x, b in H["rows"]:
            L.append("| %s | %.2fx | %s |" % (k, x, "%.2fx" % b if b else "–"))
        L.append("")
    L += ["Algorithmic programs (already typed), tsn ÷ Node:", ""]
    for s_ in ("compare", "gate"):
        if c2.get(s_): L.append("- %s: geomean %.2fx over %d (target %.2fx)" % (s_, c2[s_]["geomean"], c2[s_]["n"], TARGET_C2))
    if c2["worst"]:
        L.append("- slowest: " + ", ".join("%s %s %.2fx" % w for w in c2["worst"]))
    c3 = r["c3"]
    L += ["", "## (3) Startup, memory, size", ""]
    s = c3.get("startup")
    if s:
        L += ["| hello world | warm | cold | peak RSS | size |", "|---|---|---|---|---|"]
        for c in sorted(s["warm"], key=lambda c: s["warm"][c]):
            L.append("| %s | %.1f ms | %s | %.1f MB | %s |" % (c, s["warm"][c] * 1000, "%.1f ms" % (s["cold"][c] * 1000) if c in s["cold"] else "–",
                                                         s["rss"].get(c, float("nan")), "%.2f MB" % (s["size"][c] / 1e6) if c in s["size"] else "–"))
    for c, m in c3["memory"].items():
        L.append("- peak RSS tsn ÷ %s: geomean %.2fx over %d workloads; highest %s" % (c, m["geomean"], m["n"], ", ".join("%s %.2fx" % w for w in m["worst"][:4])))
    z = c3.get("size_vs_bun_aot")
    if z: L.append("- executable size tsn ÷ Bun compile: geomean %.3fx over %d; largest tsn executables: %s" % (
        z["geomean"], z["n"], ", ".join("%s %.1f MB" % (k, a / 1e6) for k, _, a in z["largest"])))
    return "\n".join(L) + "\n"


def html(r, E):
    """The page's leading section (bench/compare/site/gen.py)."""
    P = ['<section class="bar3"><h2>Release bar</h2><p>The three criteria the owner set for a release, computed from the runs on this page%s. '
         'Regenerated with the page; the same table is in <code>docs/RELEASE-BAR.md</code>.</p>' % (
             " and the per-merge perf gate" if r["sources"]["gate"] else ""),
         '<div class="tw"><table class="barT"><thead><tr><th>criterion</th><th>status</th><th>now</th><th>gap / worst offenders</th></tr></thead><tbody>']
    for c, st, cur, gap in verdicts(r):
        cls = {"PASS": "pass", "FAIL": "fail"}.get(st, "nodata")
        P.append('<tr><th>%s</th><td class="%s">%s</td><td class="wrap">%s</td><td class="wrap">%s</td></tr>' % (E(c), cls, E(st), E(cur), E(gap)))
    P.append('</tbody></table></div>')
    c1 = r["c1"]
    if c1["outliers"]:
        P.append('<h3>(1) Workloads slower than Node (unchanged code)</h3><div class="tw"><table><thead><tr><th>workload</th><th>source</th>'
                 '<th>tsn ÷ Node</th><th>Bun compile ÷ Node</th><th>class</th><th>owner</th></tr></thead><tbody>')
        for src, k, x, note, b in c1["outliers"][:16]:
            cl, ow, ev = owner(k)
            P.append('<tr><th>%s</th><td>%s</td><td class="v o%d">%.2f×</td><td>%s</td><td title="%s">%s</td><td>%s</td></tr>' % (
                E(k), E(src), 3 if x >= 4 else 2 if x >= 2 else 1, x, "%.2f×" % b if b else "–", E(ev), E(cl), E(ow)))
        P.append('</tbody></table></div>')
    f = [row for s_ in ("compare", "gate", "pi") if c1.get(s_) for row in c1[s_]["failing"]]
    if f:
        P.append('<p>Not timed for tsn or Node: %s.</p>' % E("; ".join("%s (%s → %s)" % (b, n, owner(b, n)[1]) for a, b, _, n, _ in f)))
    if c1["pi_pending"]:
        P.append('<p>pi / daemon workloads not runnable yet: %s.</p>' % E("; ".join("%s: %s" % (k, why) for k, _, why in c1["pi_pending"])))
    H = r["c2"]["hinted"]
    if H:
        P.append('<h3>(2) AGO-hinted workloads</h3><p>%s</p>' % E(", ".join("%s %.2f× Node" % (k, x) for k, x, _ in H["rows"])))
    w = r["c2"]["worst"]
    if w:
        P.append('<h3>(2) Typed compute: slowest typed programs (no AGO-hinted workloads exist yet)</h3><p>%s</p>' % E(
            ", ".join("%s %.2f× Node" % (k, x) for _, k, x in w)))
    P.append('</section>')
    return "".join(P)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--compare", nargs="*")
    ap.add_argument("--gate")
    ap.add_argument("--no-gate", action="store_true")
    ap.add_argument("--md")
    a = ap.parse_args()
    comp = a.compare if a.compare is not None else [p for p in [os.path.join(HERE, "results/latest.json"), os.path.join(HERE, "results/pi-latest.json")] if os.path.exists(p)]
    gate = None if a.no_gate else (a.gate or newest_gate())
    text = md(compute(comp, gate, newest_hinted()))
    if a.md: open(a.md, "w").write(text)
    else: sys.stdout.write(text)


if __name__ == "__main__":
    main()
