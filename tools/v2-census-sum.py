#!/usr/bin/env python3
"""v2-census-sum.py — table B of docs/REPORT-v2census.md from the per-library JSON of tools/v2-census.py.
  v2-census-sum.py <json>... [--fix fixes.json]
fixes.json: {"<lib>": {"<file>:<line>:<key>": {"cat": "a", "why": "..."}}} — rows whose static side the tools could not read
(a callback whose positions are missing, ...), classified by hand in the report.
Prints per library and in total: "none" ms by category a / b1 / b2 / c / d / e / f / g, plus "4c would also cover" (b rows that
4a takes first are counted in a; this column counts every row whose receiver is an interface with >= 95 % of its objects from
literals whose contextual type is that interface).
"""
import collections, json, sys

CATS = [("a", "4a: callback of a built-in higher-order method, one origin / one shape"),
        ("b1", "4c: interface, >=95% literals of that type; >=2 uses or passed on"),
        ("b2", "4c: interface, >=95% literals of that type; 1 use"),
        ("c", "polymorphic key on one interface (>4 shapes)"),
        ("d", "dictionary (index signature)"),
        ("e", "any / JSON data"),
        ("f1", "other: class-typed receiver not reached as `this` (§11 step 1 with parameter contracts)"),
        ("f2", "other: array / built-in / primitive receiver (§11 step 3: built-in kinds)"),
        ("f3", "other: union / intersection / generic of interfaces (not a single family)"),
        ("f4", "other: interface / object type, objects not >=95% from literals of that type"),
        ("f5", "other: not resolved (the profile's site has no census site or no static answer)"),
        ("f6", "other (rest)"),
        ("g", "key copying (Object.assign / spread / literal with computed keys: table C)")]


HCB = collections.Counter()


def fsub(why):
    if why.startswith("not joined"): return "f5"
    if why.startswith(("class", "this:")): return "f1"
    if why.startswith(("array/builtin", "primitive", "function")): return "f2"
    if why.startswith(("union", "intersection", "type parameter")): return "f3"
    if why.startswith(("interface", "inline object")): return "f4"
    return "f6"


def main():
    a = sys.argv[1:]
    fixes = json.load(open(a[a.index("--fix") + 1])) if "--fix" in a else {}
    files = [x for i, x in enumerate(a) if not x.startswith("--") and (i == 0 or a[i - 1] != "--fix")]
    tot = collections.Counter(); tnone = 0; also4c = 0; fwhy = collections.Counter()
    print("| library | none ms | " + " | ".join(c for c, _ in CATS) + " | 4c also |")
    print("|---|---|" + "---|" * len(CATS) + "---|")
    for f in files:
        d = json.load(open(f)); lib = d["lib"]; fx = fixes.get(lib, {})
        c = collections.Counter(); al = 0
        for r in d["rows"]:
            k = "%s:%d:%s" % (r["file"].split("/")[-1], r["line"], r["key"])
            cat = fx.get(k, {}).get("cat", r["cat"])
            if cat == "f": cat = fsub(fx.get(k, {}).get("why") or r["why"])
            c[cat] += r["ms"]
            if r["n"] and cat != "g": HCB["1" if r["nhc"] == 1 else "2-4" if r["nhc"] <= 4 else ">4"] += r["ms"]
            if cat.startswith("f"): fwhy[(fx.get(k, {}).get("why") or r["why"]).split(";")[0]] += r["ms"]
            ctx = sum(n for o, n in r["orgs"] if o.startswith("literal, context = receiver")); allo = sum(n for _, n in r["orgs"])
            tk = (r["static"].get("type") or {}).get("kind", "")
            if cat in ("b1", "b2") or (tk.startswith(("interface", "inline object")) and allo and ctx / allo >= 0.95): al += r["ms"]
        tot.update(c); tnone += d["none"]; also4c += al
        print("| %s | %.0f | " % (lib, d["none"]) + " | ".join("%.0f" % c[k] for k, _ in CATS) + " | %.0f |" % al)
    print("| **all** | **%.0f** | " % tnone + " | ".join("**%.0f (%.0f%%)**" % (tot[k], 100.0 * tot[k] / tnone) for k, _ in CATS) + " | **%.0f (%.0f%%)** |" % (also4c, 100.0 * also4c / tnone))
    print("\nhidden classes per site (ms-weighted, rows with census data, all libraries): " + "; ".join("%s %.0f ms" % (k, v) for k, v in sorted(HCB.items())))
    print("\ntable C (key copying, rows of category g, all libraries):\n")
    print("| lib | ms | TS file:line | helper | operation | target: shapes (origins) | source: shapes (origins) |")
    print("|---|---|---|---|---|---|---|")
    for f in files:
        d = json.load(open(f))
        for r in d["rows"]:
            if r["cat"] != "g" or r["ms"] < 3: continue
            cs = r.get("copies") or []
            desc = lambda op: "; ".join("%d (%s)" % (len(c["hcs"]) + (1 if c["hmore"] else 0), ", ".join("%s %d" % (o, n) for o, n in c["orgs"][:2])) for c in cs if c["op"] == op) or "-"
            what = ",".join(sorted(set(c["what"] for c in cs))) or r["key"] or "literal"
            print("| %s | %.1f | %s:%d | %s | %s | %s | %s |" % (d["lib"], r["ms"], r["file"].split("/")[-1], r["line"], r["helper"], what, desc("copy-tgt"), desc("copy-src")))
    print()
    for k, t in CATS: print("* %s — %s" % (k, t))
    print("\n\"other\" (f) by reason (static type kind of the receiver):")
    agg = collections.Counter()
    for w, ms in fwhy.items(): agg[w] += ms
    for w, ms in agg.most_common(14): print("  %7.0f ms  %s" % (ms, w))


if __name__ == "__main__":
    main()
