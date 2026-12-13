#!/usr/bin/env python3
"""ago-profile.py — turn one counting run into AGO hint files and the dynamic-point list (docs/ago-v2.md).
  ago-profile.py <run dir> <out dir> [--min-hot 0.001]
<run dir> holds what tools/ago-profile.sh collects from a build with TSN_V2_FN_COUNT=1 TSN_V2_ACC_COUNT=1 TSN_V2_DECLS=decls.tsv
(and TSN_V2_OPT=-inline, so that entry counts are real entries) run on a training workload:
  decls.tsv   <fn id> <module> <declaration path> <line> <params>      (src/units.rs)
  fn.txt      <fn id> <count> <module> <name> ...                      (rt/tsn2_fncnt.h)
  acc.txt     the access census dump                                   (rt/tsn2_acccnt.h; tools/v2-acc.py reads it too)
  nm.txt      `nm` of the program (a call target's code address → its function)
Writes <out>/hints/<name>@<version>.tsn-hints per package (module paths relative to the package root; `@source` = FNV-1a 64 of
the module's text), <out>/points.tsv (one row per dynamic point, hottest first) and <out>/summary.txt. Modules must still be at
the paths decls.tsv names (run on the machine that built the program). Functions of lib and modules without a package.json
with a name and a version get no hints (points.tsv still lists them).

Heat: never entered → @cold; the functions that do most of the work (entries + executed points inside them; the smallest set
with 95% of it, each at least --min-hot of the total) → @hot; every entered function gets `@calls <order of magnitude>`.
Points: `@shape +<line>:<col> <class>` when one receiver class answers ≥ 90% of a dynamic access's executions, `@target +<line>:<col>
<declaration path>` when one function is ≥ 90% of a call's targets."""
import collections, json, math, os, re, sys

W = ["own", "ovf", "proto", "getter", "absent", "prim", "len", "add", "index", "ta", "stridx", "odd"]
C = ["static", "guard", "site", "site2", "prog", "none"]
# rough cost of one execution by what answered, ns (ranking only; tools/v2-acc.py)
COST = {"static": 0.3, "guard": 0.8, "site": 1.2, "site2": 3, "prog": 6, "none": 25}
ARITH = {"arith", "cmp", "tostr", "tonum", "truthy"}


def fnv64(b):
    h = 0xcbf29ce484222325
    for x in b:
        h ^= x
        h = (h * 0x100000001b3) & 0xFFFFFFFFFFFFFFFF
    return h


def package_of(path, memo={}):
    d = os.path.dirname(path)
    while d and d != "/":
        if d in memo: return memo[d]
        pj = os.path.join(d, "package.json")
        if os.path.isfile(pj):
            try:
                j = json.load(open(pj))
                if isinstance(j, dict) and j.get("name") and j.get("version"):
                    memo[d] = (d, j["name"], j["version"]); return memo[d]
            except Exception:
                pass
        d = os.path.dirname(d)
    return None


def line_starts(path, memo={}):
    if path not in memo:
        try:
            b = open(path, "rb").read(); memo[path] = [0] + [i + 1 for i, c in enumerate(b) if c == 10]
        except OSError:
            memo[path] = None
    return memo[path]


def load_acc(p):
    rows, seen = [], {}
    for l in open(p, errors="replace"):
        t = l.rstrip("\n").split("\t")
        if t[0] == "#" or t[0].startswith("@") or len(t) < 18: continue
        r = dict(id=t[0], bi=int(t[1]), j=int(t[2]), op=t[3], key=t[4], where=t[5], n=int(t[6]))
        r["c"] = collections.Counter()
        for x in t[7].split():
            k, v = x.split("="); w, a = k.split("."); r["c"][C[int(a)]] += int(v)
        r["code"] = [(int(x.split(":")[0], 16), int(x.split(":")[1])) for x in t[9].split()]
        r["hcs"] = []
        for x in (t[13].split(", ") if t[13] else []):
            n, _, name = x.partition("*"); r["hcs"].append((int(n), name))
        k = (r["id"], r["bi"], r["j"], r["op"], r["key"], r["where"])
        if k in seen:   # another run of the program (TSN_V2_ACC_APPEND): add it up
            q = seen[k]; q["n"] += r["n"]; q["c"].update(r["c"])
            cs = collections.Counter(dict(q["code"])); cs.update(dict(r["code"])); q["code"] = cs.most_common(3)
            hs = collections.Counter({nm: n for n, nm in q["hcs"]}); hs.update({nm: n for n, nm in r["hcs"]}); q["hcs"] = [(n, nm) for nm, n in hs.most_common(6)]
            continue
        seen[k] = r
        rows.append(r)
    return rows


def main():
    run, out = sys.argv[1], sys.argv[2]
    min_hot = float(sys.argv[sys.argv.index("--min-hot") + 1]) if "--min-hot" in sys.argv else 0.001
    decls = {}
    for l in open(os.path.join(run, "decls.tsv")):
        t = l.rstrip("\n").split("\t")
        if len(t) >= 4 and t[3].isdigit(): decls[t[0]] = dict(module=t[1], path=t[2], line=int(t[3]), params=t[4] if len(t) > 4 else "")
    counts = collections.Counter()
    if os.path.exists(os.path.join(run, "fn.txt")):
        for l in open(os.path.join(run, "fn.txt")):
            t = l.split("\t")
            if len(t) >= 2 and t[1].isdigit(): counts[t[0]] += int(t[1])
    acc = load_acc(os.path.join(run, "acc.txt")) if os.path.exists(os.path.join(run, "acc.txt")) else []
    # code address → function id (e_/f_/c_/r_<id>)
    code = {}
    if os.path.exists(os.path.join(run, "nm.txt")):
        for l in open(os.path.join(run, "nm.txt")):
            t = l.split()
            if len(t) == 3:
                m = re.match(r"[efcr]_([0-9a-f]{16})$", t[2])
                if m: code[int(t[0], 16)] = m.group(1)
    os.makedirs(os.path.join(out, "hints"), exist_ok=True)
    # work per function: entries + point executions
    work = collections.Counter()
    for f, n in counts.items(): work[f] += n
    for r in acc: work[r["id"]] += r["n"]
    total = sum(work.values()) or 1
    hot, acc_w = set(), 0
    for f, w in work.most_common():
        if acc_w >= 0.95 * total or w < min_hot * total: break
        hot.add(f); acc_w += w
    # points
    pts = []
    for r in acc:
        if r["op"] in ("modvar", "modset", "cell", "lit", "native", "callp", "fncall") and r["c"]["none"] == 0 and r["c"]["site"] == 0: continue
        dyn = r["c"]["site"] + r["c"]["site2"] + r["c"]["prog"] + r["c"]["none"]
        # (a generic arithmetic / conversion: ~3 ns; a parameter point is an observation, not an operation)
        ns = 0 if r["op"] == "param" else r["c"]["none"] * 3 + r["c"]["static"] * 0.3 if r["op"] in ARITH else sum(v * COST[a] for a, v in r["c"].items())
        where, _, off = r["where"].rpartition("@")
        if not where: where, off = r["where"], "-1"
        file, line, col = (where.split(":") + ["", "0", "0"])[:3]
        try: line, col = int(line), int(col)
        except ValueError: line, col = 0, 0
        d = decls.get(r["id"])
        # the line of an operation without a recorded location: from its source offset in the module's text
        if d and line == 0 and off.lstrip("-").isdigit() and int(off) >= 0:
            ls = line_starts(d["module"])
            if ls:
                import bisect
                k = bisect.bisect_right(ls, int(off)); line, col = k, int(off) - ls[k - 1] + 1
        tgt = collections.Counter()
        for a, n in r["code"]:
            fid = code.get(a)
            tgt[decls[fid]["path"] if fid in decls else ("native" if a else "?")] += n
        r.update(dyn=dyn, ns=ns, file=file, line=line, col=col, decl=d, tgt=tgt)
        pts.append(r)
    pts.sort(key=lambda r: -r["ns"])
    kinds = lambda r: "arith" if r["op"] in ARITH else "param" if r["op"] == "param" else "call" if r["op"] in ("call", "calld", "loadm", "fncall", "elemcall", "new", "callf", "calldf") else "access"
    with open(os.path.join(out, "points.tsv"), "w") as f:
        f.write("ns\texec\tdynamic\tkind\top\tkey\tmodule:line:col\tfunction\tshapes\ttargets\n")
        for r in pts:
            if r["dyn"] == 0: continue   # (static points count in summary.txt only)
            d = r["decl"]
            f.write("%.0f\t%d\t%d\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n" % (r["ns"], r["n"], r["dyn"], kinds(r), r["op"], r["key"], "%s:%d:%d" % (d["module"] if d else r["file"], r["line"], r["col"]),
                    d["path"] if d else r["where"].split(":")[-1], ", ".join("%d*%s" % x for x in r["hcs"][:4]), ", ".join("%d*%s" % (n, k) for k, n in r["tgt"].most_common(3))))
    # summary: executions by what answered, per kind
    s = collections.defaultdict(collections.Counter)
    for r in pts:
        k = kinds(r)
        s[k]["exec"] += r["n"]; s[k]["dyn"] += r["dyn"]; s[k]["guard"] += r["c"]["guard"]; s[k]["ns"] += r["ns"]; s[k]["dyn_ns"] += r["ns"] * r["dyn"] / max(r["n"], 1) if k != "access" and k != "call" else sum(r["c"][a] * COST[a] for a in ("site", "site2", "prog", "none"))
        s[k]["points"] += 1; s[k]["dpoints"] += r["dyn"] > 0
    with open(os.path.join(out, "summary.txt"), "w") as f:
        tot = collections.Counter()
        for k in sorted(s):
            v = s[k]; tot.update(v)
            f.write("%-7s points %6d (dynamic %6d)  exec %12d  dynamic %5.1f%%  guarded %5.1f%%  est %8.1f ms (dynamic %8.1f ms)\n" % (k, v["points"], v["dpoints"], v["exec"], 100.0 * v["dyn"] / max(v["exec"], 1), 100.0 * v["guard"] / max(v["exec"], 1), v["ns"] / 1e6, v["dyn_ns"] / 1e6))
        f.write("all     points %6d (dynamic %6d)  exec %12d  dynamic %5.1f%%  guarded %5.1f%%  est %8.1f ms (dynamic %8.1f ms)\n" % (tot["points"], tot["dpoints"], tot["exec"], 100.0 * tot["dyn"] / max(tot["exec"], 1), 100.0 * tot["guard"] / max(tot["exec"], 1), tot["ns"] / 1e6, tot["dyn_ns"] / 1e6))
        f.write("functions: %d declared, %d entered, %d hot (%.1f%% of the work), %d never entered\n" % (len(decls), sum(1 for x in decls if counts[x] > 0), len(hot), 100.0 * acc_w / total, sum(1 for x in decls if counts[x] == 0)))
    # hint files per package
    facts = collections.defaultdict(list)   # fn id → tags
    for fid, d in decls.items():
        n = counts[fid]
        tags = []
        if fid in hot: tags.append("@hot")
        elif n == 0 and not d["path"].startswith("$") and work[fid] == 0: tags.append("@cold")
        if n > 0: tags.append("@calls 1e%d" % round(math.log10(n)))
        facts[fid] = tags
    for r in pts:
        d = r["decl"]
        if not d or r["id"] not in hot or r["dyn"] < 0.5 * r["n"] or r["line"] < d["line"]: continue
        pos = "+%d:%d" % (r["line"] - d["line"], r["col"])
        if r["hcs"] and r["op"] != "param" and r["hcs"][0][0] >= 0.9 * r["n"]:
            name = r["hcs"][0][1]
            m = re.match(r"^([A-Za-z_$][\w$]*)\{", name)
            kind = {"arr": "Array", "Map": "Map", "Set": "Set"}
            if m and m.group(1) in kind: facts[r["id"]].append("@shape %s %s" % (pos, kind[m.group(1)]))
            elif m and m.group(1) not in ("fn", "acc", "Error") and not re.match(r"^k\d+$", m.group(1)): facts[r["id"]].append("@shape %s %s" % (pos, m.group(1)))
            elif name in ("number", "string"): facts[r["id"]].append("@shape %s %s" % (pos, name))
        if r["tgt"]:
            t, n = r["tgt"].most_common(1)[0]
            if n >= 0.9 * sum(r["tgt"].values()) and t not in ("native", "?"): facts[r["id"]].append("@target %s %s" % (pos, t))
    # parameter kinds: a tagged parameter that was a number (or a string) on >= 95% of the entries of a hot function
    pkind = collections.defaultdict(dict)
    for r in pts:
        if r["op"] != "param" or r["key"] == "this" or r["id"] not in hot or not r["hcs"]: continue
        n, name = r["hcs"][0]
        if name in ("number", "string") and n >= 0.95 * r["n"] and r["key"].isdigit(): pkind[r["id"]][int(r["key"])] = name
    by_pkg = collections.defaultdict(lambda: collections.defaultdict(list))
    for fid, tags in facts.items():
        if not tags: continue
        d = decls[fid]
        if (("/lib/node/" in d["module"] or "/lib/js/" in d["module"]) and "/node_modules/" not in d["module"]) or not os.path.isfile(d["module"]): continue
        p = package_of(d["module"])
        if not p: continue
        by_pkg[p][d["module"]].append((d, tags, fid))
    for (root, name, ver), mods in by_pkg.items():
        o = ["// tsn-hints v2: generated by tools/ago-profile.py (a counting run; docs/ago-v2.md)"]
        for m in sorted(mods):
            o.append("/** @source fnv64:%016x */" % fnv64(open(m, "rb").read()))
            o.append('declare module "%s" {' % os.path.relpath(m, root))
            for d, tags, d_id in sorted(mods[m], key=lambda x: x[0]["line"]):
                segs = d["path"].split(".")
                ps = [p for p in d["params"].split(",") if p]
                params = ", ".join("%s: %s" % (p, pkind[d_id][i]) if i in pkind.get(d_id, {}) and p != "_" else p for i, p in enumerate(ps))
                if any(" " in x for x in segs[:-1]) or not all(re.match(r"^(static |get |set )*[#\w$]+$", x) for x in segs): continue
                doc = "/** %s */ " % " ".join(tags)
                if len(segs) == 1:
                    o.append("  %sfunction %s(%s): void;" % (doc, segs[0], params))
                else:
                    # the enclosing scopes as namespaces, the innermost as a class (its members: methods, accessors, constructor)
                    o.append("  %sclass %s { %s%s(%s): void; }%s" % ("".join("namespace %s { " % x for x in segs[:-2]), segs[-2], doc, segs[-1], params, " }" * (len(segs) - 2)))
            o.append("}")
        fn = os.path.join(out, "hints", "%s@%s.tsn-hints" % (name.replace("/", "__"), ver))
        open(fn, "w").write("\n".join(o) + "\n")
    print(open(os.path.join(out, "summary.txt")).read(), end="")


if __name__ == "__main__":
    main()
