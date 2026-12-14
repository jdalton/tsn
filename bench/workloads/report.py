#!/usr/bin/env python3
"""Check the recorded run against the case manifests and recompute both tables."""
import hashlib
import json
import math
from pathlib import Path
from statistics import median
import sys

ROOT = Path(__file__).resolve().parent


def require(cond, msg):
    if not cond:
        raise ValueError(msg)


def read(path):
    specs = {p.parent.name: json.loads(p.read_bytes()) for p in ROOT.glob("*/source.json")}
    runs = {}
    seen = set()
    matches = set()
    totals = {}
    driver = hashlib.sha256((ROOT / "driver.ts").read_bytes()).hexdigest()
    lines = path.read_text().splitlines()
    require(any(line.endswith(f"driver {driver}") for line in lines), "driver changed")
    for line in lines:
        if line.startswith("FAIL "):
            raise ValueError(line)
        if line.startswith("SOURCE "):
            _, name, repo, commit, n, sha = line.split()
            spec = specs[name]
            case = hashlib.sha256((ROOT / name / "case.ts").read_bytes()).hexdigest()
            require((repo, commit, int(n), sha) ==
                    (spec["repo"], spec["commit"], len(spec["files"]), case), f"input drift {name}")
            require(name not in seen, f"duplicate source {name}")
            seen.add(name)
        if line.startswith("MATCH "):
            _, name, result = line.split(maxsplit=2)
            require(result == specs[name]["expected"] and name not in matches, f"bad result {name}")
            matches.add(name)
        if line.startswith("SAMPLES "):
            _, name, data = line.split(maxsplit=2)
            require(name not in runs, f"duplicate samples {name}")
            sample = json.loads(data)
            runs[name] = {"fresh": [], "warm": []}
            for engine in ("tsn", "node", "bun"):
                fresh = sample["fresh"][engine]
                series = sample["series"][engine]
                require(len(fresh) == 6 and len(series) == 3 and all(len(r) == 7 for r in series),
                        f"incomplete {engine} samples for {name}")
                require(all(t > 0 and math.isfinite(t) for r in [fresh, *series] for t in r),
                        f"bad timings for {engine} {name}")
                runs[name]["fresh"].append(median(fresh))
                runs[name]["warm"].append(median(t for row in series for t in row[2:]))
        if line.startswith("MEDIAN "):
            _, name, mode, *fields = line.split()
            require((name, mode) not in totals, f"duplicate median {name} {mode}")
            totals[name, mode] = dict(s.split("=") for s in fields)
    require(seen == matches == runs.keys() == specs.keys(), "missing or unknown case")
    require(len(totals) == 2 * len(runs) and f"TOTAL {len(runs)} matched {len(runs)} failed 0" in lines,
            "incomplete run")
    for (name, mode), fields in totals.items():
        t, n, b = runs[name][mode]
        require(fields == {"tsn": f"{t:.3f}", "node": f"{n:.3f}", "bun": f"{b:.3f}",
                           "tsn/node": f"{t/n:.4f}", "tsn/bun": f"{t/b:.4f}"}, f"bad median {name}")
    return runs


if __name__ == "__main__":
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "results/workloads-2026-12-14-v041.txt"
    rows = read(path)
    for mode in ("fresh", "warm"):
        print(f"### {mode.capitalize()} (ms)\n")
        print("| Workload | tsn | Node | Bun | tsn/Node | tsn/Bun |")
        print("|---|---:|---:|---:|---:|---:|")
        for name, row in rows.items():
            t, n, b = row[mode]
            print(f"| [{name}]({name}/case.ts) | {t:.2f} | {n:.2f} | {b:.2f} | {t/n:.2f} | {t/b:.2f} |")
        print()
