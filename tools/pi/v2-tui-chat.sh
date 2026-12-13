#!/bin/bash
# Run by tools/remote-pi.sh after tools/pi/v2-cli.sh built pi (/data/home/census/v2cli-out/prog): one chat turn in pi's
# interactive TUI against tools/pi/fake-openai.mjs, Node and the v2 binary alike, under a pseudo-terminal (80x24, fresh
# HOME and agent dir with the `fake` provider, PI_OFFLINE=1). Each time the screen is quiet it types: Enter (the trust dialog's default),
# "Say hello" + Enter, then ctrl+d (exit on an empty editor). Prints the exit status and whether the screen
# text (ANSI sequences removed, numbers masked) and the request bodies are the same as Node's.
#   tools/remote-pi.sh tools/pi/v2-tui-chat.sh
set -u
O=/data/home/census/v2cli-out
[ -x $O/prog ] || { echo "no $O/prog: run tools/pi/v2-cli.sh first"; exit 2; }
PORT=18432
A=$O/chatagent
MODELS=$O/chat.models.json
cat > $MODELS <<JSON
{ "providers": { "fake": { "baseUrl": "http://127.0.0.1:$PORT/v1", "api": "openai-completions", "apiKey": "fake-key",
  "models": [ { "id": "fake-1", "name": "Fake 1", "contextWindow": 8192, "maxTokens": 1024 } ] } } }
JSON
FAKE_LOG=$O/chat.fake.log node $TSN_HOME/tools/pi/fake-openai.mjs $PORT > $O/chat.fake.out 2>&1 &
FP=$!; trap "kill $FP 2>/dev/null" EXIT
for i in $(seq 1 50); do grep -q "fake openai" $O/chat.fake.out 2>/dev/null && break; sleep 0.1; done
cat > $O/chat_pty.py <<'PY'
import os, pty, sys, time, select, signal, struct, fcntl, termios
home, agent, out, argv = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
pid, fd = pty.fork()
if pid == 0:
    os.chdir(home)
    os.environ.update({"HOME": home, "PI_CODING_AGENT_DIR": agent, "PI_OFFLINE": "1", "TERM": "xterm-256color", "COLUMNS": "80", "LINES": "24"})
    os.execvp(argv[0], argv)
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 24, 80, 0, 0))
t0 = time.time(); buf = b""; last = time.time(); sent = 0
keys = [b"\r", b"Say hello", b"\r", b"\x04"]
while True:
    r, _, _ = select.select([fd], [], [], 0.1)
    if r:
        try:
            d = os.read(fd, 65536)
        except OSError:
            d = b""
        if not d:
            break
        buf += d; last = time.time()
    now = time.time()
    if sent < len(keys) and now - last > 2.0 and buf:
        os.write(fd, keys[sent]); sent += 1; last = now
    if now - t0 > 45:
        os.kill(pid, signal.SIGKILL); break
_, st = os.waitpid(pid, 0)
open(out, "wb").write(buf)
print(f"exit {os.waitstatus_to_exitcode(st)}, done {round(time.time() - t0, 2)} s, {len(buf)} bytes, keys sent {sent}")
PY
NODE="node --import $PWD/packages/coding-agent/src/experimental/source-resolver.ts $PWD/packages/coding-agent/src/cli.ts"
ARGS="--provider fake --model fake-1 --no-session"
clean() { sed -E 's/\x1b\[[0-9;?]*[a-zA-Z]//g; s/\x1b\][^\x07]*\x07//g; s/\x1b[()][A-Z0-9]//g; s/\x1b[=>]//g; s/[0-9]+/N/g' "$1" | tr -d '\r' | perl -CSD -pe 's/[\x{2800}-\x{28FF}]/*/g' | grep -v '^\s*$'; }  # (spinner frames depend on timing)
for who in node tsn; do
  # a fresh HOME and agent dir per run (pi saves the trust answer and settings there)
  rm -rf $O/chathome $A; mkdir -p $O/chathome $A; cp $MODELS $A/models.json; rm -f $O/chat.fake.log
  if [ $who = node ]; then P="$NODE"; else P=$O/prog; fi
  python3 -I $O/chat_pty.py $O/chathome $A $O/chat.$who $P $ARGS > $O/chat.$who.txt
  echo "$who: $(cat $O/chat.$who.txt)"
  clean $O/chat.$who > $O/chat.$who.clean
  [ -f $O/chat.fake.log ] && mv $O/chat.fake.log $O/chat.fake.$who.log || : > $O/chat.fake.$who.log
done
[ -s $O/chat.node.clean ] && [ -s $O/chat.tsn.clean ] || { echo "screen text: missing output"; exit 1; }
if cmp -s $O/chat.fake.node.log $O/chat.fake.tsn.log; then echo "request bodies: SAME ($(wc -l < $O/chat.fake.node.log) requests)"; else echo "request bodies: DIFF"; diff <(tr , '\n' < $O/chat.fake.node.log) <(tr , '\n' < $O/chat.fake.tsn.log) | head -20; fi
if cmp -s $O/chat.node.clean $O/chat.tsn.clean; then echo "screen text: SAME"; else echo "screen text: DIFF"; diff $O/chat.node.clean $O/chat.tsn.clean | head -40; fi
echo "== tsn screen text (last 30 lines)"; tail -30 $O/chat.tsn.clean
