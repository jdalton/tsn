#!/usr/bin/env python3
"""Where a v2 executable's bytes come from: every allocated section, split by the source of the symbol that owns the byte.
     v2-size-sections.py <exe, not stripped> [--c <file or dir with the program's C>] [--rt rt] [--icu libtsn_icu.a] [--net libtsn_net.a]
                         [--json out.json] [--top N]
Sections: the stripped file's (size -A of the allocated sections; .bss takes no file bytes and is listed apart).
Owners:
  .text / .rodata / .data* / tsn2_*: the symbol (nm -S) whose range holds the byte;
  .eh_frame: each FDE goes to the function it describes (its pc_begin), the CIEs to "(eh_frame CIEs)";
  .eh_frame_hdr: 8 B per FDE, the same way;
  .rela.dyn: 24 B per relocation, to the symbol holding the relocated word (a PIE's pointers in data);
  bytes no symbol covers: "(no symbol)" of that section.
Sources: program functions [ferc]_<id> by TSN2_FNSYM's source file (user / npm:<package> / lib / generated); other generated
names (<prefix>_<16 hex>: strings ks_, inline caches, hidden classes ...) "program data"; Rust symbols by the library that defines them
(icu / net / rust std when both); runtime symbols by the rt header defining the name; crt / libc stubs the rest."""
import bisect, collections, glob, json, os, re, struct, subprocess, sys

a = sys.argv[1:]
def opt(k, d=None):
    if k in a: i = a.index(k); v = a[i + 1]; del a[i:i + 2]; return v
    return d
CSRC = opt("--c"); RT = opt("--rt", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../rt"))
ICU = opt("--icu"); NET = opt("--net"); JS = opt("--json"); TOP = int(opt("--top", "25"))
EXE = a[0]
data = open(EXE, "rb").read()

# ---- ELF sections
shoff, = struct.unpack_from("<Q", data, 0x28); shentsize, shnum, shstrndx = struct.unpack_from("<HHH", data, 0x3A)
secs = []
for i in range(shnum):
    nm, ty, fl, addr, off, sz = struct.unpack_from("<IIQQQQ", data, shoff + i * shentsize)
    secs.append([nm, ty, fl, addr, off, sz])
so = secs[shstrndx][4]
def cstr(o):
    e = data.index(b"\0", o); return data[o:e].decode()
S = {}
for s in secs:
    s[0] = cstr(so + s[0]); S[s[0]] = s
alloc = [s for s in secs if s[2] & 2]

# ---- symbols
syms = []
for l in subprocess.run(["nm", "-S", "--defined-only", EXE], capture_output=True, text=True).stdout.splitlines():
    f = l.split()
    if len(f) == 4: syms.append((int(f[0], 16), int(f[1], 16), f[3]))
syms.sort(); uniq = []
for s in syms:
    if uniq and uniq[-1][0] == s[0]:
        if s[1] > uniq[-1][1]: uniq[-1] = s
    else: uniq.append(s)
syms = uniq; starts = [s[0] for s in syms]
def owner(addr):
    i = bisect.bisect_right(starts, addr) - 1
    if i >= 0 and syms[i][0] <= addr < syms[i][0] + max(syms[i][1], 1): return syms[i][2]
    return None

# ---- sources
src_of = {}
cfiles = [] if not CSRC else ([CSRC] if os.path.isfile(CSRC) else glob.glob(CSRC + "/*.c"))
for p in cfiles:
    for l in open(p, errors="replace"):
        if l.startswith("TSN2_FNSYM("):
            m = re.match(r'TSN2_FNSYM\(([0-9a-f]{16}), "(.*?)", "(.*?)", (\d+)', l)
            if m: src_of[m[1]] = m[3]
def pkg(path):
    if not path: return "program: generated (no source)"
    if path.startswith("tsn:/lib/") or (("/lib/js/" in path or "/lib/node/" in path) and "/node_modules/" not in path): return "lib"
    m = re.search(r".*/node_modules/((@[^/]+/)?[^/]+)", path)
    if m: return "npm: " + m[1]
    m = re.search(r"/pi-mono/(packages/[^/]+)", path)
    if m: return "user: " + m[1]
    return "user"
def libsyms(p):
    if not p or not os.path.exists(p): return set()
    return {l.split()[-1] for l in subprocess.run(["nm", "--defined-only", "-A", p], capture_output=True, text=True, errors="replace").stdout.splitlines() if len(l.split()) >= 3}
icu, net = libsyms(ICU), libsyms(NET)
hdr_of = {}
RT0 = os.path.dirname(os.path.abspath(RT))  # rt/: v2 first, then rt/*.h and rt/third_party
for p in sorted(glob.glob(RT + "/*.[hc]")) + sorted(glob.glob(RT0 + "/*.[hc]")) + sorted(glob.glob(RT0 + "/third_party/**/*.[hc]", recursive=True)):
    b = os.path.relpath(p, RT0)
    for l in open(p, errors="replace"):
        if not l or l[0] in " \t#/*}{\n": continue
        d = re.sub(r"__attribute__\(\(.*?\)\)\)?", "", l)
        m = re.match(r"^[^;=(]*?\b([A-Za-z_]\w*)\s*(\(|\[|=|;)", d)
        if m and m[1] not in ("static", "const", "inline", "if", "return"): hdr_of.setdefault(m[1], b)
        for m2 in re.finditer(r"^TSN2_NATIVE\((\w+)\)", l): hdr_of.setdefault(m2[1], b)
FN = re.compile(r"^([ferc])_([0-9a-f]{16})(\..*)?$")
GEN = re.compile(r"^([A-Za-z]+)_?[0-9a-f]{16}(_\d+)?(\..*)?$")
cache = {}
def source(name):
    if name is None: return "(no symbol)", ""
    r = cache.get(name)
    if r: return r
    m = FN.match(name)
    if m: r = (pkg(src_of.get(m[2], "")) if src_of else "program functions", "")
    elif GEN.match(name): r = ("program data", GEN.match(name)[1])
    elif re.match(r"^wasm[0-9a-f]{16}_", name): r = ("program: wasm modules", "")
    elif re.match(r"^(ti|rx\d*)_[0-9a-z_]+$", name): r = ("program data", name.split("_")[0])
    elif name.startswith("tsn_icu_dict_"): r = ("icu", "")
    elif name.startswith(("ring_core_", "ecp_nistz", "sqlite3", "yy_")): r = ("net", "")
    elif name in icu and name in net: r = ("rust std (icu+net)", "")
    elif name in icu: r = ("icu", "")
    elif name in net: r = ("net", "")
    elif name.startswith(("_ZN", "_R")) or "rust" in name: r = ("rust (other)", "")
    else:
        b = re.sub(r"\.(part|constprop|isra|cold|lto_priv|localalias)\b.*|\.\d+$", "", name)
        h = hdr_of.get(b)
        r = ("runtime", h) if h else ("crt/libc", "") if b.startswith("_") or b in ("main", "deregister_tm_clones", "register_tm_clones", "frame_dummy", "completed") else ("runtime", "?")
    cache[name] = r; return r

# ---- accounting
B = collections.Counter()      # (section, source) -> bytes
D = collections.Counter()      # (source, detail) -> bytes, all sections
def put(sec, name, n):
    s, d = source(name); B[sec, s] += n; D[s, d] += n
def cover(sec):
    _, _, _, lo, _, sz = S[sec]; hi = lo + sz
    i = bisect.bisect_left(starts, lo); pos = lo
    while i < len(syms) and syms[i][0] < hi:
        a0, n, name = syms[i]; e = min(a0 + n, hi)
        if a0 > pos: put(sec, None, a0 - pos)
        if e > max(a0, pos): put(sec, name, e - max(a0, pos)); pos = e
        i += 1
    if hi > pos: put(sec, None, hi - pos)

def eh_frame():
    _, _, _, base, off, sz = S[".eh_frame"]; p = 0; nfde = 0
    while p < sz:
        ln, = struct.unpack_from("<I", data, off + p)
        if ln == 0: put(".eh_frame", "(eh_frame terminator)", 4); p += 4; continue
        cid, = struct.unpack_from("<I", data, off + p + 4)
        if cid == 0:
            B[".eh_frame", "(eh_frame CIEs)"] += ln + 4
        else:
            q = off + p + 8; v, = struct.unpack_from("<i", data, q)
            pc = base + p + 8 + v  # pcrel sdata4 (gcc's encoding 0x1b on x86-64)
            put(".eh_frame", owner(pc), ln + 4); nfde += 1
            if ".eh_frame_hdr" in S: put(".eh_frame_hdr", owner(pc), 8)
        p += ln + 4
    return nfde

def rela():
    if ".rela.dyn" not in S: return
    _, _, _, _, off, sz = S[".rela.dyn"]
    for k in range(0, sz, 24):
        ro, = struct.unpack_from("<Q", data, off + k); put(".rela.dyn", owner(ro), 24)

stripped = EXE + ".stripped-for-report"
subprocess.run(["strip", "-o", stripped, EXE], check=True); fsize = os.path.getsize(stripped); os.unlink(stripped)
handled = set()
for s in alloc:
    n = s[0]
    if s[1] == 8: continue  # NOBITS (.bss)
    if n == ".eh_frame": nfde = eh_frame(); handled.add(n)
    elif n == ".rela.dyn": rela(); handled.add(n)
    elif n == ".eh_frame_hdr": handled.add(n); B[n, "(eh_frame_hdr header)"] += s[5] - 8 * nfde if ".eh_frame" in handled else 0
    elif s[3] and n in (".text", ".rodata", ".data", ".data.rel.ro", ".tbss", ".tdata") or n.startswith("tsn2_"): cover(n); handled.add(n)
for s in alloc:
    if s[0] not in handled and s[1] != 8: B[s[0], "(whole section)"] += s[5]
bss = sum(s[5] for s in alloc if s[1] == 8)

def group(sec):
    return sec if sec in (".text", ".rodata", ".eh_frame", ".rela.dyn", ".data.rel.ro") else ".data/tsn2_*" if sec in (".data", ".tdata") or sec.startswith("tsn2_") else "other"
cols = [".text", ".rodata", ".eh_frame", ".rela.dyn", ".data.rel.ro", ".data/tsn2_*", "other"]
srcs = collections.Counter(); cell = collections.Counter(); colt = collections.Counter()
for (sec, s), n in B.items():
    srcs[s] += n; cell[s, group(sec)] += n; colt[group(sec)] += n
print("%s: stripped %d bytes (%.2f MB); allocated sections %.2f MB; .bss %.2f MB (no file bytes)" % (EXE, fsize, fsize / 1e6, sum(colt.values()) / 1e6, bss / 1e6))
print("%-34s %9s" % ("MB by source \\ section", "total") + "".join("%13s" % c for c in cols))
print("%-34s %9.3f" % ("(all)", sum(colt.values()) / 1e6) + "".join("%13.3f" % (colt[c] / 1e6) for c in cols))
for s, n in srcs.most_common(TOP):
    print("%-34s %9.3f" % (s[:34], n / 1e6) + "".join("%13.3f" % (cell[s, c] / 1e6) for c in cols))
rt = collections.Counter({d: n for (s, d), n in D.items() if s == "runtime"})
print("\nruntime by header (all sections), top %d:" % TOP)
for d, n in rt.most_common(TOP): print("  %9.3f MB  %s" % (n / 1e6, d))
pd = collections.Counter({d: n for (s, d), n in D.items() if s == "program data"})
if pd:
    print("program data by symbol prefix:")
    for d, n in pd.most_common(12): print("  %9.3f MB  %s_" % (n / 1e6, d))
print("other sections: " + ", ".join("%s %.3f" % (k[0], n / 1e6) for k, n in sorted(B.items(), key=lambda x: -x[1]) if k[1] == "(whole section)" and n > 1000))
if JS:
    json.dump({"exe": EXE, "stripped": fsize, "bss": bss, "by_section_source": {"%s|%s" % k: n for k, n in B.items()},
               "detail": {"%s|%s" % k: n for k, n in D.items()}}, open(JS, "w"), indent=0)
if os.environ.get("SIZE_UNKNOWN"):
    u = collections.Counter()
    for (sec, s), n in B.items(): pass
    for name, r in cache.items():
        if r == ("runtime", "?"): u[name] = next((x[1] for x in syms if x[2] == name), 0)
    for k, n in u.most_common(int(os.environ["SIZE_UNKNOWN"])): print("  ? %7d %s" % (n, k))
