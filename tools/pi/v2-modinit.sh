#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): what each module init of pi's cli costs at startup, and what keeps it from being
# static (REPORT-v2mod round 2): machine-code bytes of the init function (nm -S), its wall time, GC bytes allocated, malloc
# growth and page faults during its call in main (inclusive: CommonJS modules it loads, functions it calls), `--version`.
#   TOP (default 30), SKIP_BUILD=1, JOBS (16). The split directory /data/home/census/v2mod-on is shared with v2-modtable.sh.
set -u
JOBS=${JOBS:-16}; S=/data/home/census/v2mod-on
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
mk() { make -s -k -C $S -j$JOBS RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $(libs $S/main.c))" > $S.make 2>&1 || { echo "make failed"; grep -a ' error: \|undefined reference' $S.make | head; exit 1; }; }
if [ -z "${SKIP_BUILD:-}" ]; then
  mkdir -p $S; rm -f $S/rt.o
  env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_V2_STATS=static ${BUILD_EXTRA:-} TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $S.log 2>&1 || { echo "build failed"; tail -5 $S.log; exit 1; }
  mk
  nm -S $S/prog > $S.nm; cp $S/prog $S.prog
  # the profiling link: main.c with a probe before each init call
  cp $S/main.c $S.main.c
  python3 -I - $S/main.c <<'PY'
import re, sys
p = sys.argv[1]; s = open(p).read()
probe = '''#include <malloc.h>
#include <sys/resource.h>
#include <time.h>
static struct { unsigned long long id, ns, gc, m; long flt; } tp_[8192]; static int ntp_;
static __attribute__((noinline)) void tp(unsigned long long id) {
  struct timespec t; struct rusage r; getrusage(RUSAGE_SELF, &r); clock_gettime(CLOCK_MONOTONIC, &t); struct mallinfo2 m = mallinfo2();
  tp_[ntp_].id = id; tp_[ntp_].ns = t.tv_sec * 1000000000ull + t.tv_nsec; tp_[ntp_].flt = r.ru_minflt; tp_[ntp_].m = m.uordblks + m.hblkhd;
  tp_[ntp_++].gc = tsn2_gc.alloc_bytes + tsn2_gc.young_bytes + (size_t)(tsn2_gc.top - tsn2_gc.hole_start);
}
static void tpdump(void) { const char *o = getenv("TP_OUT"); FILE *f = o ? fopen(o, "w") : NULL; if (!f) return;
  for (int i = 0; i + 1 < ntp_; i++) fprintf(f, "%016llx\\t%llu\\t%llu\\t%lld\\t%ld\\n", tp_[i].id, tp_[i+1].ns - tp_[i].ns, tp_[i+1].gc - tp_[i].gc, (long long)(tp_[i+1].m - tp_[i].m), tp_[i+1].flt - tp_[i].flt);
  fclose(f); }
'''
s = s.replace("__attribute__((hot)) int main(", probe + "__attribute__((hot)) int main(", 1)
s = s.replace("  tsn2_start(argc, argv);\n", "  atexit(tpdump); tp(1); tsn2_start(argc, argv); tp(2);\n", 1)
s = re.sub(r"  tsn2_tla_main = f_([0-9a-f]{16})", r"  tp(0x\1ull); tsn2_tla_main = f_\1", s)
open(p, "w").write(s)
PY
  mk; mv $S/prog $S.tp; cp $S.main.c $S/main.c; cp $S.prog $S/prog; sleep 1; touch $S/main.o; touch $S/prog
fi
for i in 1 2 3 4 5; do TP_OUT=$S.tp.$i.txt $S.tp --version > /dev/null; done
python3 -I - $S.log $S.nm ${TOP:-30} $S.tp.{1,2,3,4,5}.txt <<'PY'
import sys
log, nm, top = sys.argv[1], sys.argv[2], int(sys.argv[3])
why = {}
for l in open(log, errors="replace"):
    f = l.rstrip("\n").split("\t")
    if f[0] == "v2 static-init": why[f[1]] = (f[2], f[3])
text = {}
for l in open(nm):
    f = l.split()
    if len(f) == 4 and f[3].startswith("f_"): text[f[3][2:18]] = text.get(f[3][2:18], 0) + int(f[1], 16)
cost = {}
for p in sys.argv[4:]:
    for l in open(p):
        i, ns, gc, m, flt = l.split("\t")
        c = (int(ns), int(gc), int(m), int(flt))
        if i not in cost or c[0] < cost[i][0]: cost[i] = c
def short(p):
    for k in ("/pi-mono/", "/tsn/"):
        if k in p: p = p.split(k)[-1]
    return p[-70:]
rows = [(i, short(w[0]), w[1], text.get(i, 0), *cost.get(i, (0, 0, 0, 0))) for i, w in why.items()]
tot = [sum(r[k] for r in rows) for k in range(3, 8)]
print(f"static {sum(r[2] == 'static' for r in rows)} / {len(rows)}; non-static inits: .text {tot[0]/1e6:.2f} MB, {tot[1]/1e6:.1f} ms, gc {tot[2]/1e6:.2f} MB, malloc {tot[3]/1e6:.2f} MB, faults {tot[4]}")
for k in ("0000000000000001", "0000000000000002"): print("  startup", k[-1], cost.get(k))
by = {}
for r in rows:
    b = by.setdefault(r[2], [0] * 6); b[0] += 1
    for k in range(5): b[k + 1] += r[3 + k]
print("by blocker: n  .text KB  ms  gc KB  malloc KB  faults")
for w, b in sorted(by.items(), key=lambda x: -x[1][2])[:25]: print(f"  {b[0]:5} {b[1]/1e3:8.0f} {b[2]/1e6:7.2f} {b[3]/1e3:7.0f} {b[4]/1e3:7.0f} {b[5]:6}  {w[:80]}")
for nme, k in (("time", 4), ("text", 3), ("gc", 5), ("faults", 7)):
    print(f"-- top {top} by {nme}: .text KB, ms, gc KB, malloc KB, faults")
    for r in sorted(rows, key=lambda r: -r[k])[:top]: print(f"  {r[3]/1e3:7.1f} {r[4]/1e6:7.3f} {r[5]/1e3:7.0f} {r[6]/1e3:7.0f} {r[7]:5}  {r[1]}  [{r[2][:60]}]")
PY
