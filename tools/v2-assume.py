#!/usr/bin/env python3
"""v2-assume.py — the assumption table of TSN_V2_OPT=assume (src/assume.rs) from a count build's dump.

  v2-assume.py table <dump> <nm> > table      one line per point the run saw exactly one kind of value at: <key>\\t<desc>
  v2-assume.py stats <dump> [<nm>]            how many points / executions were monomorphic, by kind (for the report)

Dump lines (rt/tsn2_assume.h): P <key> <n> <k0..k7> <hc:n ...> <hmore> <code:n ...> <cmore>; H <hc> <kind> <cap> <nkeys> <oflags> <attr:hexkey;...>
k: undefined null boolean string int32 double bigint other. desc: p<tf> | i | f<declid> | h<id>;<cap>;<kind>;<nkeys>;<attr>:<hexkey>;...
"""
import sys

P_NUM, P_BOOL, P_STR, P_UNDEF, P_NULL, P_BIG = 1, 2, 4, 8, 16, 32
K_FUNC = 1


def merge(pts):
    """the entries of one key (a point copied by inlining or a fast loop copy has one entry per copy)"""
    by = {}
    for p in pts:
        q = by.get(p["key"])
        if not q:
            by[p["key"]] = dict(p, hc=list(p["hc"]), code=list(p["code"]), k=list(p["k"]))
            continue
        q["n"] += p["n"]
        q["k"] = [a + b for a, b in zip(q["k"], p["k"])]
        for lst, more, src in (("hc", "hmore", p["hc"]), ("code", "cmore", p["code"])):
            d = dict(q[lst])
            for a, c in src:
                d[a] = d.get(a, 0) + c
            q[lst] = sorted(d.items(), key=lambda x: -x[1])
        q["hmore"] += p["hmore"]
        q["cmore"] += p["cmore"]
    return list(by.values())


def read(dump):
    pts, hcs = [], {}
    for l in open(dump, errors="replace"):
        f = l.rstrip("\n").split("\t")
        if f[0] == "P" and len(f) >= 8:
            k = [int(x) for x in f[3].split()]
            hc = [(a, int(b)) for a, b in (x.split(":") for x in f[4].split())] if f[4] else []
            code = [(a, int(b)) for a, b in (x.split(":") for x in f[6].split())] if f[6] else []
            pts.append(dict(key=f[1], n=int(f[2]), k=k, hc=hc, hmore=int(f[5]), code=code, cmore=int(f[7])))
        elif f[0] == "H" and len(f) >= 7:
            hcs[f[1]] = dict(kind=int(f[2]), cap=int(f[3]), nkeys=int(f[4]), oflags=int(f[5]), keys=f[6])
    return merge(pts), hcs


def syms(nm):
    s = {}
    if not nm:
        return s
    for l in open(nm):
        f = l.split()
        if len(f) == 3 and f[2].startswith("e_") and len(f[2]) == 18:
            s[int(f[0], 16)] = f[2][2:]
    return s


def decide(p, hcs, sy, ids):
    """(category, desc) of a point; desc None: no assumption"""
    n, k = p["n"], p["k"]
    nobj = sum(c for _, c in p["hc"]) + p["hmore"]
    if nobj == n and n:
        kinds = {hcs.get(h, {}).get("kind") for h, _ in p["hc"]}
        if p["hmore"] == 0 and kinds == {K_FUNC} and p["cmore"] == 0 and len(p["code"]) == 1:
            d = sy.get(int(p["code"][0][0], 16))
            if d:
                return "fn", "f" + d
        if p["hmore"] == 0 and len(p["hc"]) == 1:
            h = p["hc"][0][0]
            x = hcs.get(h)
            if x:
                if h not in ids:
                    ids[h] = len(ids)
                return "hc", "h%d;%d;%d;%d;%s" % (ids[h], x["cap"], x["kind"], x["nkeys"], x["keys"])
        return "poly-obj", None
    if nobj == 0 and n:
        if k[4] == n:
            return "int", "i"
        if k[4] + k[5] == n:
            return "num", "p%d" % P_NUM
        for i, b in ((3, P_STR), (2, P_BOOL), (0, P_UNDEF), (1, P_NULL), (6, P_BIG)):
            if k[i] == n:
                return "prim", "p%d" % b
        return "poly-prim", None
    return "mixed", None


def init_census(files):
    """the module-init census (TSN_V2_ACC_INIT): per library, of the receivers of the accesses and of the callees of the calls the
    access census saw, how many were objects alive when the libraries' inits had run (phase 1 boundary), and of those how many
    were still as they were then: at the access (clean) and until the end of the run (exit; an object beyond the 4 a site
    records counts as changed)"""
    print("%-14s %7s %5s | %12s %6s %6s %6s %6s | %11s %6s %6s %6s %6s | %s" % ("lib", "objects", "chg", "receivers", "init%", "clean%", "exit%", "hot-ex", "callees", "init%", "clean%", "exit%", "hot-ex", "impure calls: kind phase0/phase1 @first (libs' init / entry module)"))
    for fn in files:
        name = fn.rsplit("/", 1)[-1].rsplit(".", 1)[0]
        rows, objs, chg, ev = [], 0, 0, []
        for l in open(fn, errors="replace"):
            f = l.rstrip("\n").split("\t")
            if f[0] == "#ain":
                w = f[1].split(); objs, chg = int(w[1]), int(w[3])
            elif f[0] == "#ainev":
                def where(x):
                    if x == "-": return ""
                    fr = [y.strip() for y in x.split("|") if y.strip()]
                    return " @" + (fr[0].split("/")[-1] if fr else x)[:50]
                ev.append("%s %s/%s%s%s" % (f[1], f[2], f[3], where(f[5]) if f[2] != "0" else "", where(f[6]) if f[3] != "0" else ""))
            elif not f[0].startswith("#") and len(f) > 7:
                ar = next((x for x in f if x.startswith("AR ")), None)
                ac = next((x for x in f if x.startswith("AC ")), None)
                if not ar:
                    continue
                n = int(f[6])
                codes = sum(int(x.split(":")[1]) for x in f[9].split()) + int(f[10]) if f[9] else int(f[10])
                recv = 0 if f[3] in ("fncall", "new", "callf", "calldf") else (n if any(c.split("=")[0].split(".")[1] != "0" or True for c in f[7].split()) else 0)
                # (hit-only sites, proven accesses with no receiver look: their receivers are not seen)
                if f[3] in ("cell", "modvar", "modset", "lit", "rel", "native", "rt"):
                    recv = 0
                rows.append((recv, [int(x) for x in ar.split()[1:]], codes, [int(x) for x in ac.split()[1:]], n))
        def part(get_tot, get_a):
            tot = sum(get_tot(r) for r in rows) or 1
            ai = sum(get_a(r)[0] for r in rows); cl = sum(get_a(r)[1] for r in rows); ex = sum(get_a(r)[2] for r in rows)
            hot = sorted(rows, key=lambda r: -get_tot(r))[:max(1, len(rows) // 20)]
            ht = sum(get_tot(r) for r in hot) or 1
            return "%12d %5.1f%% %5.1f%% %5.1f%% %5.1f%%" % (tot, 100.0 * ai / tot, 100.0 * cl / tot, 100.0 * ex / tot, 100.0 * sum(get_a(r)[2] for r in hot) / ht)
        print("%-14s %7d %5d | %s | %s | %s" % (name, objs, chg, part(lambda r: r[0], lambda r: r[1]), part(lambda r: r[2], lambda r: r[3])[1:], "; ".join(ev)))


CALLS = ("fncall", "callp", "call", "calld", "callf", "calldf", "new", "elemcall")


def init_calls(files):
    """the calls of the census: executed calls, the share master makes direct already (CallDirect / method check + direct call:
    no callee look), the indirect ones whose callee was an init object unchanged until the end (what a snapshot of the inits
    would make direct), by the kind of call"""
    print("%-14s %12s %7s %8s %8s | indirect & init-unchanged by call kind (share of all calls)" % ("lib", "calls", "direct%", "indir%", "snap%"))
    for fn in files:
        name = fn.rsplit("/", 1)[-1].rsplit(".", 1)[0]
        tot = dire = ind = snap = 0
        by = {}
        for l in open(fn, errors="replace"):
            f = l.rstrip("\n").split("\t")
            if f[0].startswith("#") or len(f) < 11 or f[3] not in CALLS:
                continue
            ac = next((x for x in f if x.startswith("AC ")), None)
            n = int(f[6])
            codes = sum(int(x.split(":")[1]) for x in f[9].split()) + int(f[10]) if f[9] else int(f[10])
            tot += n
            if codes == 0:
                dire += n
                continue
            ind += codes
            ex = int(ac.split()[3]) if ac else 0
            snap += ex
            by[f[3]] = by.get(f[3], 0) + ex
        t = tot or 1
        print("%-14s %12d %6.1f%% %7.1f%% %7.1f%% | %s" % (name, tot, 100.0 * dire / t, 100.0 * ind / t, 100.0 * snap / t, " ".join("%s %.1f%%" % (k, 100.0 * v / t) for k, v in sorted(by.items(), key=lambda x: -x[1]) if v)))


def counts(d, vs):
    """per library: master's guards by class (base build, TSN_V2_GUARD_COUNT) against a variant's guards + assumption checks
    (by kind and by place) and its compiled-in exits (static checks)"""
    import glob, os
    def rd(fn):
        r = {}
        try:
            for l in open(fn):
                f = l.split()
                r[f[0]] = [int(x) for x in f[1:]]
        except Exception:
            pass
        return r
    G = ("prop", "call", "num", "elem")
    M = lambda x: "%7.1fM" % (x / 1e6)
    for v in vs:
        print("== %s: guards prop/call/num/elem (M executions); checks total = by kind prim/int/fn/hc = by place entry/loop/other; exits compiled in (kind prim/int/fn/hc)" % v)
        print("%-12s | %8s %8s %8s %8s %8s | %8s %8s %8s %8s %8s | %8s %8s | %7s %6s | %s" % ("lib", *("b." + g for g in G), "b.all", *(v + "." + g for g in G), v + ".all", "checks", "g+chk", "ratio", "exits", "kinds / places of checks"))
        for fb in sorted(glob.glob(d + "/*.base.chk")):
            lib = os.path.basename(fb)[:-len(".base.chk")]
            b, a = rd(fb), rd("%s/%s.%s.chk" % (d, lib, v))
            if "guards" not in b or "guards" not in a:
                continue
            bg, ag, c = b["guards"], a["guards"], a.get("checks", [0] * 13)
            k = [sum(c[1 + 3 * i: 4 + 3 * i]) for i in range(4)]
            pl = [sum(c[1 + 3 * i + j] for i in range(4)) for j in range(3)]
            ex = [0, 0, 0, 0]
            try:
                for l in open("%s/%s.%s.exits" % (d, lib, v)):
                    n, m = l.split(); ex[int(m.split(":")[1])] += int(n)
            except Exception:
                pass
            tot = sum(ag) + c[0]
            print("%-12s | %s %s | %s %s | %s %s | %7.2f %6d | kind %s | place %s | exits %s" % (lib, " ".join(M(x) for x in bg), M(sum(bg)), " ".join(M(x) for x in ag), M(sum(ag)), M(c[0]), M(tot), tot / max(1, sum(bg)), sum(ex),
                  "/".join("%.0f%%" % (100.0 * x / max(1, c[0])) for x in k), "/".join("%.0f%%" % (100.0 * x / max(1, c[0])) for x in pl), "/".join(map(str, ex))))


def resid(files):
    """the accesses still tested in a census build (TSN_V2_ACC_COUNT=1; answer not 'static'), by why: the receivers the site saw
    (one hidden class: where the key was — own / prototype / other; 2-4 classes; more; no object), by executions"""
    import gzip
    W = ["own", "ovf", "proto", "getter", "absent", "prim", "len", "add", "index", "ta", "stridx", "odd"]
    cols = ["mono-own", "mono-proto", "mono-other", "poly2-4", "mega", "no-obj"]
    print("%-14s %10s %10s | %s" % ("lib", "all", "tested", " ".join("%10s" % c for c in cols)))
    for fn in files:
        name = fn.rsplit("/", 1)[-1].split(".")[0]
        op = gzip.open if fn.endswith(".gz") else open
        tot = tst = 0
        by = dict.fromkeys(cols, 0)
        for l in op(fn, "rt", errors="replace"):
            f = l.rstrip("\n").split("\t")
            if f[0].startswith("#") or len(f) < 15 or not f[6].isdigit():
                continue
            n = int(f[6]); tot += n
            g = {}
            for x in f[7].split():
                wc, c = x.split("="); w, a = wc.split(".")
                if a != "0":
                    g[int(w)] = g.get(int(w), 0) + int(c)
            t = sum(g.values())
            if not t:
                continue
            tst += t
            hs = [h for h in f[13].split(", ") if h]
            more = int(f[14] or 0)
            if not hs:
                by["no-obj"] += t
            elif more or len(hs) > 4:
                by["mega"] += t
            elif len(hs) > 1:
                by["poly2-4"] += t
            else:
                ww = max(g, key=g.get)
                by["mono-own" if W[ww] in ("own", "ovf", "len") else "mono-proto" if W[ww] == "proto" else "mono-other"] += t
        print("%-14s %9.1fM %9.1fM | %s" % (name, tot / 1e6, tst / 1e6, " ".join("%9.1f%%" % (100.0 * by[c] / max(1, tst)) for c in cols)))


def main():
    cmd = sys.argv[1]
    if cmd == "resid":
        return resid(sys.argv[2:])
    if cmd == "counts":
        return counts(sys.argv[2], sys.argv[3:] or ["A"])
    if cmd == "init":
        return init_census(sys.argv[2:])
    if cmd == "init-calls":
        return init_calls(sys.argv[2:])
    pts, hcs = read(sys.argv[2])
    sy = syms(sys.argv[3] if len(sys.argv) > 3 else None)
    ids = {}
    if cmd == "table":
        for p in pts:
            c, d = decide(p, hcs, sy, ids)
            if d:
                print("%s\t%s" % (p["key"], d))
    elif cmd == "stats":
        agg = {}
        tot_n = sum(p["n"] for p in pts)
        for p in pts:
            c, d = decide(p, hcs, sy, ids)
            if p["key"].endswith("m"):
                c = "method-" + c
            a = agg.setdefault(c, [0, 0])
            a[0] += 1
            a[1] += p["n"]
        print("points %d, executions %d" % (len(pts), tot_n))
        for c, (np, ne) in sorted(agg.items(), key=lambda x: -x[1][1]):
            print("%-18s %7d points %14d executions %5.1f%%" % (c, np, ne, 100.0 * ne / max(tot_n, 1)))


if __name__ == "__main__":
    main()
