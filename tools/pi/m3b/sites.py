import re, sys, collections
s = open(sys.argv[1], 'rb').read().decode('latin1')
c = collections.Counter()
for m in re.finditer(r'not supported by tsn: ((?:[^"\\]|\\.)*)"', s):
    raw = m.group(1)
    b = re.sub(r'\\([0-7]{3})', lambda x: chr(int(x.group(1), 8)), raw).replace('\\"', '"').replace('\\\\', '\\')
    t = b.encode('latin1').decode('utf8', 'replace')
    t = re.sub(r'/data/home/census/[^ ]*?/tsn/lib/npm/_src/', '', t)
    c[t[:240]] += 1
for k, v in sorted(c.items(), key=lambda x: x[0].rsplit('(', 1)[-1]):
    print(v, k)
