#!/usr/bin/env python3
"""A split program's .text by the kind of code (REPORT-v2size §8): which bytes are copies of one source function and why.
     size-kinds.py <split dir with prog and the units' C>
Each program symbol (f_ / e_ / c_ / r_ <id>, with gcc's .constprop / .isra / .part / .cold suffixes) gets its kind from the
line that defines it in the unit's C:
  f_ plain                      a function's own body
  f_ (hinted)                   a specialized clone (parameter specialization, predict_pspec.rs, or an AGO hint): the original stays
  f_ (receiver contract entry)  the entry check + the clone for the receivers the contract proves; r_ (generic) is the body after
                                a failed check (cold)
  r_ (resumable)                generators / async functions
  e_ / c_                       the [[Call]] / [[Construct]] entries (argument unpacking, boxing)
gcc's own copies (.constprop / .isra / .part) of one function are listed apart; .cold parts with their function's kind.
Other symbols: rt.o's runtime, and the units' own out-of-line copies of runtime header functions (one per unit that uses
one: the duplicates beyond the first are the saving if they were in the runtime unit)."""
import collections, glob, os, re, subprocess, sys

D = sys.argv[1]
MB = 1e6
sec = re.search(r"\.text\s+PROGBITS\s+([0-9a-f]+)\s+[0-9a-f]+\s+([0-9a-f]+)", subprocess.run(["readelf", "-SW", D + "/prog"], capture_output=True, text=True).stdout)
LO = int(sec[1], 16); HI = LO + int(sec[2], 16)
syms = {}
for l in subprocess.run(["nm", "-S", "--numeric-sort", D + "/prog"], capture_output=True, text=True).stdout.splitlines():
    f = l.split()
    if len(f) == 4 and f[2] in "tTwW" and LO <= int(f[0], 16) < HI:
        a = int(f[0], 16)
        if a not in syms or int(f[1], 16) > syms[a][0]: syms[a] = (int(f[1], 16), f[3])
kind = {}; name = {}
DEF = re.compile(r"^(?:TSN2_UFN|static)\b[^;]*?\b([ferc])_([0-9a-f]{16})\((.*)\)\s*\{(?:\s*//\s*(.*))?$")
units = [p for p in glob.glob(D + "/*.c") if not (p.endswith("/main.c") and os.path.getsize(p) > 2e8)]
for p in units:
    for l in open(p, errors="replace"):
        if "{" not in l or not (l.startswith("TSN2_UFN") or l.startswith("static")): continue
        m = DEF.match(l.rstrip())
        if not m: continue
        k, i, ps, c = m[1], m[2], m[3], m[4] or ""
        if k == "f":
            t = "f_ (hinted clone)" if c.endswith("(hinted)") else "f_ (receiver contract entry + clone)" if c.endswith("(receiver contract entry)") else "f_ plain"
        elif k == "r":
            t = "r_ (receiver contract generic body)" if c.endswith("(generic)") else "r_ (resumable body)" if "TsnGFrame2" in ps else "r_ other"
        else: t = k + "_ entry"
        kind[k + "_" + i] = t; name[k + "_" + i] = c
tot = collections.Counter(); cnt = collections.Counter(); gccc = collections.Counter(); gccn = collections.Counter()
rtcopies = collections.defaultdict(list); other = collections.Counter()
FN = re.compile(r"^([ferc]_[0-9a-f]{16})(\.(.*))?$")
for a, (n, s) in syms.items():
    m = FN.match(s)
    if m:
        t = kind.get(m[1]) or (m[1][0] + "_ entry" if m[1][0] in "ec" else "(no definition found)")   # e_ / c_ are one-line definitions
        suf = re.sub(r"\.?\d+", "", m[3] or "")
        if suf in ("constprop", "isra", "part", "constprop.isra", "isra.part", "constprop.part"):
            gccc[t] += n; gccn[t] += 1
        tot[t] += n; cnt[t] += 1
    else:
        b = re.sub(r"\.(part|constprop|isra|cold|lto_priv)\b.*", "", s)
        rtcopies[b].append(n)
T = HI - LO
print("== .text %.2f MB" % (T / MB))
print("\n== program functions by kind (bytes incl. gcc's .cold / .part pieces)")
for t, n in tot.most_common(): print("  %8.2f MB %5.1f%% %7d  %s   (gcc copies .constprop/.isra/.part: %.2f MB in %d)" % (n / MB, 100 * n / T, cnt[t], t, gccc[t] / MB, gccn[t]))
print("  %8.2f MB in all" % (sum(tot.values()) / MB))
# hinted clones against their originals (same name without the suffix, same unit name is not known here: by name)
dup = sum(sum(v) - max(v) for k, v in rtcopies.items() if len(v) > 1)
one = sum(sum(v) for k, v in rtcopies.items())
print("\n== other symbols: %.2f MB; names defined more than once (units' own copies of runtime header functions): %.2f MB beyond one copy each" % (one / MB, dup / MB))
for k, v in sorted(rtcopies.items(), key=lambda x: -(sum(x[1]) - max(x[1])))[:30]:
    if len(v) > 1: print("  %8.1f kB x%-5d %s" % ((sum(v) - max(v)) / 1e3, len(v), k))
