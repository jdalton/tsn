#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): like tools/pi/cli-build.sh, but the C is written as translation units
# (`tsn build --units`, src/codegen/units.rs) and compiled in parallel by tools/cc-units.sh (object cache shared on the machine), which
# is much faster than gcc on the ~80 MB single out.c. Then `--help`, `--version` and the print mode (tools/pi/print-run.sh) are
# compared with Node byte for byte. Output dir: /data/home/census/pim2-out (prog, *.node / *.tsn outputs; the units in u/).
#   OPT=-O1 (default) / -O0 / -O2
set -u
O=/data/home/census/pim2-out; mkdir -p $O
U=$O/u; rm -rf $U
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
echo "== tsn build --units $(date -u +%T)"
# TSN_NO_TYPECHECK: see cli-build.sh
env TSN_NO_TYPECHECK=1 /usr/bin/time -f "tsn build: %e s, %M KB" $TSN build tsconfig.tsn-cli.json --units $U > $O/build.log 2>&1
rc=$?
echo "tsn build exit=$rc; $(grep -c . $O/build.log) log lines"
if [ $rc != 0 ]; then head -c 20000 $O/build.log | head -60; exit 1; fi
echo "== cc-units ${OPT:--O1} $(date -u +%T)"
rm -f $O/prog
/usr/bin/time -f "cc-units: %e s, %M KB" bash $TSN_HOME/tools/cc-units.sh $U $O/prog ${OPT:--O1} -DTSN_USE_ZLIB -lz > $O/cc.log 2>&1 || { grep -a " error: " $O/cc.log | head -40; tail -5 $O/cc.log; exit 1; }
tail -2 $O/cc.log
NODE="node --import ./packages/coding-agent/src/experimental/source-resolver.ts packages/coding-agent/src/cli.ts"
fail=0
for args in "--help" "--version"; do
  n=$(echo $args | tr -d ' -')
  $NODE $args > $O/$n.node 2>&1; echo "node $args exit=$?" > $O/$n.node.rc
  $O/prog $args > $O/$n.tsn 2>&1; echo "tsn $args exit=$?"
  if cmp -s $O/$n.node $O/$n.tsn; then echo "SAME: $args ($(wc -c < $O/$n.node) bytes)"; else echo "DIFF: $args"; diff $O/$n.node $O/$n.tsn | head -30; fail=1; fi
done
echo "== print mode $(date -u +%T)"
bash $TSN_HOME/tools/pi/print-run.sh || fail=1
exit $fail
