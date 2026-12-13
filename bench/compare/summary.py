#!/usr/bin/env python3
"""Compact summary of results JSON for docs/EVIDENCE-public.md: per group, the geometric mean time ratio of each contender
against Node and against tsn-gc, win/loss counts of tsn-gc against each contender, and the workloads tsn-gc loses.

  summary.py results/final.json [more.json ...]
"""
import math, sys

sys.path.insert(0, __import__("os").path.dirname(__file__))
from report import ORDER, load, med  # noqa: E402

GROUPS = ["algo", "lib", "sys", "startup"]


def gm(xs):
    xs = [x for x in xs if x]
    return math.exp(sum(map(math.log, xs)) / len(xs)) if xs else None


def main():
    d = load(sys.argv[1:])
    W = d["workloads"]
    cs = [c for c in ORDER if c in d["meta"]["contenders"]]
    for g in GROUPS:
        ws = {k: v for k, v in W.items() if v.get("group") == g and not v.get("error")}
        if not ws: continue
        print("### %s (%d workloads)\n" % (g, len(ws)))
        print("| contender | runs correctly | geomean time vs Node | geomean time vs tsn-gc (both ok) | tsn-gc faster / slower | median peak RSS vs tsn-gc |")
        print("|---|---|---|---|---|---|")
        for c in cs:
            okc = [k for k, v in ws.items() if v["results"].get(c, {}).get("status", "ok") == "ok" and v["results"].get(c, {}).get("wall_s")]
            vn = [med(ws[k]["results"][c]) / med(ws[k]["results"]["node"]) for k in okc if med(ws[k]["results"].get("node", {}))]
            both = [k for k in okc if med(ws[k]["results"].get("tsn-gc", {}))]
            vt = [med(ws[k]["results"][c]) / med(ws[k]["results"]["tsn-gc"]) for k in both]
            faster = sum(1 for k in both if med(ws[k]["results"]["tsn-gc"]) < med(ws[k]["results"][c]))
            rss = [med(ws[k]["results"][c], "rss_mb") / med(ws[k]["results"]["tsn-gc"], "rss_mb") for k in both
                   if med(ws[k]["results"][c], "rss_mb") and med(ws[k]["results"]["tsn-gc"], "rss_mb")]
            rss.sort()
            print("| %s | %d / %d | %s | %s | %s | %s |" % (
                c, len(okc), len(ws), "%.2f×" % gm(vn) if vn else "–", "%.2f×" % gm(vt) if vt and c != "tsn-gc" else "–",
                "%d / %d" % (faster, len(both) - faster) if c != "tsn-gc" and both else "–",
                "%.2f×" % rss[len(rss) // 2] if rss and c != "tsn-gc" else "–"))
        print()
        losses = []
        for k, v in sorted(ws.items()):
            t = med(v["results"].get("tsn-gc", {}))
            if not t: continue
            best = min(((med(v["results"][c]), c) for c in cs if c not in ("tsn-gc", "tsn-malloc") and med(v["results"].get(c, {}))), default=None)
            if best and best[0] < t:
                losses.append("%s: tsn-gc %.0f ms, fastest %s %.0f ms (%.2f×)" % (v.get("title", k), t * 1000, best[1], best[0] * 1000, t / best[0]))
        if losses:
            print("Workloads where some contender beats tsn-gc: " + "; ".join(losses) + ".\n")


if __name__ == "__main__":
    main()
