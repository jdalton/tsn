#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono) after tools/pi/v2-cli.sh built pi: pi end to end against the scripted fake model
# server tools/pi/fake-llm.mjs, Node (cli.ts) vs the v2 program, byte for byte. No pi source change, no key, no network.
#   tools/remote-pi.sh tools/pi/v2-e2e.sh            → one line per case (SAME / DIFF + diff), then "e2e: N SAME / M DIFF"
#   PROG=<path>        the tsn program (default /data/home/census/v2cli-split/prog)
#   E2E_KEEP=1: keep the run's directory (both sides' outputs per case; printed at the end); E2E_DIR=<dir>: use that one
#   CASES="oc_text an_tool ..."   a subset (names below; prefix match with a trailing '*', e.g. CASES='tui_*')
#   WRAP_TSN / WRAP_NODE: a command prefix for every run of that side (tools/pi/v2-gap-pi.sh: perf record)
#   E2E_PKG=<dir>: the PROG side is a build whose package files are in <dir> (tools/pi/v2-pibench.sh: a bundle, bun --compile):
#   its paths read as packages/coding-agent's
# Per case and side (node, tsn) a fresh HOME, work directory and agent directory (models.json with one provider per wire
# protocol: fake-oc openai-completions, fake-or openai-responses, fake-an anthropic-messages, fake-go google-generative-ai;
# settings.json: retry baseDelayMs 1). A fresh server per case and side; FAKE_SCRIPT gives the replies, request by request.
# Compared: stdout+stderr and exit code of every pi run in the case, the request bodies the server received, the files in
# the work directory and the session files (print cases); the screen text and the request bodies (tui cases).
# Normalized: the work directory's path, uuids, ISO / epoch timestamps, durations. Screen text: ANSI removed, digits masked.
set -u
PROG=${PROG:-/data/home/census/v2cli-split/prog}
[ -x $PROG ] || { echo "no $PROG (build it with tools/pi/v2-cli.sh)"; exit 2; }
# a directory and a port of this run's own: runs of several worktrees on one machine at the same time do not meet (the
# directory is removed at the end unless E2E_KEEP=1, which prints it; tools/pool-clean removes leftovers under census/)
O=${E2E_DIR:-/data/home/census/v2e2e.$$.$RANDOM}; rm -rf $O; mkdir -p $O
if [ -n "${E2E_KEEP:-}" ]; then trap 'echo "e2e directory: $O"' EXIT; else trap 'rm -rf $O' EXIT; fi
PORT=$(python3 -I -c 'import socket; s = socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1])')
NODE="node --import $PWD/packages/coding-agent/src/experimental/source-resolver.ts $PWD/packages/coding-agent/src/cli.ts"
echo "pi-mono $(git log --oneline -1 | cut -c1-60)"
TOOLS="--tools read,bash,edit,write,grep,find,ls"
TX='{"text":"Done."}'

# ---- cases: name → FAKE_SCRIPT and the pi runs ($PI = the program; $W the work dir, $A the agent dir; one run per line)
declare -A SCRIPT RUNS ENVS
c() { SCRIPT[$1]=$2; RUNS[$1]=$3; ORDER+=($1); }
ORDER=()
# print mode, openai-completions
c oc_text      '[]'  '$PI --provider fake-oc --model fake-1 --no-session -p "Say hello"'
c oc_multi     '[{"text":"First answer."},{"text":"Second answer, longer than the first one."},{"text":"Third."}]' \
               '$PI --provider fake-oc --model fake-1 --no-session -p "one" "two" "three"'
c oc_json      '[{"tool":{"name":"read","arguments":{"path":"notes.txt"}}},'$TX']' \
               '$PI --provider fake-oc --model fake-1 --no-session --mode json -p "Read it"'
c oc_nostream  '[]'  '$PI --provider fake-oc --model fake-1 --no-session --mode text -p ""'
# every built-in tool
tool() { c tool_$1 '[{"tool":{"name":"'$1'","arguments":'"$2"'}},'$TX']' '$PI --provider fake-oc --model fake-1 --no-session '"$TOOLS"' -p "Use '$1'"'; }
tool read      '{"path":"notes.txt"}'
tool read_off  '{"path":"notes.txt","offset":2,"limit":1}'
tool write     '{"path":"out/new.txt","content":"written by the tool\nline 2\n"}'
tool edit      '{"path":"notes.txt","edits":[{"oldText":"second","newText":"2nd"}]}'
tool bash      '{"command":"printf \"tool ran\\n\"; ls; cat notes.txt; echo err >&2; exit 3"}'
tool grep      '{"pattern":"line","path":"."}'
tool find      '{"pattern":"*.txt"}'
tool ls        '{"path":"."}'
SCRIPT[tool_read_off]='[{"tool":{"name":"read","arguments":{"path":"notes.txt","offset":2,"limit":1}}},'$TX']'
c tool_errors  '[{"tool":{"name":"read","arguments":{"path":"missing.txt"}}},{"tool":{"name":"edit","arguments":{"path":"notes.txt","edits":[{"oldText":"absent","newText":"x"}]}}},{"tool":{"name":"nosuchtool","arguments":{}}},{"tool":{"name":"write","arguments":{"nopath":1}}},'$TX']' \
               '$PI --provider fake-oc --model fake-1 --no-session '"$TOOLS"' -p "Break things"'
c tool_two     '[{"tools":[{"name":"read","arguments":{"path":"notes.txt"}},{"name":"ls","arguments":{}}]},'$TX']' \
               '$PI --provider fake-oc --model fake-1 --no-session '"$TOOLS"' -p "Two at once"'
c tool_chain   '["repeat:8:{\"tool\":{\"name\":\"bash\",\"arguments\":{\"command\":\"echo step >> log.txt; wc -l < log.txt\"}}}",'$TX']' \
               '$PI --provider fake-oc --model fake-1 --no-session '"$TOOLS"' -p "Loop"'
# the other wire protocols
for p in or an go; do
  c ${p}_text '[{"text":"Hello over another protocol."}]' '$PI --provider fake-'$p' --model fake-1 --no-session -p "Say hello"'
  c ${p}_tool '[{"tool":{"name":"bash","arguments":{"command":"echo from-'$p'; cat notes.txt"}}},'$TX']' \
              '$PI --provider fake-'$p' --model fake-1 --no-session '"$TOOLS"' -p "Run it"'
  c ${p}_json '[{"tools":[{"name":"read","arguments":{"path":"notes.txt"}},{"name":"ls","arguments":{}}]},'$TX']' \
              '$PI --provider fake-'$p' --model fake-1 --no-session '"$TOOLS"' --mode json -p "Two"'
done
# sessions: save, --continue, --session <file>, --export
c sess_continue '[{"text":"Remembered."},{"text":"You said first."},{"text":"Third turn."}]' \
'$PI --provider fake-oc --model fake-1 -p "first"
$PI --provider fake-oc --model fake-1 --continue -p "what did I say"
$PI --provider fake-oc --model fake-1 --session "$(ls $A/sessions/*/*.jsonl | head -1)" -p "again"'
c sess_export  '[{"tool":{"name":"read","arguments":{"path":"notes.txt"}}},{"text":"Exported soon."}]' \
'$PI --provider fake-an --model fake-1 '"$TOOLS"' -p "read then export"
$PI --export "$(ls $A/sessions/*/*.jsonl | head -1)" $W/export.html
$PI --export /nonexistent.jsonl'
# errors
c err_429_retry '[{"status":429,"message":"rate limited"},{"status":500,"message":"boom"},{"text":"Recovered."}]' \
                '$PI --provider fake-oc --model fake-1 --no-session -p "retry me"'
c err_429_fail  '["repeat:6:{\"status\":429,\"message\":\"rate limited\"}"]' '$PI --provider fake-oc --model fake-1 --no-session -p "give up"'
c err_400       '[{"status":400,"message":"bad request: fake"}]' '$PI --provider fake-an --model fake-1 --no-session -p "bad"'
c err_401       '[{"status":401,"message":"invalid key"}]' '$PI --provider fake-or --model fake-1 --no-session -p "auth"'
c err_cut       '[{"cut":3},{"cut":3},{"cut":3},{"cut":3},{"cut":3}]' '$PI --provider fake-oc --model fake-1 --no-session -p "cut"'
c err_cut_an    '[{"cut":2},{"text":"After the cut."}]' '$PI --provider fake-an --model fake-1 --no-session -p "cut"'
c err_cut_json  '[{"cut":4},{"text":"After the cut."}]' '$PI --provider fake-go --model fake-1 --no-session --mode json -p "cut"'
c err_refused   '[]' '$PI --provider fake-dead --model fake-1 --no-session -p "nobody listens"'
c abort_sigint  '[{"hang":true}]' 'set -m; $PI --provider fake-oc --model fake-1 --no-session -p "hang" & P=$!; sleep 2; kill -INT $P; wait $P'
# interactive (pty 80x24): keys, each sent when the screen has been quiet for 1.5 s (or after 6 s); "~N" waits N s instead
c tui_chat      '[{"text":"Hello **from** the `fake` server.\n\n- one\n- two\n"}]' 'TUI:\r|Say hello|\r|\x03|\x04|\x04'
c tui_tool      '[{"tool":{"name":"bash","arguments":{"command":"echo tui-tool; cat notes.txt"}}},'$TX']' 'TUI:\r|Run it|\r|\x03|\x04|\x04'
c tui_slash     '[]' 'TUI:\r|/session|\r|/hotkeys|\r|/model|\r|\x1b|\x03|\x04|\x04'
c tui_multi     '[{"text":"One."},{"text":"Two."}]' 'TUI:\r|first|\r|second|\r|\x03|\x04|\x04'
c tui_abort     '[{"hang":true},{"text":"After abort."}]' 'TUI:\r|hang|\r|~2|\x1b|again|\r|\x03|\x04|\x04'

# NET=1: cases with the network (no PI_OFFLINE): pi downloads fd / rg from GitHub releases on first use (fetch, then
# Readable.fromWeb piped into a file, then tar): each side starts with an empty agent dir, so both download
declare -A ONLINE
if [ -n "${NET:-}" ]; then
  c net_find  '[{"tool":{"name":"find","arguments":{"pattern":"*.txt"}}},'$TX']' '$PI --provider fake-oc --model fake-1 --no-session '"$TOOLS"' -p "Find"'
  c net_grep  '[{"tool":{"name":"grep","arguments":{"pattern":"line"}}},'$TX']' '$PI --provider fake-oc --model fake-1 --no-session '"$TOOLS"' -p "Grep"'
  c net_tui   '[{"text":"Online hello."}]' 'TUI:\r|Say hello|\r|~5|\x03|\x04|\x04'
  ONLINE[net_find]=1; ONLINE[net_grep]=1; ONLINE[net_tui]=1
fi

# ---- shared
models() {
  cat > $1/models.json <<JSON
{ "providers": {
  "fake-oc": { "baseUrl": "http://127.0.0.1:$PORT/v1", "api": "openai-completions", "apiKey": "fake-key", "models": [ { "id": "fake-1", "name": "Fake 1", "contextWindow": 8192, "maxTokens": 1024 } ] },
  "fake-or": { "baseUrl": "http://127.0.0.1:$PORT/v1", "api": "openai-responses", "apiKey": "fake-key", "models": [ { "id": "fake-1", "name": "Fake 1", "contextWindow": 8192, "maxTokens": 1024 } ] },
  "fake-an": { "baseUrl": "http://127.0.0.1:$PORT", "api": "anthropic-messages", "apiKey": "fake-key", "models": [ { "id": "fake-1", "name": "Fake 1", "contextWindow": 8192, "maxTokens": 1024 } ] },
  "fake-go": { "baseUrl": "http://127.0.0.1:$PORT/v1beta", "api": "google-generative-ai", "apiKey": "fake-key", "models": [ { "id": "fake-1", "name": "Fake 1", "contextWindow": 8192, "maxTokens": 1024 } ] },
  "fake-dead": { "baseUrl": "http://127.0.0.1:1/v1", "api": "openai-completions", "apiKey": "fake-key", "models": [ { "id": "fake-1", "name": "Fake 1", "contextWindow": 8192, "maxTokens": 1024 } ] }
} }
JSON
  echo '{ "retry": { "baseDelayMs": 1 } }' > $1/settings.json
}
cat > $O/pty.py <<'PY'
import os, pty, sys, time, select, signal, struct, fcntl, termios
sys.path.insert(0, os.environ["TSN_HOME"] + "/tools/pi")
from vtscreen import Screen
home, agent, out, keyspec, argv = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5:]
scr = Screen(24, 80); shots = []
keys = [k.encode().decode("unicode_escape").encode("latin-1") for k in keyspec.split("|")]
pid, fd = pty.fork()
if pid == 0:
    os.chdir(os.environ["WORK"])
    os.environ.update({"HOME": home, "PI_CODING_AGENT_DIR": agent, "TERM": "xterm-256color", "TSN_V2_UNSUPPORTED_STACK": "1", "COLUMNS": "80", "LINES": "24"})
    if os.environ.get("E2E_OFFLINE"): os.environ["PI_OFFLINE"] = "1"
    os.execvp(argv[0], argv)
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 24, 80, 0, 0))
t0 = time.time(); buf = b""; last = time.time(); since = time.time(); sent = 0
while True:
    r, _, _ = select.select([fd], [], [], 0.05)
    if r:
        try: d = os.read(fd, 65536)
        except OSError: d = b""
        if not d: break
        buf += d; last = time.time(); scr.feed(d)
    now = time.time()
    if sent < len(keys) and buf:
        k = keys[sent]
        if k.startswith(b"~"):
            if now - since > float(k[1:]): sent += 1; since = now
        elif now - last > 1.5 or now - since > 6:
            # the screen as it stands when the key goes in (quiet, or after 6 s)
            shots.append(f"=== screen before key {sent + 1} ({keyspec.split('|')[sent]!r})\n" + scr.text())
            os.write(fd, k); sent += 1; last = since = now
    if now - t0 > 60:
        os.kill(pid, signal.SIGKILL); break
_, st = os.waitpid(pid, 0)
open(out, "wb").write(buf)
shots.append("=== screen at exit\n" + scr.text())
open(out + ".screens", "w").write("\n".join(shots) + "\n")
print(f"exit {os.waitstatus_to_exitcode(st)}, keys sent {sent}/{len(keys)}")
PY
norm() { sed -i -E -e "s#$O/run#ROOT#g" ${E2E_PKG:+-e "s#$E2E_PKG/#$PWD/packages/coding-agent/#g"} -e 's/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/UUID/g' \
  -e 's/[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}[:-][0-9]{2}[:-][0-9]{2}[.-][0-9]{3}Z/TIME/g' -e 's/"timestamp":[0-9]{13}/"timestamp":TIME/g' \
  -e 's/"durationMs":[0-9]+/"durationMs":N/g' \
  -e 's/"(id|parentId|parentSession|targetId)":"[0-9a-f]{8}"/"\1":"ID"/g' -e 's/"([a-z]+)_[0-9]{13}_([0-9]+)"/"\1_TIME_\2"/g' "$@" 2>/dev/null; }
# --export's page holds the session as base64 JSON: its text, so that norm sees the ids and times in it
export_text() { python3 -I - "$1" <<'PY'
import base64, re, sys
t = open(sys.argv[1], encoding="utf-8").read()
t = re.sub(r'(<script id="session-data"[^>]*>)([^<]*)', lambda m: m[1] + base64.b64decode(m[2]).decode("utf-8"), t)
t = re.sub(r'"leafId":"[0-9a-f]{8}"', '"leafId":"ID"', t)
open(sys.argv[1], "w", encoding="utf-8").write(t)
PY
}
clean() { sed -E 's/\x1b\[[0-9;?<>=]*[a-zA-Z~]//g; s/\x1b\][^\x07\x1b]*(\x07|\x1b\\)//g; s/\x1b[()][A-Z0-9]//g; s/\x1b[=>78]//g; s/[0-9]+/N/g' "$1" | tr -d '\r' | perl -CSD -pe 's/[\x{2800}-\x{28FF}]/*/g' | grep -v '^\s*$'; }  # (spinner frames depend on timing)

selected() { [ -z "${CASES:-}" ] && return 0; for p in $CASES; do case $1 in $p) return 0;; esac; done; return 1; }
same=0; diff=0; difflist=""
for name in "${ORDER[@]}"; do
  selected $name || continue
  for who in node tsn; do
    # both sides run in the same directory (paths show on screen and in the requests), kept as $O/<case>.<side> afterwards
    D=$O/run; rm -rf $D; W=$D/work; A=$D/agent; H=$D/home; mkdir -p $W $A $H; models $A
    printf 'first line\nsecond line\nthird line\n' > $W/notes.txt; mkdir -p $W/sub; printf 'nested line\n' > $W/sub/inner.txt
    FAKE_SCRIPT="${SCRIPT[$name]}" FAKE_LOG=$D/req node $TSN_HOME/tools/pi/fake-llm.mjs $PORT > $D/fake.out 2>&1 &
    FP=$!
    for i in $(seq 1 50); do grep -q "fake llm" $D/fake.out 2>/dev/null && break; sleep 0.1; done
    grep -q "fake llm" $D/fake.out || { echo "fake server did not start: $(head -c 300 $D/fake.out)"; exit 2; }
    if [ $who = node ]; then PI="${WRAP_NODE:+$WRAP_NODE }$NODE"; else PI="${WRAP_TSN:+$WRAP_TSN }$PROG"; fi
    T0=$(date +%s.%N)
    OFF=1; [ -n "${ONLINE[$name]:-}" ] && OFF=
    if [[ "${RUNS[$name]}" == TUI:* ]]; then
      E2E_OFFLINE=$OFF WORK=$W python3 -I $O/pty.py $H $A $D/screen "${RUNS[$name]#TUI:}" $PI --provider fake-oc --model fake-1 --no-session > $D/pty.txt 2>&1
      # compared: the screens at each key and at exit (digits and spinner frames masked), and the exit line; the
      # byte stream (stream.diff) can differ in frames drawn while waiting (a tool's "Elapsed" line), which depend on timing
      sed -E 's/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/UUID/g; s/[0-9]+/N/g' $D/screen.screens | perl -CSD -pe 's/[\x{2800}-\x{28FF}]/*/g' > $D/out; cat $D/pty.txt >> $D/out
      clean $D/screen > $D/stream
    else
      : > $D/out
      while IFS= read -r line; do
        [ -z "$line" ] && continue
        (cd $W && env -i ${TSN2_TYPES_OUT:+TSN2_TYPES_OUT=$TSN2_TYPES_OUT} ${TSN_V2_FN_COUNT_OUT:+TSN_V2_FN_COUNT_OUT=$TSN_V2_FN_COUNT_OUT} ${TSN_V2_ACC_OUT:+TSN_V2_ACC_OUT=$TSN_V2_ACC_OUT TSN_V2_ACC_APPEND=1} TSN_V2_UNSUPPORTED_STACK=1 PATH="$PATH" HOME=$H TERM=dumb PI_CODING_AGENT_DIR=$A PI_OFFLINE=$OFF PI="$PI" A=$A W=$W \
          timeout 60 bash -c "$line" < /dev/null) >> $D/out 2>&1
        echo "exit $?" >> $D/out
      done <<< "${RUNS[$name]}"
    fi
    awk -v a=$T0 -v b=$(date +%s.%N) 'BEGIN { printf "%.2f", b - a }' > $D/time
    kill $FP 2>/dev/null; wait $FP 2>/dev/null
    touch $D/req
    (cd $W && find . -type f | sort | xargs -r md5sum) > $D/files
    [ -d $A/sessions ] && find $A/sessions -type f | sort | xargs -r cat > $D/sessions || : > $D/sessions
    [ -f $W/export.html ] && cp $W/export.html $D/export.html
    norm $D/out $D/req $D/sessions
    [ -f $D/export.html ] && { export_text $W/export.html; norm $W/export.html; (cd $W && find . -type f | sort | xargs -r md5sum) > $D/files; }
    mv $D $O/$name.$who
  done
  N=$O/$name.node; S=$O/$name.tsn; msg=""
  for x in out req files sessions; do cmp -s $N/$x $S/$x || msg="$msg $x"; done
  note=""; [ -f $N/stream ] && { cmp -s $N/stream $S/stream && note=", stream SAME" || note=", stream differs"; }
  if [ -z "$msg" ]; then same=$((same+1)); echo "SAME: $name ($(wc -c < $N/out) bytes out, $(wc -l < $N/req) requests; node $(cat $N/time) s, tsn $(cat $S/time) s$note)"
  else diff=$((diff+1)); difflist="$difflist $name"; echo "DIFF: $name:$msg (node $(cat $N/time) s, tsn $(cat $S/time) s)"
    for x in $msg; do
      if [ $x = req ]; then diff <(tr , '\n' < $N/req) <(tr , '\n' < $S/req) | head -${DIFF_LINES:-12}
      else diff $N/$x $S/$x | head -${DIFF_LINES:-16}; fi
    done
  fi
done
echo "e2e: $same SAME / $diff DIFF${difflist:+ (DIFF:$difflist)}"
