#!/usr/bin/env python3
"""v2-gcda.py — gcc profile files (.gcda, gcc 12+ layout) of the runtime unit: merge across runtime configurations.

  v2-gcda.py merge -o OUT.gcda [--equal] [--keep N] FILE.gcda...   one profile holding every function of the inputs
  v2-gcda.py info FILE.gcda...                                    runs, functions, functions with counts
  v2-gcda.py same A.gcda B.gcda                                   do both hold the same counts (exit 1 when not)
  v2-gcda.py cover TRAIN_DIR TABLE_DIR [RT_DIR]                    what a training set lacks: per program of TABLE_DIR
                                                                  (<program>/<key>.gcda, as tools/v2-rtprof.sh --keep and
                                                                  tools/v2-libab.sh RTMPER=1 leave them) the share of its
                                                                  runtime arc executions in functions the training programs
                                                                  of TRAIN_DIR never or hardly run, with the functions' names
  v2-gcda.py hot FILE.gcda [--share S] < names                    the external functions named on stdin whose share of the
                                                                  profile's arc executions is at least S (default 1e-4)

Why not gcov-tool merge: it merges profiles of one object (the same functions in the same order). The runtime unit
rt/tsn2_rt.c is compiled per runtime configuration (the program's link sets: -DTSN2_NET, -DTSN2_ICU, ...), each a
different object with mostly the same functions. gcc looks a function's counts up by its id (for an external function a
hash of its name; for a static one of its name, the file name as written and the output's name: compile the unit the same
way everywhere, tools/v2-rtpgo-cc.sh) and takes them when the control-flow checksum and the number of counters agree. So
one file with the union of the functions serves every configuration, and a training program adds to the profile of all
configurations whatever its own (rt/prof/README.md).

merge: functions are matched by id; same control-flow checksum and counter layout: counts are added (arc, interval, pow2 and
average counters added, ior or-ed, the time profiler's first-run stamp the smallest, top-N value / indirect-call lists merged
by value, the N largest kept); a different layout (the function's body depends on the configuration): the variant with
more executions stays (`conflicts` in the report). --equal: every input first scaled to the same total arc count (a
program weighs the same whatever its run time). --keep N: top-N list length (default 32, gcc's limit).
Lengths in bytes, counters 64-bit little endian, as gcc 12 and later write them; the header's version is copied and
must be the same in every input.
"""
import struct, sys

MAGIC = 0x67636461
T_SUMMARY, T_FUNC, T_CTR0 = 0xA1000000, 0x01000000, 0x01A10000
ARCS, INTERVAL, POW2, TOPN, INDIR, AVERAGE, IOR, TIMEP = range(8)


def ctr_tag(c): return T_CTR0 + (c << 17)


class Fn:
    __slots__ = ("ident", "lsum", "csum", "ctr")   # ctr: {kind: list of counts (plain), or list of sites [total, {value: count}] (top-N)}


def parse(path):
    d = open(path, "rb").read()
    w = struct.unpack("<%dI" % (len(d) // 4), d[: len(d) // 4 * 4])
    if w[0] != MAGIC: raise SystemExit("%s: not a gcda file" % path)
    head, i, fns, runs, summax, cur = w[1:4], 4, [], 0, 0, None
    while i + 1 < len(w):
        tag, ln = w[i], w[i + 1]; i += 2
        if tag == 0: break
        sl = ln - (1 << 32) if ln & 0x80000000 else ln
        n = max(sl, 0) // 4; body = w[i:i + n]; i += n
        if tag == T_SUMMARY: runs, summax = body[0], body[1]
        elif tag == T_FUNC:
            cur = None
            if n >= 3: cur = Fn(); cur.ident, cur.lsum, cur.csum = body[:3]; cur.ctr = {}; fns.append(cur)
        elif tag >= T_CTR0 and (tag - T_CTR0) % (1 << 17) == 0 and cur is not None:
            k = (tag - T_CTR0) >> 17
            if sl < 0: v = [0] * (-sl // 8)
            else: v = [body[j] | (body[j + 1] << 32) for j in range(0, n, 2)]
            if k in (TOPN, INDIR):
                sites, j = [], 0
                while j + 1 < len(v):
                    total, m = v[j], v[j + 1]; j += 2
                    sites.append([total, {v[j + 2 * q]: v[j + 2 * q + 1] for q in range(m)}]); j += 2 * m
                v = sites
            cur.ctr[k] = v
    return head, runs, summax, fns


def s64(x): return x - (1 << 64) if x & (1 << 63) else x


def weight(f): return sum(f.ctr.get(ARCS, []))


def scale(f, s):
    for k, v in f.ctr.items():
        if k in (ARCS, INTERVAL, POW2, AVERAGE): f.ctr[k] = [int(x * s) for x in v]
        elif k in (TOPN, INDIR):
            for site in v: site[0] = int(s64(site[0]) * s) & ((1 << 64) - 1); site[1] = {a: max(1, int(c * s)) for a, c in site[1].items()}


def layout(f): return (f.csum, tuple((k, len(v)) for k, v in sorted(f.ctr.items())))


def add(a, b):
    for k, v in b.ctr.items():
        t = a.ctr[k]
        if k in (ARCS, INTERVAL, POW2, AVERAGE): a.ctr[k] = [x + y for x, y in zip(t, v)]
        elif k == IOR: a.ctr[k] = [x | y for x, y in zip(t, v)]
        elif k == TIMEP: a.ctr[k] = [y if y and (not x or y < x) else x for x, y in zip(t, v)]
        else:
            for st, sv in zip(t, v):
                st[0] = (s64(st[0]) + s64(sv[0])) & ((1 << 64) - 1)
                for val, c in sv[1].items(): st[1][val] = st[1].get(val, 0) + c


def write(path, head, runs, summax, fns, keep):
    o = [MAGIC, *head, T_SUMMARY, 8, runs & 0xFFFFFFFF, min(summax, 0xFFFFFFFF)]
    def c64(x): o.append(x & 0xFFFFFFFF); o.append((x >> 32) & 0xFFFFFFFF)
    for f in fns:
        o += [T_FUNC, 12, f.ident, f.lsum, f.csum]
        for k in range(8):
            v = f.ctr.get(k)
            if v is None: continue
            o.append(ctr_tag(k))
            if k in (TOPN, INDIR):
                sites = [(t, sorted(m.items(), key=lambda p: (-p[1], p[0]))[:keep]) for t, m in v]
                o.append(sum(16 + 16 * len(m) for _, m in sites))
                for t, m in sites:
                    c64(t); c64(len(m))
                    for val, c in m: c64(val); c64(c)
            elif v and not any(v): o.append((-8 * len(v)) & 0xFFFFFFFF)
            else:
                o.append(8 * len(v))
                for x in v: c64(x)
    o.append(0)   # (the end mark libgcov writes)
    open(path, "wb").write(struct.pack("<%dI" % len(o), *o))


def merge(files, out, equal, keep):
    head, runs, summax, by, order, conflicts = None, 0, 0, {}, [], set()
    for p in files:
        h, r, sm, fns = parse(p)
        if head is None: head = h
        elif h[0] != head[0]: raise SystemExit("%s: written by another gcc release than %s" % (p, files[0]))
        s = 1.0
        if equal:
            tot = sum(weight(f) for f in fns)
            if not tot: continue
            s = 1e10 / tot
            for f in fns: scale(f, s)
        runs += r; summax += int(sm * s)
        for f in fns:
            g = by.get(f.ident)
            if g is None: by[f.ident] = f; order.append(f.ident)
            elif layout(g) == layout(f): add(g, f)
            else:
                conflicts.add(f.ident)
                if weight(f) > weight(g): by[f.ident] = f
    fns = [by[i] for i in order]
    write(out, head, runs, summax, fns, keep)
    print("%s: %d inputs, %d runs, %d functions (%d with counts), %d with a configuration-dependent body" % (out, len(files), runs, len(fns), sum(1 for f in fns if weight(f)), len(conflicts)))


def _crc(chk, b):   # gcc's crc32_unsigned_n for one byte (MSB first, polynomial 0x04c11db7)
    v = b << 24
    for _ in range(2):
        x = ((v ^ chk) >> 28) & 0xF
        f = 0
        for bit in (1, 2, 4, 8):
            if x & bit: f ^= (bit * 0x04C11DB7) & 0xFFFFFFFF
        chk = ((chk << 4) & 0xFFFFFFFF) ^ f; v = (v << 4) & 0xFFFFFFFF
    return chk


def func_id(name):
    """gcc's profile id of an external function: the checksum of its assembler name (coverage_compute_profile_id)"""
    c = 0
    for b in name.encode() + b"\0": c = _crc(c, b)
    c &= 0x7FFFFFFF
    return c or 1


def hot(path, share, names):
    _, _, _, fns = parse(path)
    tot = sum(weight(f) for f in fns) or 1
    w = {f.ident: weight(f) / tot for f in fns}
    return [n for n in names if w.get(func_id(n), 0) >= share]


def cover(train, table, rt):
    """each program of `table` (DIR/<program>/*.gcda) against the training set `train`, every training program weighing the same"""
    import collections, glob, os, re
    names = {}
    # the names: every identifier before a `(` in the preprocessed runtime unit (macro-made names too), all link sets on
    import subprocess
    defs = ["-DTSN2_%s=1" % x for x in "CTR ICU ICUSEG NET ZLIB HTTP WASM SQLITE OSSL".split()]
    text = subprocess.run(["gcc", "-E", "-P", "-w", "-DTSN2_MULTI", "-DTSN2_RT_IMPL", *defs, "-I", rt, os.path.join(rt, "tsn2_rt.c")], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, errors="replace").stdout
    if not text: text = "\n".join(open(f, encoding="utf-8", errors="replace").read() for f in glob.glob(os.path.join(rt, "**", "*.[ch]"), recursive=True))
    for n in set(re.findall(r"\b([A-Za-z_]\w*)\s*\(", text)): names[func_id(n)] = n
    def heat(p):
        h = {f.ident: weight(f) for f in parse(p)[3]}; t = sum(h.values()) or 1
        return {k: v / t for k, v in h.items() if v}
    tr, n = collections.Counter(), 0
    for p in glob.glob(os.path.join(train, "*", "*.gcda")):
        n += 1
        for k, v in heat(p).items(): tr[k] += v
    tr = {k: v / n for k, v in tr.items()}
    under = collections.Counter()
    print("%-18s %8s %8s  %s" % ("program", "unseen%", "rare%", "its largest functions with under 0.01% of the training set's arc executions"))
    for d in sorted(glob.glob(os.path.join(table, "*"))):
        g = glob.glob(os.path.join(d, "*.gcda"))
        if not g: continue
        h = heat(g[0]); rare = {k: v for k, v in h.items() if tr.get(k, 0) < 1e-4}
        for k, v in rare.items(): under[k] += v
        top = sorted(rare.items(), key=lambda x: -x[1])[:4]
        print("%-18s %8.2f %8.2f  %s" % (os.path.basename(d), 100 * sum(v for k, v in h.items() if k not in tr), 100 * sum(rare.values()), ", ".join("%s %.1f%%" % (names.get(k, "#%d" % k), 100 * v) for k, v in top)))
    print("\nunder-trained over the table (sum of the programs' shares; the training set's share):")
    for k, v in under.most_common(30): print("  %6.1f%%  %s (%.4f%%)" % (100 * v, names.get(k, "#%d" % k), 100 * tr.get(k, 0)))


def canon(p):
    _, runs, _, fns = parse(p)
    return runs, {f.ident: (f.csum, {k: (v if k not in (TOPN, INDIR) else [(t, sorted(m.items())) for t, m in v]) for k, v in f.ctr.items() if v}) for f in fns}


def main(a):
    if len(a) >= 2 and a[0] == "info":
        for p in a[1:]:
            _, runs, summax, fns = parse(p)
            print("%s: runs %d, sum_max %d, functions %d, with counts %d, arc executions %d" % (p, runs, summax, len(fns), sum(1 for f in fns if weight(f)), sum(weight(f) for f in fns)))
    elif len(a) == 3 and a[0] == "same":
        x, y = canon(a[1]), canon(a[2])
        if x == y: print("same"); return 0
        d = [i for i in set(x[1]) | set(y[1]) if x[1].get(i) != y[1].get(i)]
        print("differ: runs %d / %d, functions %d / %d, %d differ" % (x[0], y[0], len(x[1]), len(y[1]), len(d))); return 1
    elif len(a) >= 3 and a[0] == "cover":
        import os
        cover(a[1], a[2], a[3] if len(a) > 3 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "rt"))
    elif len(a) >= 2 and a[0] == "hot":
        share = float(a[a.index("--share") + 1]) if "--share" in a else 1e-4
        for n in hot(a[1], share, sys.stdin.read().split()): print(n)
    elif len(a) >= 4 and a[0] == "merge":
        a = a[1:]; out, equal, keep, files = None, False, 32, []
        while a:
            if a[0] == "-o": out = a[1]; a = a[2:]
            elif a[0] == "--equal": equal = True; a = a[1:]
            elif a[0] == "--keep": keep = int(a[1]); a = a[2:]
            else: files.append(a[0]); a = a[1:]
        if not out or not files: raise SystemExit(__doc__)
        merge(files, out, equal, keep)
    else: raise SystemExit(__doc__)
    return 0


if __name__ == "__main__": sys.exit(main(sys.argv[1:]))
