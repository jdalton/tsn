#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono) for `tools/v2-gap.sh --pi`: pi's workloads profiled the way tools/v2-gap.sh profiles a
# library, v2 and Node, so that tools/v2-gap-class.py splits them by the same categories (docs/REPORT-v2pi.md §40).
#   workloads (one result directory each, under $D/res): pi-version (`--version`, REPS_VERSION=20 runs), pi-print (one print-mode
#   round against the fake model server: v2-e2e.sh case oc_text, REPS_PRINT=10), pi-tui (one TUI chat turn: case tui_chat, REPS_TUI=3)
#   Node runs cli.ts through the source resolver, as tools/pi/v2-e2e.sh does (TypeScript stripped at load: its start-up is not a
#   bundled pi's); NODE=1 runs that side too (off by default: under perf with --perf-basic-prof one `--version` took ~6 min of CPU).
#   The v2 program: split build at CFLAGS="-O2 -g -fno-omit-frame-pointer", line tables and inline records kept in the executable
#   (DEBUGSPLIT=:); BUILD_EXTRA: more environment for tsn build; SKIP_BUILD=1 reuses $D/s/prog.
#   `times`: not wall time (the TUI waits for keys, print mode for the server) but the main thread's CPU time per run (samples /
#   FREQ / runs), so v2-gap-class.py's milliseconds are CPU milliseconds of the main thread.
set -u
D=${DIR:-/data/home/census/v2gap-pi}; FREQ=${FREQ:-4000}; R=$D/res
mkdir -p $D; rm -rf $R $D/perf; mkdir -p $R $D/perf
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
if [ -z "${SKIP_BUILD:-}" ]; then
  rm -rf $D/s; mkdir -p $D/s
  env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib ${BUILD_EXTRA:-} TSN_V2_SPLIT=$D/s TSN_OUT=$D/s/main.c $TSN build tsconfig.tsn-cli.json > $D/build.log 2>&1 || { echo "build failed"; tail -n 5 $D/build.log; exit 1; }
  make -s -k -C $D/s -j16 RT=$TSN_HOME/rt CFLAGS="-O2 -g -fno-omit-frame-pointer" STACKFLAGS=-g DEBUGSPLIT=: LIBS="$(echo $(libs $D/s/main.c))" > $D/make.log 2>&1 || { echo "make failed"; grep -a ' error: \|undefined reference' $D/make.log | head; exit 1; }
  echo "built $D/s/prog"
fi
P=$D/s/prog
# perf (as tools/v2-gap.sh: Debian's linux-perf unpacked, not installed); call chains of the user's own processes need paranoid <= 1
PF=$(bash $TSN_HOME/tools/pi/perf-get.sh) || exit 1; PD=/data/home/v2gap-perf
PAR=$(cat /proc/sys/kernel/perf_event_paranoid)
[ "$PAR" -le 1 ] || sudo -n sysctl -q kernel.perf_event_paranoid=1 || { echo "cannot lower perf_event_paranoid ($PAR)"; exit 1; }
trap '[ "$PAR" -le 1 ] || sudo -n sysctl -q kernel.perf_event_paranoid=$PAR' EXIT
# the wrapper every profiled run goes through: `pw.sh <dir> <side> <program> args...` (Node gets --perf-basic-prof)
cat > $D/pw.sh <<SH
#!/bin/bash
dir=\$1; side=\$2; shift 2
[ \$side = node ] && set -- "\$1" --perf-basic-prof "\${@:2}"
exec env LD_LIBRARY_PATH=$(cat $PD/ldpath) $PD/x/usr/bin/perf record -q -e cpu-clock -F $FREQ -g -o \$dir/\$side.\$(date +%s%N).\$\$.data -- env -u LD_LIBRARY_PATH "\$@"
SH
chmod +x $D/pw.sh
NODEPI="node --import $PWD/packages/coding-agent/src/experimental/source-resolver.ts $PWD/packages/coding-agent/src/cli.ts"
sides="tsn"; [ "${NODE:-0}" = 0 ] || sides="tsn node"
# ---- the workloads
mkdir -p $D/perf/pi-version $D/perf/pi-print $D/perf/pi-tui $D/home
# (offline, a fresh home: as tools/pi/v2-e2e.sh runs pi; online, `--version` waits for the update check)
for i in $(seq ${REPS_VERSION:-20}); do
  HOME=$D/home PI_CODING_AGENT_DIR=$D/home/agent PI_OFFLINE=1 $D/pw.sh $D/perf/pi-version tsn $P --version > $D/v.tsn 2>&1 < /dev/null
  [ "${NODE:-0}" = 0 ] || HOME=$D/home PI_CODING_AGENT_DIR=$D/home/agent PI_OFFLINE=1 $D/pw.sh $D/perf/pi-version node $NODEPI --version > $D/v.node 2>&1 < /dev/null
done
[ "${NODE:-0}" = 0 ] || { cmp -s $D/v.tsn $D/v.node && echo same > $D/v.cmp || echo DIFF > $D/v.cmp; }
e2e() {   # case, reps, result directory
  for i in $(seq $2); do
    PROG=$P CASES=$1 WRAP_TSN="$D/pw.sh $D/perf/$3 tsn" WRAP_NODE="$([ "${NODE:-0}" = 0 ] || echo "$D/pw.sh $D/perf/$3 node")" \
      bash $TSN_HOME/tools/pi/v2-e2e.sh > $D/e2e.$3.log 2>&1
  done
  grep -a '^e2e:' $D/e2e.$3.log
}
e2e oc_text ${REPS_PRINT:-10} pi-print
e2e tui_chat ${REPS_TUI:-3} pi-tui
# ---- fold (tools/v2-gap-fold.py) and the per-run main-thread CPU time
for w in pi-version pi-print pi-tui; do
  mkdir -p $R/$w
  for side in $sides; do
    out=$R/$w/$([ $side = tsn ] && echo v2 || echo node).folded; : > $out; n=0
    for f in $D/perf/$w/$side.*.data; do
      [ -f $f ] || continue; n=$((n + 1))
      $PF script -i $f -F comm,pid,tid,ip,sym,symoff,dso > $f.script 2>/dev/null
      python3 $TSN_HOME/tools/v2-gap-fold.py $f.script $([ $side = tsn ] && echo $P || echo -) $f.folded && cat $f.folded >> $out
      rm -f $f.script $f.folded
    done
    rm -f /tmp/perf-*.map
    # one `times` line: the mean main-thread CPU time of a run, in µs
    python3 - "$out" "$n" "$FREQ" "$([ $side = tsn ] && echo v2 || echo node)" >> $R/$w/times <<'PY'
import sys
f, n, freq, side = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
s = sum(int(l.split("\t")[1]) for l in open(f) if l.startswith("main\t"))
print("%s 1 0 %d" % (side, s * 1e6 / freq / max(n, 1)))
PY
  done
  grep -h '^TSN2_FNSYM(' $D/s/*.c > $R/$w/v2.fnsym 2>/dev/null
done
[ -f $D/v.cmp ] && cp $D/v.cmp $R/pi-version/outcmp
for w in print tui; do grep -aq '^e2e: 1 SAME' $D/e2e.pi-$w.log 2>/dev/null && echo same > $R/pi-$w/outcmp || echo DIFF > $R/pi-$w/outcmp; done
tar czf $D/res.tgz -C $D res && echo "__GAPPI__ $D/res.tgz"
