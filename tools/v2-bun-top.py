#!/usr/bin/env python3
"""v2-bun-top.py — per library, where v2's time goes (function level) next to where Bun's goes (docs/REPORT-v2bun.md).
  v2-bun-top.py <dir> [lib ...]      <dir>: what `BUN=1 KEEPC=1 tools/v2-gap.sh` wrote (one subdirectory per library, plus `startup`)
  TOP=8: rows per table; --md: Markdown
Per library: v2 and Bun best wall ms; v2's hot items by self time, where an item is the first decisive frame from the leaf (the
rules of tools/v2-gap-class.py: libc / kernel / type tests / boxing are transparent and go to the runtime function or user function
that called them), named `rt:<function>` (out-of-line or inlined runtime helper, with its file) or `js:<JS name> (<source file>)`
(the program's or lib's own code); v2's categories; v2's fixed cost (samples outside main, in tsn2_start, in lib module
bodies called from main); Bun's hot functions by self time (bun --cpu-prof, JSC names; `(program)` = native code outside JS
frames, `(garbage collector)` = GC) and its profile's total.
"""
import collections, gzip, importlib.util, json, os, re, sys

H = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("gc", os.path.join(H, "v2-gap-class.py")); G = importlib.util.module_from_spec(spec)
sys.argv, argv = sys.argv[:1], sys.argv; spec.loader.exec_module(G); sys.argv = argv
TOP = int(os.environ.get("TOP", "8"))


def jsname(fr, lib):
    fn, _, f = fr.lstrip("~").rpartition("@")
    m = re.match(r"^([a-z])_([0-9a-f]{16})$", fn)
    if m:
        h = m.group(2); src = lib["fnfile"].get(h, "?")
        src = re.sub(r"^tsn:/(lib/.*)$", r"\1", src); src = re.sub(r"^.*/(node_modules/[^/]+/|src/)?", "", src) if not src.startswith("lib/") else src
        return "js:%s (%s)" % (lib["fnname"].get(h, fn) or "<anon>", src)
    return "js:" + fn


def item(stack, lib):
    first_t = None
    for fr in stack:
        c, m, user = G.v2_rule(fr, lib)
        if user: return (jsname(fr, lib), "user")
        fn, _, f = fr.lstrip("~").rpartition("@"); f = re.sub(r":[0-9?]+$", "", f)
        lab = ("rt:%s [%s]" % (fn, f)) if f.startswith("tsn2") else ("%s [%s]" % (fn, f))
        if f.endswith(".c") and f != "tsn2_unwind.c":    # lib code (built-ins written in TS)
            lab = jsname(fr, lib)
        if m == "T":
            if first_t is None: first_t = (lab, c)
            continue
        return (lab, c)
    return first_t or ("?", "other")


def fixed(lib):
    """main-thread samples: outside main (exec, loader, libc start/exit), tsn2_start, lib module bodies run by main"""
    out = collections.Counter(); tot = 0
    for th, n, s in lib["v2"]:
        if th != "main": continue
        tot += n
        names = [fr.lstrip("~").split("@")[0] for fr in s]
        if "main" not in names:   # (also deep stacks cut at 40 frames and libc leaves without a frame pointer: an upper bound)
            if len(s) < 40 and any("ld-linux" in fr or fr.endswith("@[k]") for fr in s): out["loader/kernel outside main"] += n
            continue
        i = names.index("main")
        if any(x in ("tsn2_start", "tsn2_init_protos", "tsn2_gc_stack_base") for x in names[:i]): out["tsn2_start"] += n; continue
        if i > 0:
            m = re.match(r"^[a-z]_([0-9a-f]{16})$", names[i - 1])
            if m and lib["fnfile"].get(m.group(1), "").startswith("tsn:/lib/"): out["lib init"] += n
    return out, tot


def bunprof(d):
    p = d + "/bun.cpuprofile.gz"
    if not os.path.exists(p): return None
    j = json.load(gzip.open(p, "rt"))
    nodes = {n["id"]: n for n in j["nodes"]}
    self_us = collections.Counter()
    ts = j.get("timeDeltas") or []
    for k, sid in enumerate(j.get("samples", [])):
        dt = ts[k + 1] if k + 1 < len(ts) else 0
        cf = nodes[sid]["callFrame"]; url = os.path.basename(cf.get("url") or "")
        self_us["%s%s" % (cf.get("functionName") or "(anon)", " (%s:%d)" % (url, cf.get("lineNumber", -1) + 1) if url else "")] += max(dt, 0)
    tot = sum(self_us.values())
    return {"tot_ms": tot / 1000.0, "span_ms": (j["endTime"] - j["startTime"]) / 1000.0, "top": self_us.most_common(TOP)}


def one(d, md):
    lib = G.load(d)
    tv, tb = G.best(lib["times"].get("v2", [])), G.best(lib["times"].get("bun", []))
    if not tv: print("== %s: no v2 time (%s)" % (lib["name"], lib["fail"])); return
    it = collections.Counter(); cat = collections.Counter(); tot = 0
    for th, n, s in lib["v2"]:
        if th != "main": continue
        tot += n; lab, c = item(s, lib); it[lab] += n; cat[G.classify(s, G.v2_rule, lib)] += n
    if not tot: print("== %s: no samples" % lib["name"]); return
    ms = lambda n: n / tot * tv
    print("== %s   v2 %.0f ms   bun %s ms   v2/bun %s" % (lib["name"], tv, "%.0f" % tb if tb else "-", "%.2f" % (tv / tb) if tb else "-"))
    print("  v2 hot items (self, %d samples):" % tot)
    for lab, n in it.most_common(TOP): print("    %5.1f%%  %6.0f ms  %s" % (100.0 * n / tot, ms(n), lab[:150]))
    print("  v2 categories: " + ", ".join("%s %.0f" % (G.TITLE[k], ms(n)) for k, n in cat.most_common()))
    fx, _ = fixed(lib)
    print("  v2 fixed: " + ", ".join("%s %.1f ms" % (k, ms(n)) for k, n in fx.most_common()))
    b = bunprof(d)
    if b:
        print("  bun profile: %.0f ms sampled (span %.0f ms):" % (b["tot_ms"], b["span_ms"]))
        for k, us in b["top"]: print("    %5.1f%%  %6.0f ms  %s" % (100.0 * us / 1000 / b["tot_ms"] if b["tot_ms"] else 0, us / 1000.0, k[:150]))


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; md = "--md" in sys.argv
    d, libs = a[0], a[1:]
    if os.path.exists(d + "/startup"): print("startup (one-line program, us):\n" + open(d + "/startup").read())
    for x in libs or sorted(os.listdir(d)):
        if os.path.isdir(os.path.join(d, x)): one(os.path.join(d, x), md)


main()
