#!/usr/bin/env python3
"""The function census tables (docs/REPORT-v2pi.md §20) from tools/pi/v2-fncount.sh's files:
  fncount-report.py <fntable.tsv> <counts.raw> <nm -S --size-sort of the -O2 prog> [<counts of --version alone> [<classes.tsv>]]
classes.tsv (tools/pi/toplevel-classify.mjs): module path, class A/B/C, first reason, side-effect imports
fntable.tsv (src/fncount.rs): id module name ops loop init ic generic opt named
counts.raw: id count module name, one block per process (summed here)
.text bytes per function: the sizes of the symbols f_/e_/c_/r_<id> (and their .isra/.constprop/.part clones)."""
import re
import sys
from collections import defaultdict


def load_table(p):
    t = {}
    for line in open(p, encoding="utf-8", errors="replace"):
        f = line.rstrip("\n").split("\t")
        if len(f) < 10:
            continue
        t[f[0]] = dict(module=f[1], name=f[2], ops=int(f[3]), loop=f[4] == "1", init=f[5] == "1", ic=int(f[6]), generic=int(f[7]), opt=int(f[8]), named=f[9] == "1")
    return t


def load_inits(p):
    """--version's dump: per init that ran, (seq, gc bytes, malloc bytes) at its first entry"""
    r = {}
    try:
        for line in open(p, encoding="utf-8", errors="replace"):
            f = line.rstrip("\n").split("\t")
            if len(f) >= 7 and f[4] != "0":
                r[f[0]] = (int(f[4]), int(f[5]), int(f[6]))
    except FileNotFoundError:
        pass
    return r


def load_counts(p):
    c = defaultdict(int)
    procs = 0
    try:
        for line in open(p, encoding="utf-8", errors="replace"):
            f = line.split("\t", 2)
            if len(f) < 2:
                continue
            c[f[0]] += int(f[1])
    except FileNotFoundError:
        pass
    return c


SYM = re.compile(r"^([a-z]+)_([0-9a-f]{16})(\..*)?$")


def load_nm(p):
    size = defaultdict(int)
    other = defaultdict(int)  # runtime and everything else in .text, by symbol
    for line in open(p, errors="replace"):
        f = line.split()
        if len(f) != 4 or f[2] not in "tTwW":
            continue
        n = int(f[1], 16)
        m = SYM.match(f[3])
        if m and m.group(1) in ("f", "e", "c", "r"):
            size[m.group(2)] += n
        else:
            other[f[3]] += n
    return size, other


BUCKETS = [("0", 0, 0), ("1", 1, 1), ("2-10", 2, 10), ("11-1000", 11, 1000), (">1000", 1001, 1 << 62)]


def split(ids, t, cnt, size, title):
    nf = len(ids) or 1
    nb = sum(size.get(i, 0) for i in ids) or 1
    no = sum(t[i]["ops"] for i in ids) or 1
    print(f"\n{title}: {len(ids)} functions, {sum(size.get(i, 0) for i in ids)} .text bytes, {sum(t[i]['ops'] for i in ids)} LIR ops")
    print("| entries | functions | share | .text bytes | share | LIR ops | share |")
    print("|---|---|---|---|---|---|---|")
    for name, lo, hi in BUCKETS:
        b = [i for i in ids if lo <= cnt.get(i, 0) <= hi]
        by = sum(size.get(i, 0) for i in b)
        op = sum(t[i]["ops"] for i in b)
        print(f"| {name} | {len(b)} | {100 * len(b) / nf:.1f}% | {by} | {100 * by / nb:.1f}% | {op} | {100 * op / no:.1f}% |")


def short(m):
    m = re.sub(r"^.*/node_modules/", "npm:", m)
    m = re.sub(r"^.*/pi-mono/", "", m)
    m = re.sub(r"^(?:tsn:/|.*/)(lib/(?:js|node)/)", r"\1", m)
    return m


def main():
    t = load_table(sys.argv[1])
    cnt = load_counts(sys.argv[2])
    size, other = load_nm(sys.argv[3])
    ver = load_counts(sys.argv[4]) if len(sys.argv) > 4 else {}
    ids = list(t)
    total_text = sum(size.values()) + sum(other.values())
    print(f"functions {len(ids)}; LIR ops {sum(x['ops'] for x in t.values())}; .text of program functions {sum(size.values())} bytes; "
          f"other .text symbols (runtime, libs) {sum(other.values())} bytes; all sized text symbols {total_text} bytes")
    print(f"program functions with no symbol in the -O2 binary (inlined everywhere or dropped): {sum(1 for i in ids if size.get(i, 0) == 0)}")
    split(ids, t, cnt, size, "All functions (whole e2e set + --help + --version)")
    split([i for i in ids if not t[i]["loop"]], t, cnt, size, "Loop-free functions")
    split([i for i in ids if t[i]["loop"]], t, cnt, size, "Functions with a loop")
    if ver:
        split(ids, t, ver, size, "--version alone")
    inits = [i for i in ids if t[i]["init"]]
    print(f"\nmodule-init functions: {len(inits)}, {sum(size.get(i, 0) for i in inits)} .text bytes, {sum(t[i]['ops'] for i in inits)} LIR ops; "
          f"run: {sum(1 for i in inits if cnt.get(i, 0) > 0)}")
    # bytes per LIR op, dynamic share
    ops = sum(t[i]["ops"] for i in ids if size.get(i, 0) > 0)
    print(f"\nbytes per LIR op (functions with a symbol): {sum(size.values()) / max(ops, 1):.1f}")
    ic, gen, opt, allops = (sum(t[i][k] for i in ids) for k in ("ic", "generic", "opt", "ops"))
    print(f"LIR ops: {allops}; inline-cache ops {ic} ({100 * ic / allops:.1f}%), generic runtime ops {gen} ({100 * gen / allops:.1f}%), "
          f"specialized (guard + fallback) {opt} ({100 * opt / allops:.1f}%), rest {allops - ic - gen - opt}")
    nn = [i for i in ids if not t[i]["named"] and not t[i]["init"]]
    print(f"functions never named by another function's LIR (no closure / function object / direct call; inits excluded): {len(nn)}, "
          f"{sum(size.get(i, 0) for i in nn)} .text bytes; of those run: {sum(1 for i in nn if cnt.get(i, 0) > 0)}")
    print("\nTop 30 functions by .text bytes (-O2)")
    print("| bytes | entries | LIR ops | loop | module | name |")
    print("|---|---|---|---|---|---|")
    for i in sorted(ids, key=lambda i: -size.get(i, 0))[:30]:
        x = t[i]
        print(f"| {size.get(i, 0)} | {cnt.get(i, 0)} | {x['ops']} | {int(x['loop'])} | {short(x['module'])} | {x['name'][:60]} |")
    # per module: bytes never run
    bym = defaultdict(lambda: [0, 0, 0])
    for i in ids:
        m = short(t[i]["module"])
        bym[m][0] += size.get(i, 0)
        if cnt.get(i, 0) == 0:
            bym[m][1] += size.get(i, 0)
        bym[m][2] += 1
    print("\nTop 25 modules by .text bytes (-O2): bytes, of which never run, functions")
    for m, (b, z, n) in sorted(bym.items(), key=lambda kv: -kv[1][0])[:25]:
        print(f"  {b:>9} {z:>9} {n:>6}  {m}")
    if len(sys.argv) > 4:
        inits_report(t, size, load_inits(sys.argv[4]), sys.argv[5] if len(sys.argv) > 5 else None)
    print("\nTop 15 non-program .text symbols")
    for s, n in sorted(other.items(), key=lambda kv: -kv[1])[:15]:
        print(f"  {n:>9}  {s}")


def inits_report(t, size, ini, classes_path):
    # allocation attributed to an init: from its first entry to the next init's first entry (nested CommonJS loads
    # are charged to the init that is running when the next one starts)
    order = sorted(ini.items(), key=lambda kv: kv[1][0])
    alloc = {}
    for k, (i, (_, g, m)) in enumerate(order):
        if k + 1 < len(order):
            ng, nm = order[k + 1][1][1], order[k + 1][1][2]
            alloc[i] = (max(ng - g, 0), max(nm - m, 0))
    print(f"\n--version: {len(order)} module inits ran; GC bytes allocated during inits {sum(a[0] for a in alloc.values())}, malloc growth {sum(a[1] for a in alloc.values())}")
    top = sorted(alloc.items(), key=lambda kv: -kv[1][0])[:15]
    print("Top 15 inits by GC bytes allocated (--version)")
    for i, (g, m) in top:
        print(f"  {g:>10} gc {m:>9} malloc  {short(t[i]['module']) if i in t else i}")
    if not classes_path:
        return
    cls = {}
    sidefx = []
    for line in open(classes_path, encoding="utf-8", errors="replace"):
        f = line.rstrip("\n").split("\t")
        if len(f) >= 3:
            cls[f[0]] = (f[1], f[2])
            if len(f) > 3 and f[3]:
                sidefx.append((f[0], f[3]))
    agg = defaultdict(lambda: [0, 0, 0, 0, 0, 0])  # modules, init bytes, init ops, ran at --version, gc, malloc
    ex = defaultdict(list)
    for i, x in t.items():
        if not x["init"]:
            continue
        c, why = cls.get(x["module"], ("?", ""))
        a = agg[c]
        a[0] += 1; a[1] += size.get(i, 0); a[2] += x["ops"]
        if i in ini:
            a[3] += 1
        g, m = alloc.get(i, (0, 0))
        a[4] += g; a[5] += m
        if why and len(ex[c]) < 12:
            ex[c].append(f"{short(x['module'])}: {why}")
    print("\nModule top levels by class (static rules: tools/pi/toplevel-classify.mjs)")
    print("| class | modules | init .text bytes (-O2) | init LIR ops | ran at --version | GC bytes during init (--version) | malloc growth |")
    print("|---|---|---|---|---|---|---|")
    for c in sorted(agg):
        a = agg[c]
        print(f"| {c} | {a[0]} | {a[1]} | {a[2]} | {a[3]} | {a[4]} | {a[5]} |")
    for c in sorted(ex):
        print(f"examples {c}:")
        for e in ex[c]:
            print(f"    {e}")
    print(f"\nside-effect-only imports (import \"x\" / require(\"x\") as a statement): {sum(len(s.split(',')) for _, s in sidefx)} in {len(sidefx)} modules")
    for m, s in sidefx[:40]:
        print(f"    {short(m)} → {s}")


main()
