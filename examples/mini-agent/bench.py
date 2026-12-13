#!/usr/bin/env python3
# Measure mini-agent: time to first character, total time to run one scenario, and peak resident memory (RSS).
#   python3 bench.py <runs> <name>=<command> [<name>=<command> ...]
# The env vars MINI_BASE_URL / MINI_API_KEY point at the fake server (mock-server.mjs). Each command runs the two scenarios "-p hello" and "-p task",
# interleaved (to reduce the effect of machine-load changes), and prints each metric's min / median.
import os, resource, shlex, statistics, subprocess, sys, tempfile, time

def once(cmd, prompt):
    d = tempfile.mkdtemp()
    t0 = time.perf_counter()
    p = subprocess.Popen(cmd + ["-p", prompt], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, cwd=d)
    first = p.stdout.read(1)
    t1 = time.perf_counter()
    p.stdout.read()
    _, status, ru = os.wait4(p.pid, 0)
    t2 = time.perf_counter()
    p.stdout.close()
    if not first or status != 0:
        raise SystemExit(f"{cmd} -p {prompt}: 没有输出或退出码不是 0")
    return (t1 - t0) * 1000, (t2 - t0) * 1000, ru.ru_maxrss / 1024

def main():
    n = int(sys.argv[1])
    progs = [(a.split("=", 1)[0], shlex.split(a.split("=", 1)[1])) for a in sys.argv[2:]]
    res = {(name, s): [] for name, _ in progs for s in ("hello", "task")}
    for name, cmd in progs:  # warm-up (page cache)
        once(cmd, "hello")
    for _ in range(n):
        for name, cmd in progs:
            for s in ("hello", "task"):
                res[(name, s)].append(once(cmd, s))
    print(f"| 程序 | 场景 | 第一个字（ms，最小 / 中位） | 跑完（ms，最小 / 中位） | 最大 RSS（MB，中位） |")
    print("|---|---|---|---|---|")
    for (name, s), rs in res.items():
        f = [r[0] for r in rs]; t = [r[1] for r in rs]; m = [r[2] for r in rs]
        print(f"| {name} | {s} | {min(f):.1f} / {statistics.median(f):.1f} | {min(t):.1f} / {statistics.median(t):.1f} | {statistics.median(m):.1f} |")

main()
