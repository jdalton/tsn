#!/usr/bin/env python3
"""Compare fresh process and repeated workload latency on pinned TypeScript sources."""
import argparse
import concurrent.futures
import hashlib
import itertools
import json
import math
import os
from pathlib import Path
import platform
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parent
ENGINES = {"node": ["node", "driver.mjs"], "bun": ["bun", "driver.mjs"], "tsn": ["./native"]}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def source(spec):
    repo, rev, path, sha, cache, offline = spec
    if not (re.fullmatch(r"[\w.-]+/[\w.-]+", repo) and re.fullmatch("[0-9a-f]{40}", rev)
            and re.fullmatch(r"[\w./-]+", path) and not Path(path).is_absolute()
            and ".." not in Path(path).parts and re.fullmatch("[0-9a-f]{64}", sha)):
        raise ValueError(f"Bad source pin for {repo} {path}")
    blob = cache / sha
    if not blob.exists():
        if offline:
            raise FileNotFoundError(f"Missing cached file {repo}/{path}")
        url = f"https://raw.githubusercontent.com/{repo}/{rev}/{path}"
        with urllib.request.urlopen(url, timeout=40) as response:
            data = response.read()
        if digest(data) != sha:
            raise ValueError(f"Source mismatch downloading {url}")
        with tempfile.NamedTemporaryFile(dir=cache, delete=False) as tmp:
            tmp.write(data)
        os.replace(tmp.name, blob)
    if digest(blob.read_bytes()) != sha:
        raise ValueError(f"Corrupt cache for {repo}/{path}")


def prepare(work, cases, args):
    args.cache.mkdir(parents=True, exist_ok=True)
    jobs = [(s["repo"], s["commit"], p, h, args.cache, args.offline)
            for s in cases.values() for p, h in s["files"].items()]
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        list(pool.map(source, jobs))
    for name, spec in cases.items():
        dest = work / name
        dest.mkdir()
        shutil.copyfile(ROOT / "driver.ts", dest / "driver.ts")
        shutil.copyfile(ROOT / name / "case.ts", dest / "case.ts")
        if (ROOT / name / "tsconfig.json").is_file():
            shutil.copyfile(ROOT / name / "tsconfig.json", dest / "tsconfig.json")
        for path, sha in spec["files"].items():
            file = dest / "upstream" / path
            file.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(args.cache / sha, file)
        print("SOURCE", name, spec["repo"], spec["commit"], len(spec["files"]),
              digest((dest / "case.ts").read_bytes()), flush=True)


def build(directory):
    env = dict(os.environ, V2_RTPGO="0", TSN_NO_TELEMETRY="1", TSN_CACHE_DIR=str(directory / "cache"))
    env.pop("TSN_NO_TYPECHECK", None)
    for cmd in (["bun", "build", "driver.ts", "--target=node", "--format=esm", "--outfile=driver.mjs"],
                ["tsn", "build", "--release", "--no-cache", "driver.ts", "-o", "native"]):
        try:
            subprocess.run(cmd, cwd=directory, env=env, check=True, capture_output=True, timeout=240)
        except subprocess.CalledProcessError as exc:
            err = (exc.stderr or exc.stdout).decode(errors="replace").strip()
            return f"{cmd[0]} build failed ({exc.returncode}) {err[:700]}"
        except subprocess.TimeoutExpired:
            return f"{cmd[0]} build timed out"
    return None


def invoke(directory, engine, expected, series=False):
    cmd = ENGINES[engine] + (["series"] if series else [])
    start = time.perf_counter_ns()
    proc = subprocess.run(cmd, cwd=directory, capture_output=True, timeout=45)
    wall_ms = (time.perf_counter_ns() - start) / 1e6
    if proc.returncode:
        raise ValueError(f"{engine} exited {proc.returncode} {proc.stderr[:300]!r}")
    if not series:
        if proc.stdout != (expected + "\n").encode():
            raise ValueError(f"{engine} output mismatch {proc.stdout[:120]!r}")
        return wall_ms
    rows = proc.stdout.decode().splitlines()
    if len(rows) != 7:
        raise ValueError(f"{engine} wrong series length {len(rows)}")
    times = []
    for row in rows:
        result, _, ms = row.partition("\t")
        if result != expected or not math.isfinite(float(ms)) or float(ms) <= 0:
            raise ValueError(f"{engine} invalid series row {row[:120]!r}")
        times.append(float(ms))
    return times


def measure(directory, expected):
    for engine in ENGINES:
        invoke(directory, engine, expected)
    print("MATCH", directory.name, expected, flush=True)
    fresh = {e: [] for e in ENGINES}
    series = {e: [] for e in ENGINES}
    # All six orders, so each engine runs twice in each position.
    for order in itertools.permutations(ENGINES):
        for e in order:
            fresh[e].append(invoke(directory, e, expected))
    for i in range(3):
        order = list(ENGINES)
        for e in order[i:] + order[:i]:
            series[e].append(invoke(directory, e, expected, True))
    print("SAMPLES", directory.name, json.dumps({"fresh": fresh, "series": series}), flush=True)
    for label, data in [("fresh", fresh), ("warm", {e: [t for row in series[e] for t in row[2:]] for e in ENGINES})]:
        med = {e: statistics.median(data[e]) for e in ENGINES}
        print(f"MEDIAN {directory.name} {label} " + " ".join(f"{e}={med[e]:.3f}" for e in ENGINES)
              + f" tsn/node={med['tsn']/med['node']:.4f} tsn/bun={med['tsn']/med['bun']:.4f}", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=Path.home() / ".cache/tsn-workloads")
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--fetch-only", action="store_true")
    parser.add_argument("--jobs", type=int, default=2, help="parallel builds, never parallel timings")
    parser.add_argument("names", nargs="*")
    args = parser.parse_args()
    cases = {p.parent.name: json.loads(p.read_text()) for p in sorted(ROOT.glob("*/source.json"))}
    if args.names:
        unknown = set(args.names).difference(cases)
        if unknown:
            parser.error(f"unknown workloads {sorted(unknown)}")
        cases = {n: cases[n] for n in args.names}
    if not cases or args.jobs < 1:
        parser.error("need at least one case and one job")
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        prepare(work, cases, args)
        if args.fetch_only:
            return 0
        print("HOST", platform.system(), platform.machine(), "driver", digest((ROOT / "driver.ts").read_bytes()))
        for e in ENGINES:
            print("VERSION", e, subprocess.check_output([e, "--version"], text=True).strip())
        print("BUILD C -O2 V2_RTPGO=0", flush=True)
        with concurrent.futures.ThreadPoolExecutor(args.jobs) as pool:
            problems = list(pool.map(build, [work / n for n in cases]))
        if hasattr(os, "sched_getaffinity"):
            core = min(os.sched_getaffinity(0))
            os.sched_setaffinity(0, {core})
            print("CPU", core, flush=True)
        failed = 0
        for (name, spec), problem in zip(cases.items(), problems):
            if not problem:
                try:
                    measure(work / name, spec["expected"])
                except (ValueError, OSError, subprocess.SubprocessError) as exc:
                    problem = str(exc)
            if problem:
                print("FAIL", name, problem, flush=True)
                failed += 1
        print("TOTAL", len(cases), "matched", len(cases) - failed, "failed", failed)
        return int(failed != 0)


if __name__ == "__main__":
    sys.exit(main())
