#!/usr/bin/env python3
"""v2-gap-fold.py — fold `perf script` output into counted stacks (runs on the bench machine; tools/v2-gap.sh calls it).
  v2-gap-fold.py <perf script text> <exe or -> <out>
Each output line: `<thread>\t<count>\t<leaf frame>;<caller>;...` with thread `main` (tid == pid) or `bg:<comm>`.
Frames of <exe> are expanded with addr2line -i: every inlined function becomes its own frame, innermost first, written
`<function>@<file>` (file without directory, so `tsn2_getm@tsn2_obj.h`, `f_0123...@v2p.c`), inlined ones marked `~` in front; frames of the program's own C carry
their line (`f_0123...@v2.c:4567`: where the sample's inlined chain sits). Other frames are `<symbol>@<dso>`
(dso basename; perf's JIT map frames come as `JS:*name file:line@JIT`). Kernel frames are kept as `<sym>@[k]`.
Return addresses (all frames but the leaf) are looked up at address - 1 so a call's inline context is the caller's."""
import collections, os, re, subprocess, sys

src, exe, out = sys.argv[1], sys.argv[2], sys.argv[3]
MAXF = 40
samples = []          # (thread, [(addr, sym, dso)])
cur = None
hdr = re.compile(r"^\s*(\S.*?)\s+(\d+)/(\d+)\s")     # comm pid/tid ...
for line in open(src, errors="replace"):
    if not line.strip():
        if cur: samples.append(cur)
        cur = None; continue
    if cur is None:
        m = hdr.match(line)
        if not m: continue
        comm, pid, tid = m.group(1), m.group(2), m.group(3)
        cur = ("main" if pid == tid else "bg:" + comm.replace(" ", "_"), [])
        continue
    t = line.strip().split(None, 1)
    if len(t) < 2: continue
    a = t[0]; rest = t[1]
    m = re.match(r"^(.*) \((.*)\)$", rest)
    sym, dso = (m.group(1), m.group(2)) if m else (rest, "?")
    mo = re.match(r"^(.*)\+(0x[0-9a-f]+)$", sym)
    off = int(mo.group(2), 16) if mo else None
    if mo: sym = mo.group(1)
    if len(cur[1]) < MAXF: cur[1].append((a, sym, dso, off))
if cur: samples.append(cur)

exe_base = os.path.basename(exe) if exe != "-" else None
# addresses inside the exe: perf prints runtime addresses (PIE); the link address is the symbol's (nm) + the offset perf gives
symaddr = {}
if exe_base:
    for l in subprocess.run(["nm", exe], stdout=subprocess.PIPE, text=True).stdout.split("\n"):
        t = l.split()
        if len(t) == 3 and t[1] in "tTwW": symaddr.setdefault(t[2], int(t[0], 16))
def link(k, s, off):
    return symaddr[s] + off - (1 if k else 0) if s in symaddr and off is not None else None
addrs = set()
for th, fr in samples:
    for k, (a, s, d, off) in enumerate(fr):
        if exe_base and os.path.basename(d) == exe_base and link(k, s, off) is not None:
            addrs.add(link(k, s, off))
inl = {}
def fix(lst):   # all but the outermost entry of an address's chain are inlined: they keep the "~" mark
    return lst[:-1] + [lst[-1][1:]] if lst else lst
if addrs:
    al = sorted(addrs)
    for i in range(0, len(al), 20000):
        ch = al[i:i + 20000]
        p = subprocess.run(["addr2line", "-f", "-i", "-a", "-e", exe] + ["0x%x" % x for x in ch], stdout=subprocess.PIPE, text=True)
        cura, lst = None, None
        lines = p.stdout.split("\n")
        j = 0
        while j < len(lines):
            l = lines[j]
            if re.match(r"^0x[0-9a-f]{16}$", l):
                if cura is not None: inl[cura] = fix(lst)
                cura = int(l, 16); lst = []; j += 1; continue
            if cura is not None and j + 1 < len(lines):
                fn = l; fl = lines[j + 1].split(" (")[0]
                f = os.path.basename(fl.split(":")[0]) if fl else "?"
                if not f.startswith("tsn2") and f.endswith(".c"):   # the program's C: keep the line (the site)
                    ln = fl.split(":")[1] if ":" in fl else "?"
                    f = "%s:%s" % (f, ln if ln.isdigit() else "?")
                lst.append("~%s@%s" % (fn, f)); j += 2; continue
            j += 1
        if cura is not None: inl[cura] = fix(lst)
agg = collections.Counter()
for th, fr in samples:
    st = []
    for k, (a, s, d, off) in enumerate(fr):
        db = os.path.basename(d)
        if exe_base and db == exe_base:
            x = link(k, s, off)
            st.extend(inl.get(x) or ["%s@%s" % (s, db)])
        elif d.startswith("[kernel") or db.startswith("[kernel"):
            st.append("%s@[k]" % s)
        elif "JIT" in d or d.startswith("/tmp/perf-"):
            st.append("%s@JIT" % s)
        else:
            st.append("%s@%s" % (s, db))
    agg[(th, ";".join(x.replace(";", ",").replace("\t", " ") for x in st))] += 1
with open(out, "w") as f:
    for (th, s), c in agg.most_common():
        f.write("%s\t%d\t%s\n" % (th, c, s))
