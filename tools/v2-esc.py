#!/usr/bin/env python3
"""v2-esc.py — summary of the escape census (tools/v2-esc.sh; rt/tsn2_esc.h; docs/REPORT-v2stack.md).

  v2-esc.py <dir> [top]      <dir> holds <lib>.sr.esc (as built) and <lib>.nosr.esc (TSN_V2_OPT=-sr)

"local" = allocated and never escaped the generated frame that made it. Of the local ones: "unk" were passed to a call whose target
is not known statically (or as its receiver), "rt" to the C runtime only (a hand annotation would keep them), "stl" were stored
into another block of a live frame (fine for a fixed nest; in a loop a growing container is not stackable), "gen" were made in a
generator / async body (frame on the heap: not in step 1), "top" in a module's top-level code (that frame lives as long as the
program: only loop-slot reuse makes these stackable). "sr" = scalar replacement removed them already (nosr - sr, by place)."""
import glob, os, sys
from collections import defaultdict

GROUP = {"lit": "literal", "inst": "class inst", "fn": "closure", "cell": "closure", "arr": "array", "vals": "elem/ovf blk",
         "iter": "iter/temp", "plainrt": "iter/temp", "raw": "iter/temp", "str": "string", "str1": "string", "strslice": "string",
         "strrope": "string", "other": "other"}
GORDER = ["literal", "class inst", "closure", "array", "elem/ovf blk", "iter/temp", "string", "other"]
R = ["ret", "store", "global", "throw", "late"]


def load(p):
    rows = []
    if not os.path.exists(p):
        return None
    for l in open(p):
        if l.startswith("#"):
            hd = l[1:].rstrip("\n").split("\t"); continue
        w = l.rstrip("\n").split("\t")
        if len(w) < len(hd): continue
        d = dict(zip(hd, w))
        for k in hd[5:]: d[k] = int(d[k])
        rows.append(d)
    return rows


def acc(rows):
    """per group: n, b, local n/b, unk, rt, stl, gen, top, escape reasons (bytes)"""
    t = defaultdict(lambda: defaultdict(int))
    for d in rows:
        if d["op"] == "startup": continue
        g = GROUP.get(d["cat"], "other")
        en = sum(d["n_" + r] for r in R); eb = sum(d["b_" + r] for r in R)
        ln, lb = d["n"] - en, d["bytes"] - eb
        for key in (g, "ALL"):
            x = t[key]
            x["n"] += d["n"]; x["b"] += d["bytes"]; x["ln"] += ln; x["lb"] += lb
            x["un"] += d["n_unk"]; x["ub"] += d["b_unk"]; x["rn"] += d["n_rt"]; x["rb"] += d["b_rt"]; x["sn"] += d["n_stl"]; x["sb"] += d["b_stl"]
            for r in R: x["e_" + r] += d["b_" + r]; x["en_" + r] += d["n_" + r]
            if int(d["flags"]) & 1: x["gn"] += ln; x["gb"] += lb
            elif d["bytes"] <= 256 * d["n"]:
                # (stack-eligible: §12.1 — local, not in a generator / async body, at most 256 bytes; "ok": and never given to an unknown call)
                x["eb"] += lb; x["en"] += ln
                x["okb"] += max(0, lb - d["b_unk"]); x["okn"] += max(0, ln - d["n_unk"])
            if "<module_init>" in d["where"] or ":<main>" in d["where"]: x["tn"] += ln; x["tb"] += lb
    return t


def pct(a, b): return "%5.1f" % (100.0 * a / b) if b else "    -"


def mb(b): return "%8.1f" % (b / 1048576.0)


def table(name, t, sr=None):
    print("== %s" % name)
    print("%-13s %9s %9s | %6s %6s | %6s %6s %6s %6s %6s | %6s %6s %6s %6s | %6s" %
          ("category", "allocs(k)", "MB", "loc%n", "loc%b", "unk%b", "rt%b", "stl%b", "gen%b", "top%b", "ret%b", "store%b", "glob%b", "late%b", "sr%b") + "  | elig%n elig%b  ok%n   ok%b")
    for g in GORDER + ["ALL"]:
        x = t.get(g)
        if not x or not x["n"]: continue
        s = sr.get(g, {}) if sr else {}
        print("%-13s %9.1f %9s | %6s %6s | %6s %6s %6s %6s %6s | %6s %6s %6s %6s | %6s" % (
            g, x["n"] / 1000.0, mb(x["b"]).strip(), pct(x["ln"], x["n"]), pct(x["lb"], x["b"]),
            pct(x["ub"], x["b"]), pct(x["rb"], x["b"]), pct(x["sb"], x["b"]), pct(x["gb"], x["b"]), pct(x["tb"], x["b"]),
            pct(x["e_ret"], x["b"]), pct(x["e_store"], x["b"]), pct(x["e_global"], x["b"]), pct(x["e_late"] + x["e_throw"], x["b"]),
            pct(s.get("b", 0) - x["b"], s.get("b", 0)) if s else "    -") + "  | %6s %6s %6s %6s" % (pct(x["en"], x["n"]), pct(x["eb"], x["b"]), pct(x["okn"], x["n"]), pct(x["okb"], x["b"])))


def top(rows, k):
    by = defaultdict(lambda: [0, 0, 0, 0, 0, set()])
    for d in rows:
        if d["op"] == "startup": continue
        en = sum(d["n_" + r] for r in R); eb = sum(d["b_" + r] for r in R)
        x = by[d["where"]]
        x[0] += d["n"]; x[1] += d["bytes"]; x[2] += d["n"] - en; x[3] += d["bytes"] - eb; x[4] += d["b_unk"]; x[5].add(d["cat"] + ("(gen)" if int(d["flags"]) & 1 else ""))
    tot = sum(x[1] for x in by.values()) or 1
    print("  top %d places by local bytes (place  cats  allocs  MB  local%%b  of-all%%  unk%%b)" % k)
    for w, x in sorted(by.items(), key=lambda kv: -kv[1][3])[:k]:
        print("   %-60s %-16s %9d %7.1f %6s %6s %6s" % (w[:60], ",".join(sorted(x[5]))[:16], x[0], x[1] / 1048576.0, pct(x[3], x[1]), pct(x[3], tot), pct(x[4], x[1])))


def sgroup(op):
    """who made a string (the instruction's label, src/esccount.rs)"""
    o = op.split(":", 1)[-1].lower() if ":" in op else op
    if op == "add": return "concatenation: binary + / +="
    if op == "cat": return "concatenation: template literal / a+b+c chain"
    if op == "tostr": return "ToString (template parts, String(x))"
    if o in ("slice", "substring", "substr", "slice1", "substring1"): return "substring / slice"
    if o in ("charat", "at"): return "charAt / at"
    if op in ("GetElemV", "ArrGet", "ArrGetV", "GetElem"): return "o[k] (s[i], or a number key made a string)"
    if o in ("tolowercase", "touppercase", "tolocalelowercase", "tolocaleuppercase"): return "toLowerCase / toUpperCase"
    if o in ("trim", "trimstart", "trimend", "strp_trim", "padstart", "padend", "repeat"): return "trim / pad / repeat"
    if o in ("split", "join"): return "split / join"
    if o in ("replace", "replaceall"): return "replace"
    if o in ("tostring", "tofixed", "toprecision") or op.startswith("rt:tsn2_numstr"): return "number → string (toString, toFixed)"
    if o in ("fromcharcode", "fromcodepoint"): return "String.fromCharCode"
    if op.startswith("rt:tsn2_iter") or op == "rt:tsn2_iter_step": return "iteration (for-of over a string, ...)"
    if o in ("exec", "match", "matchall", "test"): return "RegExp results"
    if o in ("stringify", "parse"): return "JSON"
    return "other: " + op


def strings(d, libs):
    """local strings by producer and kind, all libraries"""
    t = defaultdict(lambda: [0, 0, 0, 0, 0]); ops = defaultdict(lambda: [0, 0])
    for lib in libs:
        for r in load("%s/%s.sr.esc" % (d, lib)) or []:
            if not r["cat"].startswith("str") or r["op"] == "startup": continue
            en = sum(r["n_" + x] for x in R); eb = sum(r["b_" + x] for x in R)
            g = sgroup(r["op"]); k = {"str": 0, "str1": 1, "strslice": 2, "strrope": 3}[r["cat"]]
            x = t[g]; x[0] += r["n"]; x[1] += r["n"] - en; x[2] += r["bytes"] - eb; x[3] |= 1 << k
            if k == 1: x[4] += r["n"] - en
            if g.startswith("other"): ops[r["op"]][0] += r["n"] - en; ops[r["op"]][1] += r["bytes"] - eb
    tn = sum(x[1] for x in t.values()) or 1; tb = sum(x[2] for x in t.values()) or 1
    print("\n== strings that never leave their frame, by producer (all libraries)")
    print("%-42s %11s %11s %7s %9s %7s %8s  kinds" % ("producer", "made", "local", "%local", "local MB", "%MB", "1-char%"))
    for g, x in sorted(t.items(), key=lambda kv: -kv[1][1]):
        ks = ",".join(n for i, n in enumerate(["flat", "1-char", "slice", "rope"]) if x[3] >> i & 1)
        print("%-42s %11d %11d %7s %9.1f %7s %8s  %s" % (g[:42], x[0], x[1], pct(x[1], tn), x[2] / 1048576.0, pct(x[2], tb), pct(x[4], x[1]), ks))
    print("  (the \"other\" producers, top 12 by local count)")
    for o, x in sorted(ops.items(), key=lambda kv: -kv[1][0])[:12]: print("   %-40s %11d %9.1f MB" % (o[:40], x[0], x[1] / 1048576.0))
    # by kind
    k = defaultdict(lambda: [0, 0])
    for lib in libs:
        for r in load("%s/%s.sr.esc" % (d, lib)) or []:
            if r["cat"].startswith("str") and r["op"] != "startup":
                en = sum(r["n_" + x] for x in R); k[r["cat"]][0] += r["n"] - en; k[r["cat"]][1] += r["bytes"] - sum(r["b_" + x] for x in R)
    print("  by kind: " + ", ".join("%s %d (%.1f MB)" % (n, v[0], v[1] / 1048576.0) for n, v in sorted(k.items())))


def arrays(d, libs):
    """local arrays by the literal's length and their length when the frame returned"""
    B = ["0", "1", "2", "3-4", "5-8", "9-16", "17-64", ">64"]
    t = defaultdict(lambda: [0] * 8)
    for lib in libs:
        p = "%s/%s.sr.esc" % (d, lib)
        if not os.path.exists(p): continue
        for l in open(p):
            if not l.startswith("@alen"): continue
            w = l.rstrip("\n").split("\t"); op = w[2]
            g = "literal []" if op == "arr0" else "literal [a, b, ...] (%s)" % ("1-4" if op[3:].isdigit() and int(op[3:]) <= 4 else ">4") if op.startswith("arr") and op[3:].isdigit() else "made by " + ("a call" if op.startswith("call") else op.split(":")[0])
            for i, v in enumerate(w[4:12]): t[g][i] += int(v)
    print("\n== arrays that never left their frame, by how they were made x their length when the frame returned (all libraries)")
    print("%-34s %11s " % ("made as", "arrays") + " ".join("%7s" % b for b in B) + "   (% of the row)")
    for g, x in sorted(t.items(), key=lambda kv: -sum(kv[1])):
        s = sum(x) or 1
        print("%-34s %11d " % (g[:34], sum(x)) + " ".join("%7s" % pct(v, s) for v in x))


def main():
    d = sys.argv[1]; k = int(sys.argv[2]) if len(sys.argv) > 2 else 10
    libs = sorted({os.path.basename(p).rsplit(".", 2)[0] for p in glob.glob(d + "/*.esc")})
    T = defaultdict(lambda: defaultdict(int)); TS = defaultdict(lambda: defaultdict(int)); per = []
    for lib in libs:
        sr = load("%s/%s.sr.esc" % (d, lib)); no = load("%s/%s.nosr.esc" % (d, lib))
        if sr is None: print("== %s: no dump (%s)" % (lib, open("%s/%s.rc" % (d, lib)).read().strip().replace("\n", "; ") if os.path.exists("%s/%s.rc" % (d, lib)) else "?")); continue
        a = acc(sr); b = acc(no) if no else None
        table(lib, a, b)
        top(sr, k)
        per.append((lib, a["ALL"], b["ALL"] if b else None))
        for g, x in a.items():
            for kk, v in x.items(): T[g][kk] += v
        if b:
            for g, x in b.items():
                for kk, v in x.items(): TS[g][kk] += v
    table("ALL LIBRARIES (summed)", T, TS)
    strings(d, libs)
    arrays(d, libs)
    if "fflate" in libs:
        X = defaultdict(lambda: defaultdict(int)); XS = defaultdict(lambda: defaultdict(int))
        for lib in libs:
            if lib == "fflate": continue
            sr = load("%s/%s.sr.esc" % (d, lib)); no = load("%s/%s.nosr.esc" % (d, lib))
            if not sr: continue
            for g, x in acc(sr).items():
                for kk, v in x.items(): X[g][kk] += v
            if no:
                for g, x in acc(no).items():
                    for kk, v in x.items(): XS[g][kk] += v
        table("ALL LIBRARIES but fflate (its 19 GB of large buffers dominate bytes)", X, XS)
    print("\n%-20s %10s %8s %7s %7s %7s %7s %7s %7s" % ("library", "allocs(k)", "MB", "loc%n", "loc%b", "unk%b", "sr%b", "ok%n", "ok%b"))
    for lib, a, b in per:
        print("%-20s %10.1f %8.1f %7s %7s %7s %7s %7s %7s" % (lib, a["n"] / 1000.0, a["b"] / 1048576.0, pct(a["ln"], a["n"]), pct(a["lb"], a["b"]), pct(a["ub"], a["b"]), pct(b["b"] - a["b"], b["b"]) if b else "-", pct(a["okn"], a["n"]), pct(a["okb"], a["b"])))


main()
