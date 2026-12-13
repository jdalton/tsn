#!/usr/bin/env python3
"""远程机器上跑：cases/<名字>/ 下的 out.c 分别配 rtA/、rtB/ 编（gcc -O2），连同 Node（cases/<名字>/node.sh）各跑 N 次，
交替着跑，取最快的一次（毫秒，整个进程的墙钟时间）。用法：python3 ab.py [次数，默认 9]。由 ab.sh 打包上传。"""
import os, subprocess, sys, time
runs = int(sys.argv[1]) if len(sys.argv) > 1 else 9
root = os.path.dirname(os.path.abspath(__file__))
def t(argv, cwd):
    t0 = time.perf_counter(); p = subprocess.run(argv, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    return (time.perf_counter() - t0) * 1000, p.returncode, p.stdout
print("| 用例 | A | B | Node | B/A | B/Node | 输出一致 |\n|---|---|---|---|---|---|---|")
for name in sorted(os.listdir(os.path.join(root, "cases"))):
    d = os.path.join(root, "cases", name); progs = {}
    for k in ("A", "B"):
        if os.path.exists(os.path.join(d, "prog" + k)):  # Built locally (the version wired to the garbage collector, see ab.sh)
            progs[k] = ["./prog" + k]
        elif os.path.exists(os.path.join(d, "out.c")):
            r = subprocess.run(f"gcc -O2 -w -fno-strict-aliasing -ffp-contract=off -I{root}/rt{k} out.c -o prog{k} -lm", shell=True, cwd=d, capture_output=True, text=True)
            if r.returncode == 0: progs[k] = ["./prog" + k]
            else: print(name, k, "编译失败", r.stderr[:300])
    if os.path.exists(os.path.join(d, "node.sh")): progs["Node"] = ["bash", "node.sh"]
    best = {k: None for k in progs}; outs = {}
    for _ in range(runs):
        for k, argv in progs.items():
            ms, rc, out = t(argv, d)
            if rc != 0: ms = float("nan")
            outs[k] = out
            if best[k] is None or ms < best[k]: best[k] = ms
    f = lambda x: "—" if x is None else f"{x:.1f}"
    a, b, n = best.get("A"), best.get("B"), best.get("Node")
    same = len(set(outs.values())) <= 1
    print(f"| {name} | {f(a)} | {f(b)} | {f(n)} | {f(b / a if a and b else None)} | {f(b / n if n and b else None)} | {'是' if same else '否'} |", flush=True)
