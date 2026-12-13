#!/usr/bin/env python3
"""在远程机器上跑一个对象的全部变体。用法：python3 runner.py <对象目录> [次数=7] [只跑这些变体,逗号分隔]
对象目录里的 variants.txt（或环境变量 VARIANTS 指定的文件）每行：名字 | 构建命令 | 运行命令（# 开头是注释）。构建在对象目录里执行，$RT 是运行时头文件目录。
计时：程序在 stderr 打了 `ms <数>` 就用它（程序自己量的那段），否则用进程墙钟。取最小值。
输出：stdout 和第一行变体（基线）逐字节比。"""
import os, re, subprocess, sys, time
d = os.path.abspath(sys.argv[1]); runs = int(sys.argv[2]) if len(sys.argv) > 2 else 7
only = set(sys.argv[3].split(',')) if len(sys.argv) > 3 and sys.argv[3] else None
root = os.path.dirname(os.path.abspath(__file__))
env = dict(os.environ, RT=os.path.join(root, 'rt'), GOFLAGS='', CGO_ENABLED='0', GOCACHE=os.path.join(root, '.gocache'))
rows = []
for line in open(os.path.join(d, os.environ.get('VARIANTS', 'variants.txt'))):
    line = line.strip()
    if not line or line.startswith('#'): continue
    name, build, run = [x.strip() for x in line.split('|')]
    rows.append((name, build, run))
ref = None
print(f"{'变体':<22} {'ms':>9} {'墙钟ms':>9}  输出一致")
for i, (name, build, run) in enumerate(rows):
    if only and name not in only and i != 0: continue
    if build and build != '-':
        b = subprocess.run(build, shell=True, cwd=d, env=env, capture_output=True, text=True)
        if b.returncode != 0:
            print(f"{name:<22} 构建失败: {b.stderr.strip()[:300]}", flush=True); continue
    best = bestw = None; out = None; ok = True
    for _ in range(runs):
        t0 = time.perf_counter()
        p = subprocess.run(run, shell=True, cwd=d, env=env, capture_output=True)
        w = (time.perf_counter() - t0) * 1000
        if p.returncode != 0:
            print(f"{name:<22} 运行失败 rc={p.returncode}: {p.stderr.decode(errors='replace')[:300]}", flush=True); ok = False; break
        m = re.findall(rb'^ms ([0-9.]+)$', p.stderr, re.M)
        t = sum(float(x) for x in m) if m else w
        best = t if best is None else min(best, t); bestw = w if bestw is None else min(bestw, w)
        out = p.stdout
    if not ok: continue
    if ref is None: ref = out
    same = '是' if out == ref else '否 ' + repr(out[:120])
    print(f"{name:<22} {best:9.1f} {bestw:9.1f}  {same}", flush=True)
