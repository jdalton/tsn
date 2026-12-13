#!/usr/bin/env python3
"""units-overlap.py — how much of the generated C is shared between programs (docs/REPORT-libunits.md).

    tools/units-overlap.py <dir>...      each <dir>/<program>/u is a units directory (`tsn build --units u`)
    tools/units-overlap.py --vs A B      two roots with the same programs (two compiler versions): per unit, same text in both?

The cache key of a unit's object (tools/cc-units.sh) is its .c + .h + the prelude + the runtime headers: two units with the same
.c, .h and prelude text compile once. First form: for the library units (m_lib_*: tsn's own lib/ modules) and for all units,
- distinct texts per unit name, and the hit rate if the programs were compiled one after the other with one cache (count / bytes);
- the pairwise overlap: the mean, over pairs of programs, of the share of the library-unit bytes of one that the other has with the
  same text; and over the library units both programs of a pair have, the share (bytes) with the same text.
Second form: the share of units (count / bytes) whose text is the same in A and B, per kind (lib / other)."""
import hashlib, itertools, os, sys
from collections import defaultdict


def units(d):
    u = os.path.join(d, "u")
    if not os.path.isdir(u):
        return None
    pre = open(os.path.join(u, "tsn_prelude.h"), "rb").read() if os.path.exists(os.path.join(u, "tsn_prelude.h")) else b""
    out = {}
    for f in sorted(os.listdir(u)):
        if not f.endswith(".c"):
            continue
        b = f[:-2]
        c = open(os.path.join(u, f), "rb").read()
        h = open(os.path.join(u, b + ".h"), "rb").read() if os.path.exists(os.path.join(u, b + ".h")) else b""
        out[b] = (hashlib.sha1(c + b"\0" + h + b"\0" + pre).hexdigest(), len(c))
    return out


def progs(root):
    r = {}
    for p in sorted(os.listdir(root)):
        x = units(os.path.join(root, p))
        if x:
            r[p] = x
    return r


def is_lib(name):
    return name.startswith("m_lib_")


def main():
    a = sys.argv[1:]
    if a and a[0] == "--vs":
        A, B = progs(a[1]), progs(a[2])
        tot = defaultdict(lambda: [0, 0, 0, 0])
        for p in A.keys() & B.keys():
            for n, (h, size) in A[p].items():
                k = "lib" if is_lib(n) else "other"
                t = tot[k]
                t[0] += 1; t[2] += size
                if n in B[p] and B[p][n][0] == h:
                    t[1] += 1; t[3] += size
        for k, t in sorted(tot.items()):
            print("%-5s units %6d same %6d (%.1f%%)  bytes %.1f MB same %.1f%%" % (k, t[0], t[1], 100.0 * t[1] / max(t[0], 1), t[2] / 1e6, 100.0 * t[3] / max(t[2], 1)))
        return
    P = {}
    for root in a:
        for p, x in progs(root).items():
            P[os.path.join(root, p)] = x
    for label, sel in (("lib", is_lib), ("all", lambda n: True)):
        texts = defaultdict(set)
        n = hit = size = hitb = 0
        seen = set()
        for p, x in P.items():
            for u, (h, s) in x.items():
                if not sel(u):
                    continue
                texts[u].add(h)
                n += 1; size += s
                if h in seen:
                    hit += 1; hitb += s
                seen.add(h)
        print("%s units: %d in %d programs, %d names, %d distinct texts; sequential cache hits %d (%.1f%%), bytes %.1f%%"
              % (label, n, len(P), len(texts), sum(len(v) for v in texts.values()), hit, 100.0 * hit / max(n, 1), 100.0 * hitb / max(size, 1)))
    ps = list(P.values())
    rs = []
    cs = [0, 0]
    for x, y in itertools.combinations(ps, 2):
        for u, v in x.items():
            if is_lib(u) and u in y:
                cs[0] += v[1]
                if y[u][0] == v[0]:
                    cs[1] += v[1]
        for s, t in ((x, y), (y, x)):
            tot = sum(v[1] for u, v in s.items() if is_lib(u))
            if tot == 0:
                continue
            same = sum(v[1] for u, v in s.items() if is_lib(u) and u in t and t[u][0] == v[0])
            if any(is_lib(u) for u in t):
                rs.append(same / tot)
    if rs:
        print("pairwise library-unit overlap (bytes of one program's lib units with the same text in the other): mean %.1f%% over %d ordered pairs" % (100.0 * sum(rs) / len(rs), len(rs)))
        print("library units both programs of a pair have (same unit name): %.1f%% of their bytes have the same text" % (100.0 * cs[1] / max(cs[0], 1)))


main()
