#!/usr/bin/env python3
"""v2-pty.py — run a program under a pseudo-terminal and drive it from a script in the test's source (tools/v2-try-run.sh
runs tests named *_pty_* this way, Node and the tsn binary alike, and compares the bytes).

  python3 -I tools/v2-pty.py <test.ts> -- <command> [args...]

Directives are the source lines `//@pty <verb> <argument>`, run in order:
  size 80x24        the window size before the program starts (default 80x24)
  env NAME=VALUE    an environment variable for the program (TERM defaults to xterm-256color)
  expect <text>     wait until the program's output (since the previous expect) contains text (10 s at most)
  send <json>       type a JSON string ("\\u0003" is ctrl+c)
  resize 100x30     change the window size (the kernel sends SIGWINCH)
  sleep <ms>        wait
  signal <NAME>     send a signal to the program (SIGINT, SIGTERM, ...)
After the last directive: wait for the program to exit (10 s, then SIGKILL). Prints everything it wrote to the terminal,
then `exit <code>` (or `signal <NAME>`) and the terminal's mode after exit (`tty sane` when echo and canonical mode are
back on, else `tty raw`) — the last line checks that raw mode was undone.
"""
import fcntl, json, os, pty, select, signal, struct, sys, termios, time

src, cmd = sys.argv[1], sys.argv[sys.argv.index("--") + 1:]
steps = []
size = (80, 24)
env = dict(os.environ, TERM="xterm-256color")
for line in open(src, encoding="utf-8"):
    line = line.strip()
    if not line.startswith("//@pty "):
        continue
    verb, _, arg = line[len("//@pty "):].partition(" ")
    if verb == "size":
        c, r = arg.split("x"); size = (int(c), int(r))
    elif verb == "env":
        k, _, v = arg.partition("="); env[k] = v
    else:
        steps.append((verb, arg))

def winsz(fd, cols, rows):
    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))

pid, fd = pty.fork()
if pid == 0:
    winsz(0, *size)
    os.execvpe(cmd[0], cmd, env)
buf = bytearray()
mark = 0
eof = False

def pump(timeout):
    global eof
    if eof:
        time.sleep(timeout); return
    r, _, _ = select.select([fd], [], [], timeout)
    if r:
        try:
            d = os.read(fd, 65536)
        except OSError:
            d = b""
        if not d:
            eof = True
        buf.extend(d)

for verb, arg in steps:
    if verb == "expect":
        want = arg.encode()
        end = time.time() + 10
        while want not in buf[mark:] and time.time() < end and not eof:
            pump(0.05)
        i = buf.find(want, mark)
        if i < 0:
            buf.extend(b"\n[v2-pty: timed out waiting for " + want + b"]\n"); break
        mark = i + len(want)
    elif verb == "send":
        pump(0.01)
        os.write(fd, json.loads(arg).encode())
    elif verb == "resize":
        c, r = arg.split("x"); winsz(fd, int(c), int(r))
    elif verb == "sleep":
        end = time.time() + int(arg) / 1000
        while time.time() < end:
            pump(max(0.0, min(0.05, end - time.time())))
    elif verb == "signal":
        os.kill(pid, getattr(signal, arg))

end = time.time() + 10
status = None
while status is None:
    pump(0.05)
    p, st = os.waitpid(pid, os.WNOHANG)
    if p == pid:
        status = st
    elif time.time() > end:
        os.kill(pid, signal.SIGKILL); _, status = os.waitpid(pid, 0)
        buf.extend(b"\n[v2-pty: killed after 10 s]\n")
# the rest of the output, and the terminal's mode as the program left it
try:
    attrs = termios.tcgetattr(fd)
    sane = bool(attrs[3] & termios.ECHO) and bool(attrs[3] & termios.ICANON)
except termios.error:
    sane = None
while not eof:
    pump(0.05)
    if not select.select([fd], [], [], 0)[0]:
        break
sys.stdout.buffer.write(bytes(buf))
if os.WIFSIGNALED(status):
    print(f"\nsignal {signal.Signals(os.WTERMSIG(status)).name}")
else:
    print(f"\nexit {os.WEXITSTATUS(status)}")
print("tty " + ("sane" if sane else "raw" if sane is not None else "gone"))
