#!/usr/bin/env python3
"""A size measurement, not a working program (REPORT-v2size §3): rewrite the exception checks after a value-returning call
     vN = f(...);  if (__builtin_expect(tsn2_pend, 0)) ...   ->   if (__builtin_expect(vN == MARK, 0)) ...
in every unit of a split dir (in place), as if runtime calls returned a reserved TsnV when they throw. MARK (argv[2]) is the
C text of the reserved value (0: test %rax; TSN2_EXC: a 64-bit constant). Prints how many checks were rewritten."""
import glob, re, sys
D = sys.argv[1]; MARK = sys.argv[2] if len(sys.argv) > 2 else "0"
asg = re.compile(r"^\s*(v\d+) = [A-Za-z_]\w*\(.*\);\s*$")
n = tot = 0
for p in glob.glob(D + "/*.c"):
    if p.endswith("/main.c"): continue
    L = open(p, errors="replace").read().split("\n"); ch = False
    for i in range(1, len(L)):
        if "if (__builtin_expect(tsn2_pend, 0))" in L[i]:
            tot += 1
            m = asg.match(L[i - 1])
            if m:
                L[i] = L[i].replace("__builtin_expect(tsn2_pend, 0)", "__builtin_expect(%s == (TsnV)%s, 0)" % (m[1], MARK), 1); n += 1; ch = True
    if ch: open(p, "w").write("\n".join(L))
print("exception checks rewritten: %d of %d" % (n, tot))
