#!/usr/bin/env python3
"""v2-acc.py — read an access census (rt/tsn2_acccnt.h).
  v2-acc.py table <dump> [top]          per kind of access: how often, what answered, the estimated cost; then the top sites
  v2-acc.py ceil <dump> <nm output> <kinds>   the file for TSN_V2_ACC_CEIL (src/acccount.rs); kinds: letters of
        f own fields, p #private, l length, u methods written in JS, n built-in methods"""
import collections, re, sys
W = ["own", "ovf", "proto", "getter", "absent", "prim", "len", "add", "index", "ta", "stridx", "odd"]
C = ["static", "guard", "site", "site2", "prog", "none"]
# what one access of this kind costs, in ns (estimates; the table is for ranking only)
COST = {"static": 0.3, "guard": 0.8, "site": 1.2, "site2": 3, "prog": 6, "none": 25}
EXTRA = {"getter": 8, "add": 4, "odd": 20, "ovf": 1}
GROUP = {"get": "field read", "set": "field write", "deffield": "field define", "privadd": "#private define", "privget": "#private read", "privset": "#private write",
         "call": "method call", "calld": "method call (guessed)", "loadm": "method call", "callp": "method call (proven)", "elem": "o[k] read", "elemset": "o[k] write", "elemcall": "o[k]()",
         "global": "global", "modvar": "module var", "modset": "module var", "cell": "captured var", "fncall": "function call", "new": "new", "lit": "object literal", "native": "built-in (proven)",
         "rel": "in / instanceof", "rt": "super / #x in", "callf": "-", "calldf": "-", "strmaybe": "method call (string-tested)"}


class S: pass


def load(p):
    r, ev = [], {}
    for l in open(p, errors="replace"):
        t = l.rstrip("\n").split("\t")
        if t[0] == "#": ev[t[1]] = int(t[2]); continue
        if t[0].startswith("@"): continue   # origin census entries (v2-census.py)
        s = S()
        s.id, s.bi, s.j, s.op, s.key, s.where, n, c, off, code, cmore, nenv, user, hcs, hmore, eks, emore, eint = t[:18]
        s.n = int(n); s.off = int(off); s.c = {}
        for x in c.split():
            k, v = x.split("="); w, a = k.split("."); s.c[(W[int(w)], C[int(a)])] = int(v)
        s.code = [(int(x.split(":")[0], 16), int(x.split(":")[1])) for x in code.split()]
        s.cmore, s.nenv, s.user, s.hmore, s.emore, s.eint = map(int, (cmore, nenv, user, hmore, emore, eint))
        s.hcs = hcs.split(", ") if hcs else []; s.eks = eks
        s.cost = sum(v * (COST[a] + EXTRA.get(w, 0) if a != "static" else 0.3) for (w, a), v in s.c.items()) + s.eint * 20
        r.append(s)
    return r, ev


def group(s):
    g = GROUP.get(s.op, s.op)
    if s.op in ("call", "loadm") and s.code and not s.user: g = "built-in method"
    if s.key == "length" and s.op == "get": g = "length"
    if s.op in ("elem", "elemset"): g += " (name)" if s.eks else " (index)"
    return g


def rows(sites):
    t = collections.defaultdict(lambda: [0, 0.0, collections.Counter(), 0])
    for s in sites:
        g = group(s)
        if g == "-": continue
        e = t[g]; e[0] += s.n; e[1] += s.cost
        for (w, a), v in s.c.items(): e[2][a if a in ("static", "guard") else ("site" if a in ("site", "site2") else a)] += v; e[2]["w:" + w] += v
        if len(s.hcs) + (s.hmore > 0) <= 1: e[3] += s.n
    return t


def fmt(n): return "%.1fM" % (n / 1e6) if n >= 1e6 else "%.0fk" % (n / 1e3) if n >= 1e3 else str(n)


def table(p, top):
    sites, ev = load(p)
    t = rows(sites)
    print("%-24s %8s %8s | %7s %7s %7s %7s %7s | %6s | where" % ("access", "times", "est ms", "static", "guard", "site", "prog", "none", "mono%"))
    for g, e in sorted(t.items(), key=lambda x: -x[1][1]):
        wh = " ".join("%s %.0f%%" % (k[2:], 100.0 * v / e[0]) for k, v in e[2].most_common() if k.startswith("w:") and v * 50 > e[0])
        print("%-24s %8s %8.1f | %s | %5.0f%% | %s" % (g, fmt(e[0]), e[1] / 1e6, " ".join("%7s" % (fmt(e[2][a]) if e[2][a] else "-") for a in ("static", "guard", "site", "prog", "none")), 100.0 * e[3] / e[0], wh))
    print("runtime: " + " ".join("%s=%s" % (k, fmt(v)) for k, v in ev.items() if v))
    for s in sorted(sites, key=lambda s: -s.cost)[:top]:
        print("%7.1f ms %8s %-8s %-18s %-44s %s | %s%s%s" % (s.cost / 1e6, fmt(s.n), s.op, s.key[:18], s.where[-44:], " ".join("%s/%s %s" % (w, a, fmt(v)) for (w, a), v in sorted(s.c.items(), key=lambda x: -x[1])[:4]),
              ", ".join(s.hcs[:3])[:110], " fns %d" % (len(s.code) + (s.cmore > 0)) if s.code else "", (" keys " + s.eks[:60]) if s.eks else ""))


def ceil(p, nmf, kinds):
    sites, _ = load(p)
    nm = collections.defaultdict(list)
    for l in open(nmf):
        t = l.split()
        if len(t) == 3:
            if t[1] in "tT": nm[int(t[0], 16)].append(t[2])
    for s in sites:
        at = "%s %s %s" % (s.id, s.bi, s.j)
        only = {w for (w, a) in s.c}
        fn = None
        if len(s.code) == 1 and not s.cmore and not s.nenv and s.code[0][0]:
            x = [y for y in nm.get(s.code[0][0], []) if "." not in y and re.match(r"(e_|tsn2_|__tsn2)", y)]
            if x: fn = x[0]
        if s.op in ("privget", "privset"):
            if "p" in kinds and s.off: print(at, "slot", s.off)
        elif s.op in ("get", "set") and s.off and "f" in kinds: print(at, "slot", s.off)
        elif s.op == "get" and s.key == "length" and only == {"len"} and "l" in kinds and len(s.hcs) == 1 and not s.hmore:
            if s.hcs[0].split("*", 1)[1] == "string": print(at, "strlen")
            elif all("*arr" in h for h in s.hcs): print(at, "arrlen")
        elif s.op in ("call", "calld", "loadm", "callf", "calldf", "get") and fn and not fn.startswith("tsn2_math"):
            if ("u" if fn.startswith("e_") else "n") not in kinds: continue
            if s.op == "get":
                if only == {"proto"}: print(at, "env")
            elif s.op == "loadm": print(at, "none")
            else: print(at, "code", fn)


if __name__ == "__main__":
    if sys.argv[1] == "table": table(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 25)
    else: ceil(sys.argv[2], sys.argv[3], sys.argv[4])
