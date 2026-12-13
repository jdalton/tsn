#!/bin/bash
# Run by tools/remote-pi.sh after tools/pi/v2-cli.sh built pi (/data/home/census/v2cli-out/prog): pi's interactive TUI
# under a pseudo-terminal (80x24, fresh HOME, PI_OFFLINE=1), Node and the v2 binary alike: start, wait until the screen
# is quiet, then each time it is quiet again type ctrl+c (the trust dialog), ctrl+d, ctrl+d, ctrl+c, ctrl+c (pi's exit
# on an empty editor), wait for the exit (30 s at most). Prints the exit status, the time to the first output and
# to exit, and whether the screen text (ANSI sequences removed, numbers masked) is the same as Node's.
#   tools/remote-pi.sh tools/pi/v2-tui.sh
set -u
O=/data/home/census/v2cli-out
[ -x $O/prog ] || { echo "no $O/prog: run tools/pi/v2-cli.sh first"; exit 2; }
cat > $O/tui_pty.py <<'PY'
import os, pty, sys, time, select, re, signal, struct, fcntl, termios
home, out, argv = sys.argv[1], sys.argv[2], sys.argv[3:]
pid, fd = pty.fork()
if pid == 0:
    os.environ.update({"HOME": home, "PI_OFFLINE": "1", "TERM": "xterm-256color", "COLUMNS": "80", "LINES": "24"})
    os.execvp(argv[0], argv)
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 24, 80, 0, 0))
t0 = time.time(); buf = b""; first = None; last = time.time(); sent = 0; status = None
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
        if first is None: first = last - t0
    now = time.time()
    keys = [b"\x03", b"\x04", b"\x04", b"\x03", b"\x03"]
    if sent < len(keys) and now - last > 1.5 and buf:
        os.write(fd, keys[sent]); sent += 1; last = now
    if now - t0 > 30:
        os.kill(pid, signal.SIGKILL); break
_, st = os.waitpid(pid, 0)
open(out, "wb").write(buf)
code = os.waitstatus_to_exitcode(st)
print(f"exit {code}, first output {first if first is None else round(first, 2)} s, done {round(time.time() - t0, 2)} s, {len(buf)} bytes, keys sent {sent}")
PY
NODE="node --import ./packages/coding-agent/src/experimental/source-resolver.ts packages/coding-agent/src/cli.ts"
clean() { sed -E 's/\x1b\[[0-9;?]*[a-zA-Z]//g; s/\x1b\][^\x07]*\x07//g; s/\x1b[()][A-Z0-9]//g; s/\x1b[=>]//g; s/[0-9]+/N/g' "$1" | tr -d '\r' | perl -CSD -pe 's/[\x{2800}-\x{28FF}]/*/g' | grep -v '^\s*$'; }  # (spinner frames depend on timing)
for who in node tsn; do
  rm -rf $O/tuihome; mkdir -p $O/tuihome
  if [ $who = node ]; then python3 -I $O/tui_pty.py $O/tuihome $O/tui.$who $NODE > $O/tui.$who.txt; else python3 -I $O/tui_pty.py $O/tuihome $O/tui.$who $O/prog > $O/tui.$who.txt; fi
  echo "$who: $(cat $O/tui.$who.txt)"
  clean $O/tui.$who > $O/tui.$who.clean
done
[ -s $O/tui.node.clean ] && [ -s $O/tui.tsn.clean ] || { echo "screen text: missing output"; exit 1; }
if cmp -s $O/tui.node.clean $O/tui.tsn.clean; then echo "screen text: SAME"; else echo "screen text: DIFF"; diff $O/tui.node.clean $O/tui.tsn.clean | head -40; fi
echo "== tsn screen text (first 30 lines)"; head -30 $O/tui.tsn.clean
