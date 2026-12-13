#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): pi's print mode (`-p`) against tools/pi/fake-openai.mjs, with Node and (if built) the
# tsn program /data/home/census/pim2-out/prog; compares stdout+stderr and exit codes byte for byte
# (and, for information, the request bodies the server received).
#   ONLY=node   run Node only (check the setup)
#   PROG=<path> the tsn program to compare (default /data/home/census/pim2-out/prog; v2: /data/home/census/v2cli-split/prog,
#               built by tools/pi/v2-cli.sh)
set -u
O=/data/home/census/pim2-out; mkdir -p $O
PORT=18431
A=$O/agent; rm -rf $A; mkdir -p $A
cat > $A/models.json <<JSON
{ "providers": { "fake": { "baseUrl": "http://127.0.0.1:$PORT/v1", "api": "openai-completions", "apiKey": "fake-key",
  "models": [ { "id": "fake-1", "name": "Fake 1", "contextWindow": 8192, "maxTokens": 1024 } ] } } }
JSON
FAKE_LOG=$O/fake.log node $TSN_HOME/tools/pi/fake-openai.mjs $PORT > $O/fake.out 2>&1 &
FP=$!; trap "kill $FP 2>/dev/null" EXIT
for i in $(seq 1 50); do grep -q "fake openai" $O/fake.out 2>/dev/null && break; sleep 0.1; done
W=$O/work; rm -rf $W; mkdir -p $W
NODE="node --import $PWD/packages/coding-agent/src/experimental/source-resolver.ts $PWD/packages/coding-agent/src/cli.ts"
ARGS=(--provider fake --model fake-1 --no-session -p "Say hello")
run() { (cd $W && env -i PATH=$PATH HOME=$O/home TERM=dumb PI_CODING_AGENT_DIR=$A "$@" "${ARGS[@]}" < /dev/null); }
rm -f $O/fake.log
run $NODE > $O/print.node 2>&1; echo "node exit=$?" | tee $O/print.node.rc
echo "--- node output"; head -40 $O/print.node
echo "--- requests (node)"; cut -c1-600 $O/fake.log
[ "${ONLY:-}" = node ] && exit 0
PROG=${PROG:-$O/prog}
[ -x $PROG ] || { echo "no $PROG"; exit 1; }
mv $O/fake.log $O/fake.node.log
T0=$(date +%s.%N); run $PROG > $O/print.tsn 2>&1; echo "tsn exit=$?" | tee $O/print.tsn.rc; echo "tsn wall: $(awk -v a=$T0 -v b=$(date +%s.%N) 'BEGIN { printf "%.2f", b - a }') s"
if cmp -s $O/fake.node.log $O/fake.log; then echo "SAME: request bodies"; else echo "DIFF: request bodies"; diff <(tr , '\n' < $O/fake.node.log) <(tr , '\n' < $O/fake.log) | head -20; fi
if cmp -s $O/print.node $O/print.tsn && cmp -s <(sed s/node/X/ $O/print.node.rc) <(sed s/tsn/X/ $O/print.tsn.rc); then echo "SAME: print mode ($(wc -c < $O/print.node) bytes)"; else echo "DIFF: print mode"; diff $O/print.node $O/print.tsn | head -40; exit 1; fi
