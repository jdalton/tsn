#!/usr/bin/env python3
"""Attribute the symbols of an executable built with -g to their source (used by bench/size/measure.sh).
   attrib.py <exe> <tsn-dir> <top-gen-out>   prints 'brk<TAB>category<TAB>bytes<TAB>count' lines; writes the 40 largest generated functions."""
import re, subprocess, sys
exe, tsn, topf = sys.argv[1], sys.argv[2].rstrip("/") + "/", sys.argv[3]
out = subprocess.run(["nm", "-S", "--size-sort", "-l", exe], capture_output=True, text=True).stdout
cat, n, gen = {}, {}, []
for line in out.splitlines():
    f = line.split()
    if len(f) < 4: continue
    t = f[2].lower()
    if t in "buvw": continue
    sz, name = int(f[1], 16), f[3]
    m = re.search(r"\s(\S+):\d+$", line)
    file = m.group(1).replace(tsn, "") if m else ""
    if not file:
        m1 = re.match(r"_ZN(\d+)", name) or re.match(r"_R\w*?Cs\w+?_(\d+)", name)
        if m1:
            k = int(m1.group(1)); c = "rust:" + name[m1.end():m1.end() + k]
        else: c = "rust:?" if re.match(r"_R|__rust|rust_", name) else "other(no debug info)"
    elif file.endswith("out.c"):
        c = "generated (out.c)"
        if t == "t": gen.append((sz, name))
    elif "third_party/libregexp" in file: c = "libregexp"
    elif "third_party/llhttp" in file: c = "llhttp"
    elif file.startswith("rt/"): c = file
    else: c = "other:" + file.split("/")[-1]
    cat[c] = cat.get(c, 0) + sz; n[c] = n.get(c, 0) + 1
for c in cat: print("brk\t%s\t%d\t%d" % (c, cat[c], n[c]))
gen.sort(reverse=True)
open(topf, "w").write("".join("%d\t%s\n" % g for g in gen[:40]))
