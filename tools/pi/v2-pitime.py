# v2-pitime.py LOG cmd...: run cmd (stdio inherited), append "wall_ms cpu_ms maxrss_kb rc" of it to LOG (cpu: user + sys of the
# process and its waited-for children; maxrss: ru_maxrss from wait4), exit with its status. SIGINT / SIGTERM / SIGHUP are passed
# on to it (tools/pi/v2-e2e.sh's abort_sigint signals the command it started). Used by tools/pi/v2-pibench.sh.
import os, signal, sys, time
log, cmd = sys.argv[1], sys.argv[2:]
t0 = time.perf_counter()
pid = os.posix_spawnp(cmd[0], cmd, os.environ)
fwd = lambda s, _f: os.kill(pid, s)
for s in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
    signal.signal(s, fwd)
while True:
    try:
        _, st, ru = os.wait4(pid, 0)
        break
    except InterruptedError:
        continue
t1 = time.perf_counter()
rc = os.waitstatus_to_exitcode(st)
with open(log, "a") as f:
    f.write("%.2f %.2f %d %d\n" % ((t1 - t0) * 1000, (ru.ru_utime + ru.ru_stime) * 1000, ru.ru_maxrss, rc))
if rc < 0:
    signal.signal(-rc, signal.SIG_DFL)
    os.kill(os.getpid(), -rc)
sys.exit(rc)
