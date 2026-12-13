#!/usr/bin/env python3
"""Which program code one run executes, in .text bytes (tools/pi/v2-text-exec.sh; REPORT-v2pi §24):
  text-exec-report.py <fntable.tsv> <counts.raw of the run> <nm -S of the -O2 prog (address order or not)>
A generated function counts as executed when its direct entry ran (TSN_V2_FN_COUNT); its bytes are those of its symbols
f_/e_/c_/r_<id> and gcc's clones (.cold parts excluded from the page / window coverage: they rarely run).
Prints: the executed bytes (inits / other), the top 30 functions by bytes, bytes by category (module group × init), and how
many 4 KB pages and 64 KB windows of .text contain executed program code (the kernel's fault-around maps the 64 KB window
around a faulting page when the file's pages are cached, so a window touched once is resident)."""
import re
import sys
from collections import defaultdict

SYM = re.compile(r"^([a-z]+)_([0-9a-f]{16})(\..*)?$")


def main():
    tab, cnts, nmp = sys.argv[1:4]
    t = {}
    for line in open(tab, encoding="utf-8", errors="replace"):
        f = line.rstrip("\n").split("\t")
        if len(f) >= 10:
            t[f[0]] = dict(module=f[1], name=f[2], init=f[5] == "1")
    cnt = defaultdict(int)
    for line in open(cnts, encoding="utf-8", errors="replace"):
        f = line.split("\t", 2)
        if len(f) >= 2 and f[1].isdigit():
            cnt[f[0]] += int(f[1])
    ran = {i for i, c in cnt.items() if c > 0}
    size = defaultdict(int)
    ranges = defaultdict(list)  # id -> [(addr, size, cold)]
    text_lo, text_hi, other = None, 0, 0
    for line in open(nmp, errors="replace"):
        f = line.split()
        if len(f) != 4 or f[2] not in "tTwW":
            continue
        a, n = int(f[0], 16), int(f[1], 16)
        text_lo = a if text_lo is None else min(text_lo, a)
        text_hi = max(text_hi, a + n)
        m = SYM.match(f[3])
        if m and m.group(1) in ("f", "e", "c", "r"):
            size[m.group(2)] += n
            ranges[m.group(2)].append((a, n, ".cold" in (m.group(3) or "")))
        else:
            other += n
    def cat(i):
        mod = t.get(i, {}).get("module", "?")
        if mod.startswith("tsn:/lib/") or (("/lib/js/" in mod or "/lib/node/" in mod) and "/node_modules/" not in mod):
            g = "lib"
        elif "node_modules/" in mod:
            p = mod.split("node_modules/")[-1].split("/")
            g = "npm " + ("/".join(p[:2]) if p[0].startswith("@") else p[0])
        elif "/packages/" in mod:
            g = "pi " + mod.split("/packages/")[-1].split("/")[0]
        else:
            g = "other"
        return g
    miss = sum(1 for i in size if i not in cnt)
    if miss > len(size) // 100:
        sys.exit(f"{miss} of {len(size)} functions have no counter in {cnts}: the counting build is broken")
    tot = sum(size[i] for i in ran)
    ini = sum(size[i] for i in ran if t.get(i, {}).get("init"))
    allb = sum(size.values())
    print(f"program functions: {len(size)} with code, {allb / 1e6:.1f} MB; runtime and other .text symbols: {other / 1e6:.1f} MB")
    print(f"executed at this run: {len(ran)} functions, {tot / 1e6:.2f} MB of .text (module inits {sum(1 for i in ran if t.get(i, {}).get('init'))}, {ini / 1e6:.2f} MB; other functions {(tot - ini) / 1e6:.2f} MB)")
    print("\ntop 30 executed functions by .text bytes:\n| bytes | entries | init | module | name |\n|---|---|---|---|---|")
    for i in sorted(ran, key=lambda i: -size[i])[:30]:
        e = t.get(i, {})
        print(f"| {size[i]} | {cnt[i]} | {'yes' if e.get('init') else ''} | {e.get('module', '?')[-70:]} | {e.get('name', '?')[:40]} |")
    by = defaultdict(lambda: [0, 0, 0, 0])
    for i in ran:
        b = by[cat(i)]
        k = 0 if t.get(i, {}).get("init") else 2
        b[k] += 1
        b[k + 1] += size[i]
    print("\nexecuted .text by category:\n| category | inits | init bytes | functions | function bytes |\n|---|---|---|---|---|")
    for g, b in sorted(by.items(), key=lambda kv: -(kv[1][1] + kv[1][3]))[:25]:
        print(f"| {g} | {b[0]} | {b[1] / 1e6:.2f} MB | {b[2]} | {b[3] / 1e6:.2f} MB |")
    pages, wins = set(), set()
    for i in ran:
        for a, n, cold in ranges[i]:
            if cold:
                continue
            for p in range(a >> 12, ((a + max(n, 1) - 1) >> 12) + 1):
                pages.add(p)
                wins.add(p >> 4)
    print(f"\ncoverage of .text ({(text_hi - (text_lo or 0)) / 1e6:.1f} MB) by executed program code: {len(pages)} pages of 4 KB = {len(pages) * 4096 / 1e6:.1f} MB; "
          f"{len(wins)} windows of 64 KB = {len(wins) * 65536 / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
