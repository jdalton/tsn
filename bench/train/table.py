#!/usr/bin/env python3
"""table.py <output of tools/v2-trainbench.sh>... — the Markdown table of docs/REPORT-v2train.md: workload, packages and versions
(from the imports of bench.ts and versions.txt), what it does (the first sentence of bench.ts's header comment), v2 / Node / Bun ms.
Later files win for a workload timed more than once; a workload that is no longer in the set is left out."""
import os, re, sys
H = os.path.dirname(os.path.abspath(__file__))
ver = dict(l.split() for l in open(os.path.join(H, "versions.txt")) if l.strip())
rows = {}
for f in sys.argv[1:]:
    for l in open(f):
        t = l.split()
        if len(t) == 7 and t[1].isdigit() and t[2].isdigit() and os.path.exists(os.path.join(H, t[0], "bench.ts")): rows[t[0]] = t
def info(name):
    src = open(os.path.join(H, name, "bench.ts")).read()
    pk = []
    for m in re.finditer(r'from "([^".][^"]*)"', src):
        p = m.group(1).split("/"); p = "/".join(p[:2]) if p[0].startswith("@") else p[0]
        if p in ver and p not in pk: pk.append(p)
    head = " ".join(l[2:].strip() for l in src.split("\n") if l.startswith("//"))[:2000]
    head = re.sub(r"^[^:]*: ", "", head, count=1)
    m = re.match(r"(.*?[^.(]\.)(?= [A-Z(]|$)", head)
    return ", ".join("%s %s" % (p, ver[p]) for p in pk), (m.group(1) if m else head).rstrip(".")
print("| workload | packages | what it does | v2 ms | Node ms | Bun ms | v2/Node | v2/Bun |")
print("|---|---|---|--:|--:|--:|--:|--:|")
for n in sorted(rows):
    t = rows[n]; pk, what = info(n)
    print("| %s | %s | %s | %s | %s | %s | %s | %s |" % (n, pk, what, t[1], t[2], t[3], t[4], t[5]))
import math
num = lambda v: [float(x) for x in v if x.replace(".", "").isdigit()]
a = num(t[4] for t in rows.values()); b = num(t[5] for t in rows.values())
g = lambda v: math.exp(sum(map(math.log, v)) / len(v))
nb = sum(1 for t in rows.values() if t[3] == "DIFF")
print("\n%d workloads; geomean v2/Node %.2f (%d slower than Node), v2/Bun %.2f (%d slower than Bun); Node %d ms and v2 %d ms in total.%s"
      % (len(rows), g(a), sum(x > 1 for x in a), g(b), sum(x > 1 for x in b), sum(int(t[2]) for t in rows.values()), sum(int(t[1]) for t in rows.values()),
         " Bun column DIFF: Bun's output is not Node's (%d); v2's is." % nb if nb else ""))
