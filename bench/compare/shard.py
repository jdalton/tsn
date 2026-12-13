#!/usr/bin/env python3
"""Sharding of the comparison run over several benchmark machines of the same spec (bench/compare/run-sharded.sh).

The unit of sharding is the workload: every contender of one workload runs on the same machine (interleaved, as in a single-
machine run), so every ratio (tsn-gc / Node, Bun compile / Node, ...) still compares runs on one machine. Different workloads
may come from different machines; the machines have identical specs (16 vCPU AMD EPYC family 25 model 17, 32 GiB,
same template), and the toolchains on them are byte-identical copies (docs/REPORT-benchshard.md).

  shard.py plan <manifest.json> <machine,machine,...> [--costs F] [--runs N]   print the plan as JSON: {"machines": [...], "shards": [[ids]...],
                                                                     "est_s": [...]}: each workload stays on last round's machine
                                                                     (sticky, see plan()), new ones go longest-first to the least
                                                                     loaded machine; cost = seconds of verify + timing (F =
                                                                     results/shard-costs.json or $TSN_SHARD_COSTS, updated by merge)
  shard.py calibrate <ref.json,...> <cand.json,...>                 is a new machine interchangeable with the reference (tsn-bench-big)?
                                                                     contender / Node ratios of tsn-gc, tsn-malloc, Bun compile on the
                                                                     same workloads; PASS when every pair is within 5% (exit 1: FAIL)
  shard.py merge <label> <plan.json> <part.json>...                  one results/<label>.json from the parts (one per machine):
                                                                     meta.machine lists the machines, meta.shards what ran where,
                                                                     every workload gets "machine"; updates shard-costs.json
"""
import json, os, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
# TSN_SHARD_COSTS: where the costs live (tools/releasebar_job.py keeps them next to its state, outside the checkout it resets);
# the checked-in file is the seed
SEED = os.path.join(HERE, "results/shard-costs.json")
COSTS = os.environ.get("TSN_SHARD_COSTS") or SEED
DEFAULT_COST = 60.0          # a workload never seen before


def load_costs(path=COSTS):
    for p in (path, SEED):
        try:
            return json.load(open(p))
        except (OSError, ValueError):
            pass
    return {}


def cost(costs, wid, runs):
    """Seconds of verify + timing for `runs` timed runs. A cost entry is [seconds, runs it was measured with]: everything but
    HTTP scales with warm-up + verify + runs (HTTP has its own run count)."""
    c = costs.get(wid)
    if c is None:
        return DEFAULT_COST
    s, n = (c, 5) if isinstance(c, (int, float)) else c
    return float(s) if wid.startswith("http-") else float(s) * (runs + 2) / (n + 2)


def lpt(ids, machines, costs, runs, shards=None, load=None):
    """Longest processing time first: each workload (largest first) goes to the machine with the least work so far."""
    load = load or [0.0] * len(machines)
    shards = shards or [[] for _ in machines]
    for wid in sorted(ids, key=lambda w: (-cost(costs, w, runs), w)):
        i = min(range(len(machines)), key=lambda j: (load[j], j))
        shards[i].append(wid); load[i] += cost(costs, wid, runs)
    return shards, load


STICKY_SLACK = 1.12      # keep last round's assignment while the busiest machine has at most 12% more than the average


def plan(ids, machines, costs, runs=5):
    """Sticky plan: a workload stays on the machine it ran on last time (costs["_assign"]), because machines of one spec still differ
    by up to ~10-30% on some (workload, contender) ratios (docs/REPORT-benchshard.md): moving a workload would show up as a jump in
    its trend. New workloads go to the least loaded machine. Only when the kept assignment is out of balance by more than
    STICKY_SLACK (or names other machines) is everything re-planned longest-first; the plan then says "replanned"."""
    assign = costs.get("_assign", {})
    shards = [[] for _ in machines]; load = [0.0] * len(machines)
    rest = []
    for wid in ids:
        m = assign.get(wid)
        if m in machines:
            i = machines.index(m); shards[i].append(wid); load[i] += cost(costs, wid, runs)
        else:
            rest.append(wid)
    shards, load = lpt(rest, machines, costs, runs, shards, load)
    replanned = False
    if not assign or max(load) > STICKY_SLACK * (sum(load) / len(load)):
        shards, load = lpt(ids, machines, costs, runs)
        replanned = bool(assign)
    return {"machines": machines, "shards": shards, "est_s": [round(x) for x in load], "sticky": bool(assign) and not replanned,
            "replanned": replanned}


def parse_t(s):
    return time.mktime(time.strptime(s, "%Y-%m-%dT%H:%M:%SZ")) if s else None


def merge(label, plan_, parts):
    out = None
    shards = []
    for i, p in enumerate(parts):
        d = json.load(open(p))
        m = d["meta"]
        mach = plan_["machines"][i] if i < len(plan_["machines"]) else "?"
        for wid, v in d["workloads"].items():
            v["machine"] = mach
        want = set(plan_["shards"][i]) if i < len(plan_["shards"]) else set()
        missing = sorted(want - set(d["workloads"]))
        shards.append({"machine": mach, "workloads": sorted(d["workloads"]), "missing": missing, "started": m.get("started"),
                       "finished": m.get("finished"), "build_s": m.get("build_s"), "versions": m.get("versions")})
        if out is None:
            out = {"meta": dict(m), "workloads": {}}
        out["workloads"].update(d["workloads"])
        for c in m.get("contenders", []):
            if c not in out["meta"]["contenders"]: out["meta"]["contenders"].append(c)
    m = out["meta"]
    st = [s["started"] for s in shards if s["started"]]
    fi = [s["finished"] for s in shards if s["finished"]]
    m["started"] = min(st) if st else None
    m["finished"] = max(fi) if len(fi) == len(shards) and fi else None
    if m["started"] and m["finished"]:
        m["elapsed_s"] = round(parse_t(m["finished"]) - parse_t(m["started"]))
    m["machine"] = ", ".join(plan_["machines"]) + " (sharded by workload)"
    m["shards"] = [{k: v for k, v in s.items() if k != "versions"} for s in shards]
    vs = {s["versions"] for s in shards if s["versions"]}
    # the tool versions are printed per machine by setup.sh; the kernel / cpu lines are the only ones allowed to differ
    strip = lambda v: "\n".join(l for l in v.splitlines() if not l.startswith(("kernel ", "cpu ")))
    m["versions_identical"] = len({strip(v) for v in vs}) <= 1
    if not m["versions_identical"]:
        m["versions"] = "\n".join("== %s\n%s" % (s["machine"], s["versions"]) for s in shards if s["versions"])
    m.pop("build_s", None)
    m["label"] = label
    # the cost of each workload for the next plan: its verify + timing seconds in this run
    costs = load_costs()
    assign = costs.setdefault("_assign", {})
    for wid, v in out["workloads"].items():
        if v.get("elapsed_s") is not None:
            costs[wid] = [v["elapsed_s"], m.get("runs", 5)]
        assign[wid] = v["machine"]
    costs["_assign"] = dict(sorted(assign.items()))
    json.dump(dict(sorted(costs.items())), open(COSTS, "w"), indent=1)
    return out


CAL_CONTENDERS = ("tsn-gc", "tsn-malloc", "bun-aot")   # Bun/Deno/Go ratios are noisier run to run (up to 8% on one machine)
CAL_MAX = 5.0                                         # % : a machine within this of the reference on every pair passes


def calibrate(ref_paths, cand_paths):
    """Is a candidate machine interchangeable with the reference one? Mean (over the files given) of each workload's contender / Node
    ratio, compared pair by pair for CAL_CONTENDERS. Same-machine repeats differ by ~1-2% (median), at most ~4% on these contenders."""
    def means(paths):
        acc = {}
        for p in paths:
            for wid, w in json.load(open(p))["workloads"].items():
                R = w.get("results", {}); n = (R.get("node") or {}).get("wall_s")
                for c in CAL_CONTENDERS:
                    t = (R.get(c) or {}).get("wall_s")
                    if R.get(c, {}).get("status", "ok") == "ok" and isinstance(t, dict) and isinstance(n, dict):
                        acc.setdefault((wid, c), []).append(t["median"] / n["median"])
        return {k: sum(v) / len(v) for k, v in acc.items()}
    r, c = means(ref_paths), means(cand_paths)
    rows = [(k, r[k], c[k], (c[k] / r[k] - 1) * 100) for k in sorted(set(r) & set(c))]
    return rows, bool(rows) and max(abs(x[3]) for x in rows) <= CAL_MAX


def main():
    a = sys.argv[1:]
    if len(a) >= 3 and a[0] == "calibrate":
        rows, ok = calibrate(a[1].split(","), a[2].split(","))
        for (wid, c), x, y, d in rows:
            print("%-20s %-10s ref %.3f  candidate %.3f  %+5.1f%%" % (wid, c, x, y, d))
        print("PASS" if ok else "FAIL", "(every pair within %.0f%%)" % CAL_MAX)
        sys.exit(0 if ok else 1)
    if len(a) >= 3 and a[0] == "plan":
        costs_path = a[a.index("--costs") + 1] if "--costs" in a else COSTS
        runs = int(a[a.index("--runs") + 1]) if "--runs" in a else 5
        ids = [w["id"] for w in json.load(open(a[1]))["workloads"]]
        print(json.dumps(plan(ids, a[2].split(","), load_costs(costs_path), runs), indent=1))
    elif len(a) >= 4 and a[0] == "merge":
        out = merge(a[1], json.load(open(a[2])), a[3:])
        json.dump(out, sys.stdout, indent=1)
        miss = [w for s in out["meta"]["shards"] for w in s["missing"]]
        if miss:
            sys.stderr.write("shard.py merge: no result for %s\n" % ", ".join(miss))
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
