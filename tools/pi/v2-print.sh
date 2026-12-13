#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): pi's print mode against the local fake OpenAI server (tools/pi/fake-openai.mjs),
# Node (cli.ts) vs the v2 program built by tools/pi/v2-cli.sh. Per case: stdout+stderr and exit code byte for byte, the
# request bodies the server received, and the files the case leaves in its work directory. No pi source change, no key.
#   PROG=<path>   the tsn program (default /data/home/census/v2cli-split/prog)
#   CASES="text bash ..."   a subset
set -u
PROG=${PROG:-/data/home/census/v2cli-split/prog}
[ -x $PROG ] || { echo "no $PROG (build it with tools/pi/v2-cli.sh)"; exit 1; }
O=/data/home/census/v2print; rm -rf $O; mkdir -p $O
PORT=18432
A=$O/agent; mkdir -p $A
cat > $A/models.json <<JSON
{ "providers": { "fake": { "baseUrl": "http://127.0.0.1:$PORT/v1", "api": "openai-completions", "apiKey": "fake-key",
  "models": [ { "id": "fake-1", "name": "Fake 1", "contextWindow": 8192, "maxTokens": 1024 } ] } } }
JSON
NODE="node --import $PWD/packages/coding-agent/src/experimental/source-resolver.ts $PWD/packages/coding-agent/src/cli.ts"
# case → (FAKE_TOOL, extra arguments)
declare -A TOOL ARGS
TOOL[text]=''; ARGS[text]=''
TOOL[json]=''; ARGS[json]='--mode json'
TOOL[bash]='{"name":"bash","arguments":{"command":"printf \"tool ran\\n\"; ls; cat notes.txt"}}'; ARGS[bash]=''
TOOL[read]='{"name":"read","arguments":{"path":"notes.txt"}}'; ARGS[read]=''
TOOL[write]='{"name":"write","arguments":{"path":"out/new.txt","content":"written by the tool\n"}}'; ARGS[write]=''
TOOL[edit]='{"name":"edit","arguments":{"path":"notes.txt","edits":[{"oldText":"second","newText":"2nd"}]}}'; ARGS[edit]=''
TOOL[badtool]='{"name":"nosuchtool","arguments":{}}'; ARGS[badtool]=''
same=0; diff=0
for c in ${CASES:-text json bash read write edit badtool}; do
  for who in node tsn; do
    W=$O/$c.$who.work; mkdir -p $W; printf 'first line\nsecond line\n' > $W/notes.txt
    FAKE_TOOL="${TOOL[$c]}" FAKE_LOG=$O/$c.$who.req node $TSN_HOME/tools/pi/fake-openai.mjs $PORT > $O/fake.out 2>&1 &
    FP=$!
    for i in $(seq 1 50); do grep -q "fake openai" $O/fake.out 2>/dev/null && break; sleep 0.1; done
    if [ $who = node ]; then P=$NODE; else P=$PROG; fi
    T0=$(date +%s.%N)
    (cd $W && env -i TSN_V2_UNSUPPORTED_STACK=1 PATH=$PATH HOME=$O/home.$who TERM=dumb PI_CODING_AGENT_DIR=$A $P --provider fake --model fake-1 --no-session ${ARGS[$c]} -p "Say hello" < /dev/null) > $O/$c.$who.out 2>&1
    echo "exit $?" >> $O/$c.$who.out
    awk -v a=$T0 -v b=$(date +%s.%N) 'BEGIN { printf "%.2f", b - a }' > $O/$c.$who.time
    kill $FP 2>/dev/null; wait $FP 2>/dev/null
  done
  # paths differ by the work directory's name; --mode json prints a random session id (uuid v7), wall-clock times and durations
  for x in out req; do sed -i -E -e "s#$O/$c\.[a-z]*\.work#WORK#g" -e 's/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/UUID/g' \
    -e 's/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z/TIME/g' -e 's/"timestamp":[0-9]{13}/"timestamp":TIME/g' -e 's/"durationMs":[0-9]+/"durationMs":N/g' $O/$c.node.$x $O/$c.tsn.$x 2>/dev/null; done
  ok=1; msg=""
  cmp -s $O/$c.node.out $O/$c.tsn.out || { ok=0; msg="$msg output"; }
  cmp -s $O/$c.node.req $O/$c.tsn.req || { ok=0; msg="$msg requests"; }
  (cd $O/$c.node.work && find . -type f | sort | xargs md5sum) > $O/$c.node.files; (cd $O/$c.tsn.work && find . -type f | sort | xargs md5sum) > $O/$c.tsn.files
  cmp -s $O/$c.node.files $O/$c.tsn.files || { ok=0; msg="$msg files"; }
  if [ $ok = 1 ]; then same=$((same+1)); echo "SAME: $c ($(wc -c < $O/$c.node.out) bytes, $(wc -l < $O/$c.node.req) requests; node $(cat $O/$c.node.time) s, tsn $(cat $O/$c.tsn.time) s)"
  else diff=$((diff+1)); echo "DIFF: $c:$msg"; diff $O/$c.node.out $O/$c.tsn.out | head -${DIFF_LINES:-20}
    cmp -s $O/$c.node.req $O/$c.tsn.req || diff <(tr , '\n' < $O/$c.node.req) <(tr , '\n' < $O/$c.tsn.req) | head -10
    diff $O/$c.node.files $O/$c.tsn.files | head -6; fi
done
echo "print mode: $same same, $diff differ"
