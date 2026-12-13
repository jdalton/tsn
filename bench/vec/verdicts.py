#!/usr/bin/env python3
# verdicts.py <kernel> <O2|O3>: gcc's vectorizer verdict for every loop of the kernel's C function(s).
# Uses <k>/out.c; compiles a copy where the kernel functions are noinline (so the messages point at out.c, not at
# the callers they were inlined into). Kernel = f_<name>/fi_<name> from <k>/kfn, or "@p": the closure lambda
# holding the hot loop (the method p of fflate's CRCV objects).
import re, subprocess, sys, os
k, opt = sys.argv[1], sys.argv[2]
tsn = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
src = open(f"{k}/out.c").read().split("\n")
name = open(f"{k}/kfn").read().strip()
fns = []
for i, l in enumerate(src):
    m = re.match(r"^static (inline )?.*?\b(\w+)\(.*\) \{$", l)
    if not m: continue
    f = m.group(2)
    if name == "@p":
        if f.startswith("lam_") and any("for (" in src[j] for j in range(i, min(i + 30, len(src)))) and "C_Uint8Array" in l: fns.append(i)
    elif f in (f"f_{name}", f"fi_{name}") or re.match(rf"^fi?\d*_{name}$", f): fns.append(i)
ranges = []
for s in fns:
    e = next(j for j in range(s + 1, len(src)) if src[j].startswith("static ") or src[j].startswith("int main")) - 1
    src[s] = re.sub(r"^static (inline )?", "static __attribute__((noinline)) ", src[s])
    ranges.append((s + 1, e + 1))
open(f"{k}/out_ni.c", "w").write("\n".join(src))
flags = ["-O2"] if opt == "O2" else ["-O3", "-march=x86-64-v3"]
subprocess.run(["gcc", *flags, "-w", "-fno-strict-aliasing", "-ffp-contract=off", "-I", f"{tsn}/rt", "-c", f"{k}/out_ni.c",
                "-o", "/dev/null", f"-fopt-info-vec-all={k}/vni-{opt}.txt"], check=True)
# gcc prints a function's loop messages, then "vectorized N loops in function." at the function's line.
starts = {a: (a, b) for a, b in ranges}
block = []
out = {}
for l in open(f"{k}/vni-{opt}.txt"):
    l = l.strip()
    m = re.match(r"(?:.*/)?([\w.]+):(\d+):\d+: (.*)", l)
    if not m: continue
    f, ln, msg = m.group(1), int(m.group(2)), m.group(3)
    mm = re.match(r"note: vectorized (\d+) loops in function", msg)
    if mm:
        if f == "out_ni.c" and ln in starts: out[ln] = (mm.group(1), block)
        block = []
        continue
    if "loop vectorized" in msg or "not vectorized:" in msg:
        where = f"out.c:{ln}" if f == "out_ni.c" else f"{f}:{ln}"
        why = "VECTORIZED " + msg.split("optimized: ")[-1] if "loop vectorized" in msg else msg.split("not vectorized: ")[-1]
        if (where, why) not in block: block.append((where, why))
for a, b in ranges:
    n, bl = out.get(a, ("?", []))
    fname = re.search(r'(\w+)\(', src[a-1]).group(1)
    print(f"{k} {opt}: function out.c:{a}-{b} {fname}: {n} loops vectorized")
    for where, why in bl:
        txt = src[int(where.split(':')[1]) - 1].strip()[:80] if where.startswith("out.c") else "(inlined runtime helper)"
        print(f"   {where}: {why}   | {txt}")
