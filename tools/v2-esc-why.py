#!/usr/bin/env python3
"""v2-esc-why.py — why stack allocation leaves local literals / instances / arrays on the heap (docs/REPORT-v2stack.md).

  v2-esc-why.py <dir> [top]     <dir>: ESC_KINDS=sr ESC_OPT=stack tools/v2-esc.sh <dir> (<lib>.sr.esc census, <lib>.why reasons)

The census (built with TSN_V2_OPT=stack) counts what is still allocated on the heap; of that, the allocations that never left
their frame and were never given to an unknown call ("ok", tools/v2-esc.py) are what the analysis missed. src/mir_escape.rs
prints one reason per candidate site (TSN_V2_STACK_WHY); sites are matched to census rows by file, function and kind (most
literals carry no source line of their own), a group's count split evenly over its sites' reasons."""
import os, re, sys
from collections import defaultdict

R = ["ret", "store", "global", "throw", "late"]


def load(p):
    """a census dump (rt/tsn2_esc.h tsn2_esc_dump; as tools/v2-esc.py reads it)"""
    rows = []; hd = None
    if not os.path.exists(p): return rows
    for l in open(p):
        if l.startswith("#"):
            hd = l[1:].rstrip("\n").split("\t"); continue
        w = l.rstrip("\n").split("\t")
        if not hd or len(w) < len(hd) or l.startswith("@"): continue
        r = dict(zip(hd, w))
        for k in hd[5:]: r[k] = int(r[k])
        rows.append(r)
    return rows


KIND = {"lit": "lit", "inst": "new", "arr": "arr", "fn": "fn", "cell": "cell"}


def key(where):
    w = where[4:] if where.startswith("lib!") else where
    p = w.split(":")
    # (the census appends `@<offset>` to the function: the place's instruction)
    return p[0], re.sub(r"@-?\d+$", "", ":".join(p[3:])).replace(" ", "_")


def main():
    d = sys.argv[1]; top = int(sys.argv[2]) if len(sys.argv) > 2 else 15
    libs = sorted(f[:-4] for f in os.listdir(d) if f.endswith(".why"))
    tot = defaultdict(float); unmatched = defaultdict(float); places = defaultdict(float)
    for lib in libs:
        why = defaultdict(lambda: defaultdict(int))
        for l in open(os.path.join(d, lib + ".why")):
            w = l.rstrip("\n").split("\t")
            if len(w) < 4: continue
            f = w[1].split(":")
            why[(f[0], ":".join(f[2:]).replace(" ", "_"), w[2])][w[3]] += 1
        for r in load(os.path.join(d, lib + ".sr.esc")) or []:
            k = KIND.get(r["cat"])
            if not k or r["op"] == "startup" or int(r["flags"]) & 1: continue
            ln = r["n"] - sum(r["n_" + x] for x in R)
            ok = max(0, ln - r["n_unk"])
            if not ok: continue
            g = why.get(key(r["where"]) + (k,))
            if not g:
                unmatched[k] += ok; continue
            rs = {x: c for x, c in g.items() if x != "stack"} or g
            n = sum(rs.values())
            for x, c in rs.items():
                tot[(k, x)] += ok * c / n
                places[(lib, r["where"], k, x)] += ok * c / n
    print("== heap allocations that stayed in their frame (census ok), by the analysis' reason (all libraries; thousands)")
    for k in ("lit", "new", "arr", "fn", "cell"):
        s = sum(v for (kk, _), v in tot.items() if kk == k)
        print("%s: %.0f k matched, %.0f k unmatched (no candidate site in that function: not a NewLit / NewInst / small literal)" % (k, s / 1e3, unmatched[k] / 1e3))
        for (kk, x), v in sorted(tot.items(), key=lambda kv: -kv[1]):
            if kk == k and v >= 1000: print("   %-50s %10.0f k  %5.1f%%" % (x, v / 1e3, 100 * v / s if s else 0))
    print("\n== top places")
    for (lib, w, k, x), v in sorted(places.items(), key=lambda kv: -kv[1])[:top]:
        print("  %-12s %-55s %-4s %-40s %8.0f k" % (lib, w[:55], k, x[:40], v / 1e3))


main()
