#!/usr/bin/env python3
"""v2-census.py — the receiver census of docs/REPORT-v2census.md: the property time REPORT-v2gap calls "none" (receiver not the
class's `this`, not an array / string element or length), split by what the receiver is.
  v2-census.py <gap dir> <census dir> <sources dir> <lib> [--top 15] [--json out.json] [--md]
    gap dir:     OUT of `KEEPC=1 tools/v2-gap.sh` (perf profile with C lines; <gap>/<lib>/v2.folded, v2.c.gz)
    census dir:  OUT of tools/v2-census.sh (<census>/<lib>.acc: access sites with receivers' hidden classes and origins)
    sources dir: the package of `bench/compare/prepare.py <dir> --groups lib --libs <lib>` (w/lib-<lib>/... : what tsc reads)
  TS=<typescript package> (tools/v2-census-ts.cjs, the static half: types, where the receiver comes from, callbacks)
Per library: the "none" property samples by (TS file, line, key) — ms; joined with the census's access sites of the same line and
key: receivers' hidden classes and origins (the place that made the object; literal / new / spread / Object.assign / JSON.parse /
runtime), and with the checker's view of the receiver; every literal origin with its contextual type. Then the categories of
table B (see classify()).
"""
import collections, gzip, importlib.util, json, os, re, subprocess, sys

H = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("gs", os.path.join(H, "v2-gap-sites.py")); GS = importlib.util.module_from_spec(spec); spec.loader.exec_module(GS)
G = GS.G
PSEUDO = {0: "runtime-made plain object", 0xFFF0: "JSON.parse", 0xFFF1: "constant literal tree (nested)", 0xFFFD: "array", 0xFFFE: "not an object",
          0xFFFC: "static object (outside the heap)", 0xFFFB: "(origin table overflow)"}


def pt_loc(pt, k):
    """location k of a position table: (url or None for the function's own, line, col) — rt/tsn2_srcpos.h tsn2_pt_entry"""
    p = 0; nurl, p = pt.uv(p); urls = []
    for _ in range(nurl): e = pt.d.index(b"\0", p); urls.append(pt.d[p:e].decode("utf-8", "replace")); p = e + 1
    line = 0; url = None; col = 0
    for i in range(k + 1):
        fl, p = pt.uv(p)
        if fl & 4: _, p = pt.sv(p)
        else: p += fl >> 3
        ui = 0
        if fl & 1: ui, p = pt.uv(p)
        dl, p = pt.sv(p); line += dl
        col, p = pt.uv(p)
        url = urls[ui - 1] if ui and ui - 1 < len(urls) else None
        if fl & 2:
            n, p = pt.uv(p)
            for d in range(n):
                if d + 1 < n: p += 8
                _, p = pt.uv(p); _, p = pt.uv(p)
    return url, line, col


def rel(url):
    m = re.search(r"/w/lib-[^/]+/(.*)$", url)
    return m.group(1) if m else url


def none_sites(gapdir, fidmap):
    """("none" property samples) -> {(relfile, line, key): {"ms", "helpers": Counter, "kind": Counter}}, total ms"""
    lib = G.load(gapdir); tv = G.best(lib["times"]["v2"])
    lines, ks, pts, fnl, fsym = GS.load_c(gapdir + "/v2.c.gz")
    tot = sum(n for th, n, s in lib["v2"] if th == "main")
    ms = lambda n: tv * n / tot
    bysite = collections.Counter()
    for th, n, s in lib["v2"]:
        if th != "main" or G.classify(s, G.v2_rule, lib) != "prop": continue
        dec = None; site = None
        for fr in s:
            c, m, user = G.v2_rule(fr, lib)
            if dec is None and c and m != "T": dec = fr
            if user or re.match(r"^~?[fer]_[0-9a-f]{16}@", fr) or fr.lstrip("~").startswith("main@"):
                site = fr; break
        if dec is None:
            for fr in s:
                if re.match(r"^~?[fer]_[0-9a-f]{16}@", fr) or fr.lstrip("~").startswith("main@"): break
                dec = fr
        hf = dec.lstrip("~").split("@")[0] if dec else "?"
        # a comparator / callback called by the runtime whose own frame is missing (sibling call): say so
        via = ""
        for fr in s:
            if fr is site: break
            if re.match(r"^~?tsn2_sort_user_cmp@", fr): via = "sort comparator"
        bysite[(hf, site.lstrip("~") if site else "?", via)] += n
    out = collections.defaultdict(lambda: {"ms": 0.0, "helpers": collections.Counter(), "kind": collections.Counter(), "fn": "", "rv": collections.Counter(), "cols": collections.Counter()})
    allprop = 0.0; none = 0.0
    for (hf, site, via), n in bysite.items():
        allprop += ms(n)
        m = re.match(r"^([fer])_([0-9a-f]{16})@[^:]*:(\d+)$", site)
        rv = "?"; key = ""; url = "?"; line = 0; nm = "?"; cl = ""; col = 0
        if m:
            h = m.group(2); L = int(m.group(3)); cl = lines[L - 1].strip() if L - 1 < len(lines) else ""
            nm, url = fsym.get(h, ("?", "?"))
            pt = pts.get(h); k = None
            mm = re.search(r"TSN2_LOC\(%s, (\d+)\)" % h, " ".join(lines[L - 1:L + 1]))
            if mm: k = int(mm.group(1))
            elif pt: k = pt.at_cline(L)
            col = 0
            if pt is not None and k is not None and k < pt.nloc:
                u, line, col = pt_loc(pt, k)
                if u: url = u
                _, inner = pt.entry(k)
                if inner and inner[0]: nm = (fsym.get(inner[0]) or fidmap.get(inner[0]) or ("(inlined)", ""))[0]
            args = None
            mm = re.search(r"\b%s\(([^;]*)" % re.escape(hf), cl)
            if mm: args = [x.strip() for x in mm.group(1).split(",")[:2]]
            else:
                mm = re.search(r"\btsn2p?_[a-z_0-9]+\(([^;]*)", cl)
                if mm: args = [x.strip() for x in mm.group(1).split(",")[:1]]
            org = []
            for x in (args or []):
                if x == "o_":
                    m2 = re.search(r"TsnV o_ = (v\d+|this_)", cl); x = m2.group(1) if m2 else x
                org.append(GS.origin(x, L, lines, fnl, ks))
            rv = org[0] if org else "?"
            mk = re.search(r"\bk_([0-9a-f]{16})", cl)
            if mk: key = ks.get("ks_" + mk.group(1), "")
        kd = GS.kind(hf)
        if via: key = "(%s)" % via; rv = "param"
        elif m and not re.search(r"\b%s\(" % re.escape(hf), cl) and not re.search(r"\btsn2p_(callm|loadm|getm)", cl) and kd.startswith(("read", "method", "hidden")):
            # the helper was tail-called by a callee whose frame is gone (`x => x.k`): the callee's hottest read in the census
            mc = re.search(r"\bf_([0-9a-f]{16})\(", cl)
            cs = fidmap["_byfid"].get(fsym.get(mc.group(1), ("?",))[0], []) if mc else []   # (function ids differ between builds: by name)
            if cs:
                b = max(cs, key=lambda q: q["n"]); url, line, col, key, nm = "/w/lib-x/" + b["file"], b["line"], b["col"], b["key"], b["fn"] + " (tail-called)"; rv = "param"
            elif re.search(r"tsn2_call\(|tsn2p_callm", cl): key = "(callee of an indirect call; frame lost)"; rv = "param"
        if not GS.stepof("prop", kd, rv).startswith("none"): continue
        none += ms(n)
        e = out[(rel(url), line, key)]
        e["cols"][col] += ms(n)
        e["ms"] += ms(n); e["helpers"][hf] += ms(n); e["kind"][kd] += ms(n); e["fn"] = nm or "(module)"; e["rv"][rv] += ms(n); e.setdefault("cl", cl if m else "")
    return out, allprop, none, tv


def load_acc(path):
    sites = collections.defaultdict(list); orgs = {}; fidmap = {"_byfid": collections.defaultdict(list)}
    for l in open(path, errors="replace"):
        t = l.rstrip("\n").split("\t")
        if t[0] == "#": continue
        if t[0] == "@org":
            orgs[int(t[1], 16)] = {"op": t[2], "where": t[3], "n": int(t[4])}; continue
        if len(t) < 20: continue
        s = {"op": t[3], "key": t[4], "where": t[5], "n": int(t[6]), "hcs": [], "hmore": int(t[14]), "orgs": collections.Counter(), "omore": int(t[19])}
        for x in t[13].split(", ") if t[13] else []:
            c, h = x.split("*", 1); s["hcs"].append((int(c), h))
        for x in t[18].split() if t[18] else []:
            o, c = x.split(":"); s["orgs"][int(o, 16)] += int(c)
        w = t[5]; lib = w.startswith("lib!"); w = w[4:] if lib else w
        m = re.match(r"^(.*):(\d+):(\d+):(.*)$", w)
        if not m: continue
        s["file"] = rel(m.group(1)); s["line"] = int(m.group(2)); s["col"] = int(m.group(3)); s["fn"] = m.group(4); s["lib"] = lib
        sites[(s["file"], s["line"])].append(s)
        if not lib and t[0] not in fidmap and s["line"]: fidmap[t[0]] = (s["fn"], m.group(1))
        if s["op"] in ("get", "elem", "call", "loadm") and s["line"]: fidmap["_byfid"][s["fn"]].append(s)
    return sites, orgs, fidmap


def orgplace(o):
    w = o["where"]; lib = w.startswith("lib!"); w = w[4:] if lib else w
    m = re.match(r"^(.*):(\d+):(\d+):(.*)$", w)
    return (rel(m.group(1)), int(m.group(2)), int(m.group(3)), m.group(4), lib) if m else (w, 0, 0, "", lib)


def tsquery(srcdir, libname, acc, orgq):
    root = None
    man = json.load(open(os.path.join(srcdir, "manifest.json")))
    for w in man["workloads"]:
        if w["id"] == "lib-" + libname: root = os.path.join(srcdir, "w", w["id"]); conf = os.path.join(root, w["tsn_proj"], w["tsn_tsconfig"])
    q = {"access": [dict(a, file=os.path.join(root, a["file"])) for a in acc], "orgs": [dict(o, file=os.path.join(root, o["file"])) for o in orgq]}
    p = subprocess.run(["node", os.path.join(H, "v2-census-ts.cjs"), conf], input=json.dumps(q).encode(), stdout=subprocess.PIPE, stderr=subprocess.PIPE, cwd=os.path.dirname(conf))
    if p.returncode: sys.stderr.write(p.stderr.decode()[-2000:]); raise SystemExit("v2-census-ts failed")
    return json.loads(p.stdout)


def org_class(oid, orgs, ots, rkey):
    """the origin category of a receiver origin (item 3)"""
    if oid in PSEUDO: return PSEUDO[oid]
    if oid >= 0xF000: return "runtime-made object of kind %d" % (oid & 0xFFF)
    o = orgs.get(oid)
    if not o: return "?"
    op = o["op"]; f, line, col, fn, lib = orgplace(o)
    if lib: return "made in lib (%s)" % op
    if op == "new": return "class instance"
    if op == "spread": return "spread / rest result"
    if op == "call:assign": return "Object.assign target"
    if op == "call:parse": return "JSON.parse"
    if op == "call:create": return "Object.create"
    if op.startswith("call"): return "runtime-made (%s)" % op
    if op == "lit":
        t = ots.get(str(oid), {})
        if t.get("err"): return "literal (place not known)"
        if t.get("spread"): return "spread / rest result"
        c = t.get("ctx")
        if not c: return "literal, no contextual type"
        if rkey and (c.get("key") == rkey or rkey in c.get("bases", [])): return "literal, context = receiver's type (or a subtype)"
        if c.get("kind", "").startswith(("interface", "inline object", "union", "intersection")) or c.get("key"): return "literal, other contextual type (%s)" % c.get("kind")
        return "literal, contextual type %s" % c.get("kind")
    return op


def hcbucket(n):
    return "1" if n == 1 else "2-4" if n <= 4 else ">4"


def analyse(gap, cen, src, libname, top):
    sites, orgs, fidmap = load_acc(os.path.join(cen, libname + ".acc"))
    rows, allprop, none, tv = none_sites(os.path.join(gap, libname), fidmap)
    # join every "none" row with the census's sites on its line and key
    # --remap: rows whose access is in a callee the profile lost (called through tsn2_call by a lib higher-order function)
    for a, b in REMAP.get(libname, []):
        hit = [k for k in rows if "%s:%d:%s" % (k[0].split("/")[-1] if a.split(":")[0] else "", k[1], k[2]) == a]
        bf, bl, bk = b.split(":"); bf = next((s2[0] for s2 in sites if s2[0].endswith("/" + bf)), bf)
        for k in hit:
            e = rows.pop(k); t = rows[(bf, int(bl), bk)]
            t["ms"] += e["ms"]; t["helpers"].update(e["helpers"]); t["kind"].update(e["kind"]); t["fn"] = t["fn"] or "(callback)"; t["remapped"] = a
    keyed = []
    for (f, line, key), e in rows.items():
        col = e["cols"].most_common(1)[0][0] if e["cols"] else 0
        ops = ("get", "set", "call", "loadm", "calld", "elem", "elemset", "elemcall", "deffield", "copy-src", "copy-tgt")
        cand = [s for s in sites.get((f, line), []) if s["op"] in ops and col and s["col"] == col]
        if not cand: cand = [s for s in sites.get((f, line), []) if s["op"] in ops[:9] and (not key or s["key"] == key)]
        if not cand: cand = [s for s in sites.get((f, line), []) if s["op"] in ("get", "set", "call", "loadm", "calld", "elem", "elemset", "elemcall")]
        keyed.append(((f, line, key), e, cand))
    keyed.sort(key=lambda x: -x[1]["ms"])
    acc = []; need = set()
    for i, ((f, line, key), e, cand) in enumerate(keyed):
        best = max(cand, key=lambda s: s["n"]) if cand else None
        acc.append({"id": str(i), "line": line, "col": best["col"] if best else (e["cols"].most_common(1)[0][0] if e["cols"] else 0), "key": key or (best["key"] if best else ""), "file": f})
        for s in cand: need |= set(s["orgs"])
    # the keys of a literal without a position: the hidden class of the sites whose receivers all come from it (one class)
    okeys = {}
    for ss in sites.values():
        for x in ss:
            if len(x["hcs"]) == 1 and not x["hmore"] and len(x["orgs"]) == 1:
                o = next(iter(x["orgs"])); hm = re.match(r"^[^{!]*[{!]([^}]*)\}", x["hcs"][0][1])
                if hm: okeys.setdefault(o, [k for k in hm.group(1).split() if not k.startswith("+")])
    orgq = []
    for oid in need:
        o = orgs.get(oid)
        if not o or o["op"] not in ("lit", "new"): continue
        f, line, col, fn, lib = orgplace(o)
        if lib: continue
        orgq.append({"id": str(oid), "file": f, "line": line, "col": col, "op": o["op"], "fn": fn, "keys": okeys.get(oid, [])})
    ts = tsquery(src, libname, [a for a in acc if a["line"] and not a["file"].startswith("?")], orgq)
    out = []
    for i, ((f, line, key), e, cand) in enumerate(keyed):
        st = ts["access"].get(str(i), {"err": "no static answer"})
        rkey = (st.get("type") or {}).get("key")
        n = sum(s["n"] for s in cand)
        hcs = collections.Counter(); hmore = 0; oc = collections.Counter(); omore = 0
        for s in cand:
            for c, h in s["hcs"]: hcs[h] += c
            hmore += s["hmore"]; omore += s["omore"]
            for o, c in s["orgs"].items(): oc[o] += c
        ocls = collections.Counter()
        for o, c in oc.items(): ocls[org_class(o, orgs, ts["orgs"], rkey)] += c
        if omore: ocls["(more origins than counted)"] += omore
        nh = len(hcs) + (1 if hmore else 0)
        r = {"file": f, "line": line, "key": key, "ms": e["ms"], "helper": e["helpers"].most_common(1)[0][0], "kind": e["kind"].most_common(1)[0][0], "fn": e["fn"],
             "n": n, "nsites": len(cand), "hcs": hcs.most_common(), "hmore": hmore, "nhc": nh, "orgs": ocls.most_common(), "orgids": oc.most_common(6), "static": st, "cl": e.get("cl", "")[:300]}
        r["cat"], r["why"] = classify(r)
        if r["cat"] == "g":   # table C: the copies on this line (operands' hidden classes and origins)
            r["copies"] = [{"op": s["op"], "what": s["key"], "col": s["col"], "n": s["n"], "hcs": s["hcs"][:6], "hmore": s["hmore"],
                            "orgs": [(org_class(o, orgs, ts["orgs"], None), c) for o, c in s["orgs"].most_common(4)]}
                           for s in sites.get((f, line), []) if s["op"].startswith("copy-")]
        out.append(r)
    return out, allprop, none, tv, orgs, ts


def share(r, pred):
    tot = sum(c for _, c in r["orgs"])
    return sum(c for k, c in r["orgs"] if pred(k)) / tot if tot else 0.0


def classify(r):
    """table B: a 4a, b1/b2 4c (>=2 uses or passed on / one use), c polymorphic method key, d dictionary, e any/JSON, g key copying, f other"""
    st = r["static"]; t = (st.get("type") or {}); tk = t.get("kind", "?")
    if r["kind"].startswith("object literal"): return "g", "key copying (table C)"
    if r["key"] in ("parse", "stringify") and t.get("text") == "JSON": return "e", "inside JSON.%s" % r["key"]
    if tk.startswith("this:") or st.get("from") == "this": return "f", "class this (inlined callee: REPORT-v2gap's origin trace missed it)"
    if r["helper"] in ("tsn2_global_get", "tsn2_global_set") or r["key"] in ("Math", "Object", "Promise", "Date", "String", "Number", "Array", "JSON", "Symbol"):
        return "f", "array/builtin: global variable / built-in namespace"
    if re.search(r"species_create|deleg_step|get_iterator", r.get("cl", "")) or r["helper"].startswith("tsn2_get_iterator"):
        return "f", "array/builtin: iterator protocol / Array species (runtime)"
    if r["helper"] == "tsn2_ordinary_create": return "f", "class: `new` (prototype lookup in ordinary_create)"
    if st.get("err") or not r["n"]: return "f", "not joined (%s)" % (st.get("err") or "no census site")
    topshare = r["hcs"][0][1] / r["n"] if r["hcs"] and r["n"] else 0
    org_top = max((c for _, c in r["orgs"]), default=0) / max(1, sum(c for _, c in r["orgs"]))
    iface = tk.startswith("interface") or tk == "inline object type"
    if st.get("from", "").startswith("parameter") and st.get("hof") and (org_top >= 0.95 or topshare >= 0.95):
        return "a", "callback of %s, %s" % (st["hof"], "one origin" if org_top >= 0.95 else "one shape")
    ctxshare = share(r, lambda k: k.startswith("literal, context = receiver"))
    if iface and r["nhc"] > 4 and r["helper"] in ("tsn2p_loadm", "tsn2p_getmp", "tsn2p_getm_slow", "tsn2_get_slow") or (iface and r["nhc"] > 4 and r["key"].startswith("~")):
        return "c", "polymorphic key on one interface (%d shapes)" % r["nhc"]
    if iface and ctxshare >= 0.95:
        many = st.get("nacc", 1) >= 2 or st.get("nsame", 0) >= 1
        return ("b1" if many else "b2"), "%s; %d uses, passed on %d (%d same type)" % (tk, st.get("nacc", 0), st.get("npass", 0), st.get("nsame", 0))
    if iface and r["nhc"] > 4: return "c", "polymorphic key on one interface (%d shapes)" % r["nhc"]
    if tk.startswith("index signature") or tk == "interface (+index signature)": return "d", tk
    if tk == "any/unknown" or share(r, lambda k: k == "JSON.parse") >= 0.5: return "e", tk if tk == "any/unknown" else "JSON data"
    return "f", "%s; origins %s" % (tk, ", ".join("%s %.0f%%" % (k, 100.0 * c / max(1, sum(x for _, x in r["orgs"]))) for k, c in r["orgs"][:2]))


def md_rows(out, top):
    L = ["| # | ms | TS file:line | expression | fn | 1 static type | 2 receiver from | callback of | 3 origins (runtime) | 4 shapes | 5 uses / passed (same type) | B |",
         "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for i, r in enumerate(out[:top]):
        st = r["static"]; t = st.get("type") or {}
        hc = "%d (%s)" % (r["nhc"], " ".join(str(c) for _, c in r["hcs"][:6]) + (" +%d" % r["hmore"] if r["hmore"] else "")) if r["n"] else "-"
        og = "; ".join("%s %.0f%%" % (k, 100.0 * c / max(1, sum(x for _, x in r["orgs"]))) for k, c in r["orgs"][:3]) or "-"
        cb = st.get("hof") and "**%s**" % st["hof"] or (st.get("ucb") and "user: %s" % st["ucb"]) or "-"
        L.append("| %d | %.1f | %s:%d | `%s` | %s | %s `%s` | %s | %s | %s | %s | %s / %s (%s) | %s |" % (
            i + 1, r["ms"], r["file"].split("/")[-1], r["line"], re.sub(r"\s+", " ", st.get("expr") or r["key"]).replace("|", "\\|")[:50], (st.get("fn") or r["fn"])[:24],
            t.get("kind", st.get("err", "?")), (t.get("text") or "")[:40].replace("|", "\\|"), st.get("from", "?"), cb, og.replace("|", "\\|"), hc,
            st.get("nacc", "?"), st.get("npass", "?"), st.get("nsame", "?"), r["cat"]))
    return "\n".join(L)


REMAP = collections.defaultdict(list)


def main():
    a = sys.argv[1:]
    for i, x in enumerate(a):
        if x == "--remap": l, m = a[i + 1].split("@", 1); REMAP[l].append(tuple(m.split("=")))
    gap, cen, src, libname = a[:4]
    top = int(a[a.index("--top") + 1]) if "--top" in a else 15
    out, allprop, none, tv, orgs, ts = analyse(gap, cen, src, libname, top)
    if "--json" in a:
        json.dump({"lib": libname, "v2ms": tv, "prop": allprop, "none": none, "rows": out}, open(a[a.index("--json") + 1], "w"), indent=0, default=list)
    print("## %s — v2 %.0f ms, property %.0f ms, \"none\" %.0f ms (%d sites; top %d = %.0f ms)\n" % (libname, tv, allprop, none, len(out), top, sum(r["ms"] for r in out[:top])))
    print(md_rows(out, top))
    cat = collections.Counter()
    for r in out: cat[r["cat"]] += r["ms"]
    print("\ntable B (%s, all %d none sites): " % (libname, len(out)) + "; ".join("%s %.0f ms" % (k, v) for k, v in sorted(cat.items())))


if __name__ == "__main__":
    main()
