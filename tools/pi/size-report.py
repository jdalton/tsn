#!/usr/bin/env python3
"""What a split-emission program's .text is made of (tools/pi/v2-footprint.sh makes the split dir):
     size-report.py <split dir with prog, prog.debug and the units' C> <rt dir> [--top N]
Every byte of .text gets a symbol (nm) and a C source line (the line table of prog.debug, where code inlined from a runtime
header has the header's line). From these: bytes by the JavaScript source (package) of the function, and bytes by what the
C line is (a check for an exception, a call of a runtime function, an inlined runtime function, ...)."""
import bisect, collections, glob, os, re, subprocess, sys

D, RT = sys.argv[1], sys.argv[2]
TOP = int(sys.argv[sys.argv.index("--top") + 1]) if "--top" in sys.argv else 40
MB = 1e6

# ---- symbols of .text
syms = []
for l in subprocess.run(["nm", "-S", "--numeric-sort", D + "/prog"], capture_output=True, text=True).stdout.splitlines():
    f = l.split()
    if len(f) == 4 and f[2] in "tTwWiu":
        syms.append((int(f[0], 16), int(f[1], 16), f[3]))
uniq = []
for s in syms:  # aliases: one name per address
    if uniq and uniq[-1][0] == s[0]:
        if s[1] > uniq[-1][1]: uniq[-1] = s
    else: uniq.append(s)
syms = uniq; starts = [s[0] for s in syms]
sec = re.search(r"\.text\s+PROGBITS\s+([0-9a-f]+)\s+[0-9a-f]+\s+([0-9a-f]+)", subprocess.run(["readelf", "-SW", D + "/prog"], capture_output=True, text=True).stdout)
LO = int(sec[1], 16); HI = LO + int(sec[2], 16)
FN = re.compile(r"^([ferc])_([0-9a-f]{16})(\.(.*))?$")

# ---- the units: function id -> source file, and the C text
src_of, name_of, unit_lines = {}, {}, {}
for p in glob.glob(D + "/*.c"):
    if p.endswith("/main.c") and os.path.getsize(p) > 2e8: continue
    unit_lines[p] = t = open(p, errors="replace").read().split("\n")
    for l in t:
        if l.startswith("TSN2_FNSYM("):
            m = re.match(r'TSN2_FNSYM\(([0-9a-f]{16}), "(.*?)", "(.*?)", (\d+)', l)
            if m: src_of[m[1]] = m[3]; name_of[m[1]] = m[2]
def pkg(path):
    if path.startswith("tsn:/lib/") or (("/lib/js/" in path or "/lib/node/" in path) and "/node_modules/" not in path): return "lib"
    m = re.search(r".*/node_modules/((@[^/]+/)?[^/]+)", path)
    if m: return m[1]
    m = re.search(r"/pi-mono/(packages/[^/]+)", path)
    return m[1] if m else path or "(generated: module wrappers, no source)"

# ---- the runtime headers: line -> function
hdr = {}
for p in glob.glob(RT + "/*.[hc]"):
    cur, t = "(top)", []
    for l in open(p, errors="replace"):
        d = re.sub(r"__attribute__\(\(.*?\)\)\)?|__asm__\(.*?\)", "", l)
        m = re.match(r"^(?:TSN2_\w+|static|extern|inline)\s[^;={(]*?\b(\w+)\s*\([^;{]*\)\s*\{", d) or re.match(r"^TSN2_NATIVE\((\w+)\)", l)
        if m: cur = m[1]
        t.append(cur)
    hdr[os.path.basename(p)] = t

def cls(line):
    """a unit's C line -> (group, detail)"""
    l = line.strip()
    if l.startswith("if (__builtin_expect(tsn2_pend"): return ("exception check", "with a position" if "tsn2_at(" in l else "goto handler" if "goto" in l else "plain return")
    if re.match(r"^TSN2_UFN|^static .*\{|^Tsn\w+ [ferc]_", l):
        m = re.search(r"\b([ferc])_[0-9a-f]{16}\(", l)
        return ("prologue / epilogue", m[1] + "_" if m else "other")
    if l.startswith("{ ") and "t0 = " in l[:40]: return ("block arguments (phi copies)", "")
    if re.match(r"^if \(.*goto", l):
        return ("guard / branch", re.sub(r"\d+", "N", re.sub(r"[0-9a-f]{16}", "ID", l))[:90])
    if l.startswith("return"): return ("return", "")
    if l.startswith("(void)"): return ("prologue / epilogue", "entry")
    m = re.search(r"\b([a-z]\w*)\s*\(", re.sub(r"\(\(Tsn\w+ \*+\)\(uintptr_t\)", "(", l))
    if m:
        n = re.sub(r"_?[0-9a-f]{16}(_\d+)?$", "_", m[1])
        return ("direct call" if n in ("f_", "c_", "e_") else "runtime op", n)
    if re.match(r"^b\d+:|^\}|^$", l): return ("label", "")
    return ("plain statement", re.sub(r"\d+", "N", re.sub(r"[0-9a-f]{16}", "ID", l))[:70])

# ---- the line table
bysym_src = collections.Counter(); byclass = collections.Counter(); what = collections.Counter(); whatn = collections.defaultdict(set)
det = collections.Counter(); detn = collections.Counter(); hdrb = collections.Counter(); seen = set()
perfn = collections.defaultdict(collections.Counter)
covered = 0; cache = {}
p = subprocess.Popen(["readelf", "-W", "--debug-dump=decodedline", D + "/prog.debug"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, errors="replace")
cufile = ""; cur = ""; prev = None; s0 = s1 = 0; sname = ""; unit = None
spans = collections.Counter()   # (symbol kind, group, detail) -> bytes
opcount = collections.Counter() # unit C lines that produced code, by (group, detail)
def account(addr, end, file, line):
    global s0, s1, sname, covered
    if addr < LO or end > HI or end <= addr: return
    if not (s0 <= addr < s1):
        i = bisect.bisect_right(starts, addr) - 1
        s0, n, sname = syms[i]; s1 = s0 + n if n else (starts[i + 1] if i + 1 < len(starts) else HI)
        if addr >= s1: s1 = starts[i + 1] if i + 1 < len(starts) else HI
    n = end - addr; covered += n
    m = FN.match(sname); base = os.path.basename(file)
    ul = unit_lines.get(file)
    if ul is None and base.endswith(".c"): ul = unit_lines.get(D + "/" + base)
    if ul is not None:
        k = (base, line)
        c = cache.get(k)
        if c is None:
            c = cls(ul[line - 1]) if 0 < line <= len(ul) else ("?", "")
            cache[k] = c; opcount[c] += 1
    elif base in hdr:
        hdrb[base, line] += n if m else 0
        h = hdr[base]; c = ("inlined runtime function", h[line - 1] if 0 < line <= len(h) else "?")
    else: c = ("other source", base)
    kind = m[1] + "_" if m else ("runtime (rt.o)" if cufile.endswith("tsn2_rt.c") else "unit's copy of a runtime function" if cufile.startswith(D) else "libraries")
    spans[kind, c[0], c[1]] += n
    if m:
        perfn[m[2]][c] += n
for l in p.stdout:
    if l[0] == "\n": continue
    if l.startswith("CU: "): cufile = cur = l[4:].rstrip().rstrip(":"); prev = None; continue
    if l[0] == "/" or l[0] == ".":
        r = l.rstrip()
        if r.endswith(":") and " " not in r: cur = r[:-1]; continue
        if r.endswith("[++]"): cur = r[:-5].rstrip(":"); continue
    f = l.split()
    if len(f) < 3 or not f[2].startswith("0x"): continue
    a = int(f[2], 16)
    if prev is not None and a >= prev[0]: account(prev[0], a, prev[1], prev[2])
    prev = None if f[1] == "-" or "END" in l else (a, cur, int(f[1]))

# ---- report
print("== .text %.1f MB; line table covers %.1f MB" % ((HI - LO) / MB, covered / MB))
src = collections.Counter(); srcn = collections.Counter(); kinds = collections.Counter(); kindn = collections.Counter(); copies = collections.Counter(); copyn = collections.Counter()
unit_text = 0
for a, n, name in syms:
    if not LO <= a < HI: continue
    m = FN.match(name)
    if m:
        g = pkg(src_of[m[2]]) if m[2] in src_of else "(no FNSYM)"
        src[g] += n; srcn[g] += 1; kinds[m[1] + "_" + (" ." + re.sub(r"\.?\d+", "", m[4]) if m[4] else "")] += n; kindn[m[1] + "_" + (" ." + re.sub(r"\.?\d+", "", m[4]) if m[4] else "")] += 1
    else:
        b = re.sub(r"\.(part|constprop|isra|cold|lto_priv)\b.*", "", name); copies[b] += n; copyn[b] += 1
print("\n== by the source of the function (f_ e_ c_ r_ symbols)")
grp = collections.Counter()
for g, n in src.items(): grp["pi (packages/*)" if g.startswith("packages/") else "lib" if g == "lib" else g if g.startswith("(") else "npm packages"] += n
for g, n in grp.most_common(): print("  %8.2f MB  %s" % (n / MB, g))
print("  symbols that are not program functions: %.2f MB" % (sum(copies.values()) / MB))
for g, n in src.most_common(TOP): print("  %8.2f MB %6d  %s" % (n / MB, srcn[g], g))
print("\n== symbol kinds"); [print("  %8.2f MB %6d  %s" % (n / MB, kindn[k], k)) for k, n in kinds.most_common(12)]
multi = {k: n for k, n in copies.items() if copyn[k] > 1 and k.startswith("tsn2")}
print("\n== runtime functions with several copies: %.2f MB in %d symbols of %d functions (one copy each: %.2f MB)" % (sum(multi.values()) / MB, sum(copyn[k] for k in multi), len(multi), sum(n / copyn[k] for k, n in multi.items()) / MB))
for k, n in sorted(multi.items(), key=lambda x: -x[1])[:25]: print("  %8.1f kB x%-5d %s" % (n / 1e3, copyn[k], k))
print("\n== by symbol kind and what the C line is")
t = collections.Counter()
for (k, g, d), n in spans.items(): t[k, g] += n
for (k, g), n in t.most_common(30): print("  %8.2f MB  %-36s %s" % (n / MB, k, g))
prog = ("f_", "r_", "e_", "c_")
tot = sum(n for (k, g, d), n in spans.items() if k in prog)
print("\n== program functions (%.1f MB) by what the C line is" % (tot / MB))
g2 = collections.Counter(); d2 = collections.Counter()
for (k, g, d), n in spans.items():
    if k in prog: g2[g] += n; d2[g, d] += n
ops = collections.Counter()
for (g, d), n in opcount.items(): ops[g] += n
for g, n in g2.most_common(): print("  %8.2f MB %5.1f%%  %s%s" % (n / MB, 100 * n / tot, g, ("  (%d lines, %.1f B each)" % (ops[g], n / ops[g])) if ops[g] else ""))
for title, pick in (("inlined runtime functions", "inlined runtime function"), ("runtime ops: the code at the call", "runtime op"), ("guards / branches", "guard / branch"), ("exception checks", "exception check"), ("plain statements", "plain statement"), ("prologues", "prologue / epilogue")):
    print("\n-- " + title)
    for (g, d), n in [x for x in d2.most_common() if x[0][0] == pick][:TOP]: print("  %8.1f kB  %s%s" % (n / 1e3, d, ("  (%d, %.1f B each)" % (opcount[g, d], n / opcount[g, d])) if opcount[g, d] else ""))
print("\n-- inlined runtime code by header line")
txt = {os.path.basename(p): open(p, errors="replace").read().split("\n") for p in glob.glob(RT + "/*.[hc]")}
for (b, l), n in hdrb.most_common(TOP): print("  %8.1f kB  %s:%d  %s" % (n / 1e3, b, l, txt[b][l - 1].strip()[:110]))
print("\n== the %d largest program functions" % 20)
size = collections.Counter()
for a, n, name in syms:
    m = FN.match(name)
    if m and LO <= a < HI: size[m[2]] += n
for i, n in size.most_common(20):
    c = collections.Counter()
    for (g, d), b in perfn[i].items(): c[g] += b
    print("  %7.1f kB %s [%s] %s" % (n / 1e3, name_of.get(i, "")[-50:], pkg(src_of.get(i, "")), os.path.basename(src_of.get(i, ""))))
    print("           " + "; ".join("%s %d%%" % (g, 100 * b / max(n, 1)) for g, b in c.most_common(6)))
