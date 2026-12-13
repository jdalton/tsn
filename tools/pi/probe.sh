#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): build one probe program of tools/pi/probe/ (NAME, default openai-ticks) with
# v2 inside pi-mono (its node_modules), run it and Node on it against tools/pi/fake-llm.mjs (FAKE_SCRIPT), diff the output.
#   tools/remote-pi.sh -c 'NAME=openai-ticks bash $TSN_HOME/tools/pi/probe.sh'
set -u
NAME=${NAME:-openai-ticks}
D=$PWD/tsn-probe-v2pi; mkdir -p $D; O=/data/home/census/v2probe; mkdir -p $O
cp $TSN_HOME/tools/pi/probe/$NAME.ts $D/$NAME.ts
cat > $D/tsconfig.json <<JSON
{ "extends": "../tsconfig.json", "files": ["$NAME.ts"], "include": [] }
JSON
(cd $D && env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_OUT=$O/$NAME.c $TSN build tsconfig.json) > $O/build.log 2>&1 || { tail -20 $O/build.log; exit 1; }
L=""; grep -qE '^// tsn2-link: icu(seg)?$' $O/$NAME.c && L="$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
grep -q '^// tsn2-link: net$' $O/$NAME.c && L="$L $TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl -Wl,--allow-multiple-definition"
gcc -O1 -w -I $TSN_HOME/rt $O/$NAME.c -o $O/$NAME $L -lm > $O/cc.log 2>&1 || { grep -a ' error: ' $O/cc.log | head; exit 1; }
PORT=18434; RES=$PWD/packages/coding-agent/src/experimental/source-resolver.ts
for who in node tsn; do
  FAKE_SCRIPT="${FAKE_SCRIPT:-[]}" node $TSN_HOME/tools/pi/fake-llm.mjs $PORT > $O/fake.out 2>&1 & FP=$!
  for i in $(seq 1 50); do grep -q "fake llm" $O/fake.out 2>/dev/null && break; sleep 0.1; done
  if [ $who = node ]; then (cd $D && node --import $RES $D/$NAME.ts $PORT) > $O/$NAME.node 2>&1
  else $O/$NAME $PORT > $O/$NAME.tsn 2>&1; fi
  kill $FP; wait $FP 2>/dev/null
done
if cmp -s $O/$NAME.node $O/$NAME.tsn; then echo "SAME"; cat $O/$NAME.node | tr '\n' ' '; echo; else echo "DIFF"; diff -y -W 100 $O/$NAME.node $O/$NAME.tsn; head -5 $O/$NAME.tsn; fi
