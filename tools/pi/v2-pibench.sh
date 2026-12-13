#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): pi as a whole, v2 against Node and Bun — wall time, CPU time and peak RSS of the pi
# process for `--version`, one print round, one TUI chat turn and the 40 e2e cases; v2's executable size and .text.
#   tools/pi/v2-pibench.sh
#   REPS_VERSION=20 REPS_PRINT=10 REPS_TUI=3 REPS_E2E=1; SIDES="v2 node nodeb bun bunc" (default: all); SKIP_BUILD=1 reuses $D;
#   V2B_MAKE="<make variables>": one more side, v2b = v2's units with the runtime unit rebuilt with them (SIDES="v2 v2b ...");
#   BUILD_EXTRA: more environment for tsn build; LOCK=1 (default): everything, the builds too, under the bench machine's lock
#   (/tmp/tsn-bench.lock, as tools/v2-libbench.sh), so timings never overlap another measurement
# Sides (each must print what Node from source prints: --version compared, every e2e case compared by tools/pi/v2-e2e.sh):
#   v2     pi's split build at -O2 (as tools/pi/v2-footprint.sh), the program run directly
#   node   Node on cli.ts through pi's source resolver (TypeScript stripped at load), as v2-e2e.sh runs it
#   nodeb  Node on a single-file bundle of cli.ts (`bun build --target=node`, as the library table's Node column)
#   bun    Bun on cli.ts (Bun strips the types itself)
#   bunc   `bun build --compile` of cli.ts (pi's own release binary is made that way, package.json "build:binary")
# The bundle and bunc sit in $D/pkg with pi's package files (package.json, themes, assets, export-html), as pi's build lays them out.
# Times: each pi process through tools/pi/v2-pitime.py (wall, user+sys, ru_maxrss). TUI wall time is mostly the driver's
# quiet waits (1.5 s before each key, tools/pi/v2-e2e.sh): compare its CPU time. Output: one table (`pitable`).
set -u
D=${DIR:-/data/home/census/v2pibench}; SIDES=${SIDES:-v2 node nodeb bun bunc}
if [ "${LOCK:-1}" = 1 ]; then exec 9> /tmp/tsn-bench.lock; echo "waiting for the bench lock"; flock 9; echo "bench lock held"; fi
mkdir -p /data/home/.tsn-active; touch /data/home/.tsn-active/pibench-$$; trap 'rm -f /data/home/.tsn-active/pibench-$$' EXIT
PA=$PWD/packages/coding-agent
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
if [ -z "${SKIP_BUILD:-}" ]; then
  rm -rf $D; mkdir -p $D/s $D/pkg
  /usr/bin/time -f "%e s, %M KB" -o $D/t.txt env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib ${BUILD_EXTRA:-} TSN_V2_SPLIT=$D/s TSN_OUT=$D/s/main.c $TSN build tsconfig.tsn-cli.json > $D/build.log 2>&1 || { echo "build failed"; tail -5 $D/build.log; exit 1; }
  echo "tsn build: $(cat $D/t.txt)"
  /usr/bin/time -f "%e s, %M KB" -o $D/t.txt make -s -k -C $D/s -j16 RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $(libs $D/s/main.c))" > $D/make.log 2>&1 || { echo "make failed"; grep -a ' error: \|undefined reference' $D/make.log | head; exit 1; }
  echo "make -j16 -O2: $(cat $D/t.txt)"
  # side v2b: the same units, the runtime unit rebuilt with V2B_MAKE's make variables (e.g. the runtime PGO: RTPROF=<file.gcda>)
  if [ -n "${V2B_MAKE:-}" ]; then
    rm -rf $D/s2; cp -r $D/s $D/s2; rm -f $D/s2/rt.o $D/s2/prog $D/s2/prog.debug
    make -s -k -C $D/s2 -j16 RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $(libs $D/s/main.c))" $V2B_MAKE > $D/make2.log 2>&1 || { echo "make (v2b) failed"; grep -a ' error: \|undefined reference' $D/make2.log | head; exit 1; }
    echo "v2b ($V2B_MAKE): .text $(size -A $D/s2/prog | awk '$1 == ".text" { print $2 }') bytes; v2: $(size -A $D/s/prog | awk '$1 == ".text" { print $2 }')"
  fi
  # pi's package files next to the bundle and the Bun binary (package.json "copy-binary-assets")
  cp $PA/package.json $PA/README.md $PA/CHANGELOG.md $D/pkg/ 2>/dev/null; cp -r $PA/docs $PA/examples $D/pkg/ 2>/dev/null
  mkdir -p $D/pkg/theme $D/pkg/assets $D/pkg/export-html/vendor
  cp $PA/src/modes/interactive/theme/*.json $D/pkg/theme/; cp $PA/src/modes/interactive/assets/*.png $D/pkg/assets/ 2>/dev/null
  cp $PA/src/core/export-html/template.html $D/pkg/export-html/; cp $PA/src/core/export-html/vendor/*.js $D/pkg/export-html/vendor/ 2>/dev/null
  cp $PWD/node_modules/@silvia-odwyer/photon-node/photon_rs_bg.wasm $D/pkg/ 2>/dev/null
  mkdir -p $D/pkg/dist/core; cp -r $D/pkg/export-html $D/pkg/dist/core/   # (the bundle's --export reads dist/core/export-html/)
  (cd $PA && bun build src/cli.ts --target=node --format=esm --outfile $D/pkg/cli.mjs > $D/bundle.log 2>&1) || { echo "bun build (bundle) failed:"; tail -5 $D/bundle.log; }
  (cd $PA && bun build --compile src/cli.ts --outfile $D/pkg/pi > $D/bunc.log 2>&1) || { echo "bun build --compile failed:"; tail -5 $D/bunc.log; }
fi
P=$D/s/prog
NODE=/data/home/node24/bin/node
# one executable per side (v2-e2e.sh runs PROG as the side under test)
mkdir -p $D/sides
cat > $D/sides/node <<SH
#!/bin/bash
exec $NODE --import $PA/src/experimental/source-resolver.ts $PA/src/cli.ts "\$@"
SH
cat > $D/sides/nodeb <<SH
#!/bin/bash
exec $NODE $D/pkg/cli.mjs "\$@"
SH
cat > $D/sides/bun <<SH
#!/bin/bash
exec bun $PA/src/cli.ts "\$@"
SH
ln -sf $P $D/sides/v2; ln -sf $D/pkg/pi $D/sides/bunc
[ -n "${V2B_MAKE:-}" ] && [ -x $D/s2/prog ] && ln -sf $D/s2/prog $D/sides/v2b
chmod +x $D/sides/*
echo "pi-mono $(git log --oneline -1 | cut -c1-50); $(uname -n); node $($NODE --version); bun $(bun --version); $(date -u +%Y-%m-%dT%H:%MZ)"
R=$D/res; rm -rf $R; mkdir -p $R
TW="python3 -I $TSN_HOME/tools/pi/v2-pitime.py"
# --version (offline, a fresh home, stdin closed: as v2-gap-pi.sh)
mkdir -p $D/home
for s in $SIDES; do
  [ -x $D/sides/$s ] || { echo "$s: not built"; continue; }
  for i in $(seq ${REPS_VERSION:-20}); do
    HOME=$D/home PI_CODING_AGENT_DIR=$D/home/agent PI_OFFLINE=1 $TW $R/version.$s $D/sides/$s --version > $D/v.$s 2>&1 < /dev/null
  done
done
for s in $SIDES; do [ -f $D/v.$s ] && { cmp -s $D/v.$s $D/v.node && echo same > $R/version.$s.cmp || echo DIFF > $R/version.$s.cmp; }; done
# e2e (tools/pi/v2-e2e.sh): Node from source is its reference side; each other side is its PROG. The node runs of the v2 pass are
# timed as the node side.
e2e() {   # <side> <log name> <reps> [CASES]
  local s=$1 n=$2 reps=$3; shift 3
  for i in $(seq $reps); do
    if [ $s = node ]; then continue; fi
    env "$@" $(case $s in nodeb|bunc) echo E2E_PKG=$D/pkg;; esac) PROG=$D/sides/$s WRAP_TSN="$TW $R/$n.$s" WRAP_NODE="$([ $s = v2 ] && echo "$TW $R/$n.node")" bash $TSN_HOME/tools/pi/v2-e2e.sh > $D/e2e.$n.$s.$i.log 2>&1
    grep -a '^e2e:' $D/e2e.$n.$s.$i.log | sed "s/^/$n $s: /" >> $R/e2e.cmp
  done
}
for s in $SIDES; do
  [ -x $D/sides/$s ] || continue
  e2e $s print ${REPS_PRINT:-10} CASES=oc_text
  e2e $s tui ${REPS_TUI:-3} CASES=tui_chat
  e2e $s all ${REPS_E2E:-1}
done
# the table: per workload and side, the median wall / CPU / RSS of a pi process (e2e 40: the sums over its processes, RSS the max)
python3 -I - $R "$SIDES" $P <<'PY' | tee $R/pitable
import os, sys, statistics, subprocess
R, sides, prog = sys.argv[1], sys.argv[2].split(), sys.argv[3]
def rows(n, s):
    p = "%s/%s.%s" % (R, n, s)
    return [list(map(float, l.split())) for l in open(p)] if os.path.exists(p) else []
def med(n, s, k):
    r = rows(n, s); return statistics.median(x[k] for x in r) if r else None
cmp = open(R + "/e2e.cmp").read().splitlines() if os.path.exists(R + "/e2e.cmp") else []
def ok(n, s):
    if n == "version":
        p = "%s/version.%s.cmp" % (R, s); return open(p).read().strip() if os.path.exists(p) else "-"
    if s == "node": return "ref"
    ls = [l for l in cmp if l.startswith("%s %s:" % (n, s))]
    if not ls: return "-"
    return "same" if all(" 0 DIFF" in l for l in ls) else "DIFF"
f = lambda x, d=0: "-" if x is None else ("%.*f" % (d, x))
print("pi, %s; median of the runs of a pi process (e2e 40: the sum over all its pi processes, RSS the largest)" % os.uname().nodename)
print("%-26s" % "workload / metric" + "".join("%10s" % s for s in sides) + "%10s%10s" % ("v2/node", "v2/nodeb"))
W = [("version", "pi --version"), ("print", "one print round (oc_text)"), ("tui", "one TUI turn (tui_chat)")]
for n, title in W:
    for k, lab, d in ((0, "wall ms", 1), (1, "CPU ms", 1), (2, "peak RSS KB", 0)):
        v = {s: med(n, s, k) for s in sides}
        r = lambda a, b: "%.2f" % (v[a] / v[b]) if v.get(a) and v.get(b) else "-"
        print("%-26s" % ("%s: %s" % (n, lab)) + "".join("%10s" % f(v[s], d) for s in sides) + "%10s%10s" % (r("v2", "node"), r("v2", "nodeb")))
    print("%-26s" % ("%s: output" % n) + "".join("%10s" % ok(n, s) for s in sides))
v = {}
for s in sides:
    r = rows("all", s); v[s] = (sum(x[0] for x in r), sum(x[1] for x in r), max([x[2] for x in r] or [0]), len(r)) if r else None
for k, lab in ((0, "wall ms (sum)"), (1, "CPU ms (sum)"), (2, "peak RSS KB (max)"), (3, "pi processes")):
    rr = lambda a, b: "%.2f" % (v[a][k] / v[b][k]) if v.get(a) and v.get(b) and k < 3 else "-"
    print("%-26s" % ("e2e 40: %s" % lab) + "".join("%10s" % (f(v[s][k]) if v[s] else "-") for s in sides) + "%10s%10s" % (rr("v2", "node"), rr("v2", "nodeb")))
print("%-26s" % "e2e 40: cases same" + "".join("%10s" % (next((l.split(": ", 1)[1].split()[1] for l in cmp if l.startswith("all %s:" % s)), "-") if s != "node" else "ref") for s in sides))
# geomean of v2/node and v2/nodeb over the wall and RSS lines (version, print wall; tui CPU; e2e wall; RSS of all four)
import math
def g(b):
    xs = []
    for n in ("version", "print"):
        xs.append((med(n, "v2", 0), med(n, b, 0)))
    xs.append((med("tui", "v2", 1), med("tui", b, 1)))
    if v.get("v2") and v.get(b): xs.append((v["v2"][0], v[b][0]))
    t = [a / c for a, c in xs if a and c]
    xs = [(med(n, "v2", 2), med(n, b, 2)) for n in ("version", "print", "tui")]
    if v.get("v2") and v.get(b): xs.append((v["v2"][2], v[b][2]))
    m = [a / c for a, c in xs if a and c]
    gm = lambda l: math.exp(sum(map(math.log, l)) / len(l)) if l else 0
    return "time %.2f (%d), RSS %.2f (%d)" % (gm(t), len(t), gm(m), len(m))
for b in sides:
    if b != "v2": print("geomean v2/%s: %s" % (b, g(b)))
def sz(p):
    try: return os.path.getsize(p)
    except OSError: return 0
st = subprocess.run(["bash", "-c", "strip -o %s.stripped %s && stat -c %%s %s.stripped" % (prog, prog, prog)], capture_output=True, text=True).stdout.strip()
txt = subprocess.run(["bash", "-c", "size -A %s | awk '$1 == \".text\" { print $2 }'" % prog], capture_output=True, text=True).stdout.strip()
print("v2 executable: %d bytes, stripped %s, .text %s (+ prog.debug %d); bunc %d bytes; node binary %d, bun binary %d" % (
    sz(prog), st, txt, sz(prog + ".debug"), sz(os.path.dirname(os.path.dirname(prog)) + "/pkg/pi"), sz("/data/home/node24/bin/node"),
    sz(subprocess.run(["bash", "-c", "readlink -f $(command -v bun)"], capture_output=True, text=True).stdout.strip())))
PY
grep -a 'DIFF:' $D/e2e.*.log 2>/dev/null | cut -c1-200 | head -20
exit 0
