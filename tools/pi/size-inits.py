#!/usr/bin/env python3
"""Module initializers' share of a split build (REPORT-v2size §4): size-inits.py <split dir with prog>
Module init functions are the units with section .text.hot.tsn2_init.<id> (emit_c_split.rs INIT_SEC); their symbols' bytes from nm."""
import collections, glob, re, subprocess, sys
D = sys.argv[1]
ids, cold = set(), set()
for p in glob.glob(D + "/*.c"):
    t = open(p, errors="replace").read()
    ids.update(re.findall(r'section\("\.text\.hot\.tsn2_init\.([0-9a-f]{16})"\)', t))
    cold.update(re.findall(r'TSN2_ONCE [^\n]*?\b[fe]_([0-9a-f]{16})\(', t))
tot = collections.Counter(); text = 0
for l in subprocess.run(["nm", "-S", "--defined-only", D + "/prog"], capture_output=True, text=True).stdout.splitlines():
    f = l.split()
    if len(f) != 4 or f[2] not in "tTwW": continue
    n = int(f[1], 16); text += n
    m = re.match(r"^[ferc]_([0-9a-f]{16})", f[3])
    if not m: continue
    if m[1] in ids: tot["init (once, ONCE=%s)" % ("cold" if m[1] in cold else "not cold")] += n
    else: tot["other program functions"] += n
print("init functions: %d (cold %d); text symbols %.2f MB" % (len(ids), len(ids & cold), text / 1e6))
for k, n in tot.most_common(): print("  %8.2f MB  %s" % (n / 1e6, k))
