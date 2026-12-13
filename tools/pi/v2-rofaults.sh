#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): which read-only data a pi run faults in, and from where (REPORT-v2pi §41).
#   PROG (default /data/home/census/v2fp-split/prog, the footprint build), ARGS (default --version)
# perf records every page fault with its data address (perf record -e page-faults -d); each address is named by the symbol
# that holds it (nm of PROG), grouped by symbol prefix, with the code that faulted (the sample's ip symbol).
set -u
P=${PROG:-/data/home/census/v2fp-split/prog}; D=/data/home/census/rofaults; rm -rf $D; mkdir -p $D
PF=$(bash $TSN_HOME/tools/pi/perf-get.sh) || exit 1
PAR=$(cat /proc/sys/kernel/perf_event_paranoid); [ "$PAR" -le 1 ] || sudo -n sysctl -q kernel.perf_event_paranoid=1
trap '[ "$PAR" -le 1 ] || sudo -n sysctl -q kernel.perf_event_paranoid=$PAR' EXIT
mkdir -p $D/home
HOME=$D/home PI_OFFLINE=1 $PF record -q -e page-faults -c 1 -d -o $D/pf.data -- $P ${ARGS:---version} > /dev/null 2>&1 < /dev/null
$PF script -i $D/pf.data -F addr,ip 2>/dev/null > $D/pf.txt
nm -n --defined-only $P > $D/nm.txt
readelf -SW $P | awk '$2 ~ /^\./ || $2 ~ /^tsn2/ {print $2, $4, $6}' > $D/sec.txt
python3 - $D <<'PY'
import bisect, collections, re, sys
d = sys.argv[1]
syms = []
for l in open(d + "/nm.txt"):
    t = l.split()
    if len(t) == 3: syms.append((int(t[0], 16), t[2]))
syms.sort(); addrs = [a for a, _ in syms]
secs = [(int(a, 16), int(a, 16) + int(s, 16), n) for n, a, s in (l.split() for l in open(d + "/sec.txt"))]
def sec(a):
    for lo, hi, n in secs:
        if lo <= a < hi: return n
    return "?"
def grp(n):
    m = re.match(r"^([A-Za-z]+_?|[A-Za-z]+)", n); return m.group(1) if m else n
by = collections.Counter(); who = collections.defaultdict(collections.Counter); pages = collections.defaultdict(set)
for l in open(d + "/pf.txt"):
    t = l.split()
    if len(t) < 2: continue
    try: a = int(t[0], 16)
    except ValueError: continue
    try:
        ip = int(t[1], 16); j = bisect.bisect_right(addrs, ip) - 1; code = syms[j][1] if j >= 0 and ip < 0x7f0000000000 else "(lib)"
    except ValueError:
        code = "?"
    s = sec(a)
    if s not in (".rodata", ".data.rel.ro", "tsn2_src", "tsn2_srcz", "tsn2_ptab", "tsn2_fns"): continue
    i = bisect.bisect_right(addrs, a) - 1
    n = syms[i][1] if i >= 0 else "?"
    g = "%s %s" % (s, grp(n)); by[g] += 1; who[g][code] += 1; pages[g].add(a >> 12)
for g, n in by.most_common(15):
    print("%5d faults %5d pages  %-28s  from: %s" % (n, len(pages[g]), g, ", ".join("%s %d" % kv for kv in who[g].most_common(5))))
PY
