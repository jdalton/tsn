#!/usr/bin/env python3
"""ago-rtheat.py — the runtime's own heat (docs/ago-v2.md "Runtime heat"), from runtime function entry counts.

Input: `FCNT <program> <function> <count>` lines (tools/v2-libab.sh FCNT=1: every runtime function of the program's
executable, -finstrument-functions on the rt headers only; 0 = present but never entered).

  ago-rtheat.py FILE...                      summary: per program the runtime functions present / entered, the union
  ago-rtheat.py --apply RTDIR FILE...        mark the runtime's definitions in RTDIR/*.h: TSN2_RCOLD on the functions
                                             present in some program and entered in none, TSN2_RHOT on those with at
                                             least HOT (default 1%) of some program's runtime entries (old marks removed)
  ago-rtheat.py --tail DIR FILE...           per program DIR/<program>.h: the runtime functions it has but never entered,
                                             redeclared cold (appended to the generated C: tools/v2-libab.sh TAILB=DIR)
  ago-rtheat.py --clear RTDIR                remove the marks
Options: --rt RTDIR (the headers whose definitions count, default rt), --hot FRACTION.
"""
import collections, glob, os, re, sys

DEF = re.compile(r"^(TSN2_FN|TSN2_HOT|TSN2_FNS|static)\b(.*)$")
NAME = re.compile(r"\b([A-Za-z_]\w*)\s*\(")
MARK = re.compile(r" TSN2_R(COLD|HOT)\b")
SKIP = {"__attribute__", "__typeof__", "sizeof", "TSN2_I", "__builtin_expect", "aligned", "noinline", "noclone", "cold", "hot"}


def defs(rt):
    """{function name: [(file, line index)]} of the definitions (and prototypes) at file scope in rt/*.h"""
    out = collections.defaultdict(list)
    for f in sorted(glob.glob(os.path.join(rt, "*.h"))):
        for i, l in enumerate(open(f, encoding="utf-8", errors="replace").read().split("\n")):
            m = DEF.match(l)
            if not m or "(" not in l or "=" in l.split("(")[0]:
                continue
            body = re.sub(r"__attribute__\s*\(\(.*?\)\)", " ", m.group(2))
            n = NAME.search(body)
            if n and n.group(1) not in SKIP:
                out[n.group(1)].append((f, i))
    return out


def load(files):
    c = collections.defaultdict(dict)  # program -> name -> count
    for f in files:
        for l in open(f, errors="replace"):
            p = l.split()
            if len(p) == 4 and p[0] == "FCNT" and p[3].isdigit():
                n = p[2].split(".")[0]
                c[p[1]][n] = c[p[1]].get(n, 0) + int(p[3])
    return c


def classify(c, names, hot):
    present, entered, hotset = set(), set(), set()
    for prog, m in c.items():
        tot = sum(v for n, v in m.items() if n in names) or 1
        for n, v in m.items():
            if n not in names:
                continue
            present.add(n)
            if v:
                entered.add(n)
            if v >= hot * tot:
                hotset.add(n)
    return present - entered, hotset, present, entered


def mark(rt, names, cold, hotset, clear=False):
    files = collections.defaultdict(dict)
    for n, ls in names.items():
        k = None if clear else ("COLD" if n in cold else "HOT" if n in hotset else None)
        for f, i in ls:
            files[f][i] = k
    changed = 0
    for f in sorted(glob.glob(os.path.join(rt, "*.h"))):
        t = open(f, encoding="utf-8").read().split("\n")
        old = list(t)
        for i, l in enumerate(t):
            if MARK.search(l) and DEF.match(l):
                t[i] = l = MARK.sub("", l, count=1)
            k = files.get(f, {}).get(i)
            if k:
                m = DEF.match(l)
                t[i] = m.group(1) + " TSN2_R" + k + m.group(2)
        if t != old:
            open(f, "w", encoding="utf-8").write("\n".join(t))
            changed += 1
    return changed


def main(a):
    rt, hot, mode, arg = "rt", 0.01, None, None
    files = []
    i = 0
    while i < len(a):
        if a[i] in ("--apply", "--tail", "--clear"):
            mode, arg = a[i], a[i + 1]; i += 2
        elif a[i] == "--rt":
            rt = a[i + 1]; i += 2
        elif a[i] == "--hot":
            hot = float(a[i + 1]); i += 2
        else:
            files.append(a[i]); i += 1
    if mode == "--clear":
        names = defs(arg)
        print("unmarked %d files" % mark(arg, names, set(), set(), clear=True))
        return
    names = defs(arg if mode == "--apply" else rt)
    c = load(files)
    cold, hotset, present, entered = classify(c, names, hot)
    for prog in sorted(c):
        m = {n: v for n, v in c[prog].items() if n in names}
        print("%-16s runtime functions %5d entered %5d (%.0f%%), entries %d" % (prog, len(m), sum(1 for v in m.values() if v),
              100.0 * sum(1 for v in m.values() if v) / max(1, len(m)), sum(m.values())))
    print("union: defined %d, present %d, entered %d, cold (present, never entered) %d, hot %d" % (len(names), len(present), len(entered), len(cold), len(hotset)))
    if mode == "--apply":
        print("marked %d files" % mark(arg, names, cold, hotset))
    elif mode == "--tail":
        os.makedirs(arg, exist_ok=True)
        for prog, m in c.items():
            z = sorted(n for n, v in m.items() if n in names and not v)
            with open(os.path.join(arg, prog + ".h"), "w") as o:
                o.write("// ago-rtheat.py: runtime functions %s never entered (cold)\n" % prog)
                for n in z:
                    o.write("static __typeof__(%s) %s __attribute__((cold));\n" % (n, n))


if __name__ == "__main__":
    main(sys.argv[1:])
