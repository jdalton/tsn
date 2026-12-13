#!/usr/bin/env python3
# What the .rodata bytes no symbol owns are (REPORT-v2size): printable NUL-terminated strings vs other bytes, top strings.
import subprocess, sys, re, collections
exe = sys.argv[1]
hdr = subprocess.run(['readelf', '-SW', exe], capture_output=True, text=True).stdout
for l in hdr.splitlines():
    m = re.search(r'\]\s+\.rodata\s+\S+\s+([0-9a-f]+)\s+([0-9a-f]+)\s+([0-9a-f]+)', l)
    if m: addr, off, size = (int(x, 16) for x in m.groups())
data = open(exe, 'rb').read()[off:off + size]
cov = bytearray(size)
for l in subprocess.run(['nm', '-S', '--defined-only', exe], capture_output=True, text=True).stdout.splitlines():
    p = l.split()
    if len(p) == 4:
        a, s = int(p[0], 16), int(p[1], 16)
        if addr <= a < addr + size:
            lo = a - addr; cov[lo:lo + s] = b'\1' * min(s, size - lo)
strs = collections.Counter(); sb = other = 0; i = 0
while i < size:
    if cov[i]: i += 1; continue
    j = i
    while j < size and not cov[j] and data[j] != 0: j += 1
    seg = data[i:j]
    if j < size and data[j] == 0 and len(seg) >= 2 and all(32 <= c < 127 or c in (9, 10) or c >= 0x80 for c in seg):
        sb += len(seg) + 1; strs[seg[:80]] += len(seg) + 1; i = j + 1
    else:
        other += max(1, j - i) + (1 if j < size and data[j] == 0 and j == i else 0); i = max(j, i + 1)
print(f'.rodata {size} B; no symbol: strings {sb} B, other {other} B, covered {sum(cov)} B')
for s, n in strs.most_common(40): print(n, s)
# classify strings
cls = collections.Counter()
for s, n in strs.items():
    t = s.decode('latin1')
    k = 'path' if t.startswith('/') or t.startswith('tsn:') else 'code-ish' if ('(' in t or '.' in t) else 'word'
    cls[k] += n
print(cls)
