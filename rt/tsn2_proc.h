// tsn2_proc.h — child processes for lib/node/child_process.ts (ported from v1's rt/tsn_proc.h); included by tsn2_node.h.
//
// Spawning: vfork (shares the parent's memory, the parent waits until the child execs or exits; no page-table copy — libuv
// does the same on Linux), then in the child wire up stdin/stdout/stderr, change directory and environment, execvp. An exec
// failure's errno is written by the child into a variable in the shared memory, so the parent knows right away (ENOENT).
// The child only makes system calls: environ is switched to the child's (execvp searches the child's PATH, like Node) and
// switched back in the parent; all signals are blocked around vfork (the child runs on the parent's stack) and reset to
// default in the child before unblocking.
// The asynchronous spawn (event loop: tsn2_io_watch / tsn2_child_watch of rt/tsn2_loop.h) comes later.
#ifndef TSN2_PROC_H
#define TSN2_PROC_H
#include <poll.h>
#include <signal.h>
#include <sys/wait.h>
#include <sys/socket.h>
#include <fcntl.h>

TSN2_FN int tsn2_pipe_cloexec(int p[2]) { if (pipe(p) < 0) return -1; fcntl(p[0], F_SETFD, FD_CLOEXEC); fcntl(p[1], F_SETFD, FD_CLOEXEC); return 0; }
// A duplex pipe for IPC (any slot) and ordinary extra stdio. The parent writes with __tsn2_sock_write.
TSN2_FN int tsn2_socketpair_cloexec(int p[2]) {
  if (socketpair(AF_UNIX, SOCK_STREAM, 0, p) < 0) return -1;
  for (int i = 0; i < 2; i++) {
    if (fcntl(p[i], F_SETFD, FD_CLOEXEC) < 0) goto fail;
#ifdef SO_NOSIGPIPE
    int one = 1;
    if (setsockopt(p[i], SOL_SOCKET, SO_NOSIGPIPE, &one, sizeof one) < 0) goto fail;
#endif
  }
  return 0;
fail:
  { int e = errno; close(p[0]); close(p[1]); errno = e; return -1; }
}
// an array of strings (a JS array) as a NULL-terminated malloc'd char* vector
TSN2_FN char **tsn2_proc_strv(TsnV a) {
  uint32_t n = tsn2_isarr(a) ? ((TsnArr2 *)tsn2_o(a))->len : 0;
  char **v = (char **)malloc((n + 1) * sizeof(char *));
  for (uint32_t i = 0; i < n; i++) v[i] = tsn2_node_cstr(tsn2_arr_get(((TsnArr2 *)tsn2_o(a)), i));
  v[n] = NULL;
  return v;
}
TSN2_FN void tsn2_proc_freev(char **v) { for (char **p = v; *p; p++) free(*p); free(v); }
// stdio modes per fd: -1 IPC, 0 pipe, 1 ignore (/dev/null), 2 inherit. Returns the pid, or -errno (no child then).
// fds: the parent's ends of the pipes (-1 where there is none). extra: the parent's descriptors that become the child's 3, 4, ...
// (-1: none there).
TSN2_FN int tsn2_spawn_core(const char *file, char **argv, char **envp, const char *dir, const int modes[3], bool detached, int fds[3], const int *extra, int nextra) {
  int pipes[3][2] = { { -1, -1 }, { -1, -1 }, { -1, -1 } };
  fds[0] = fds[1] = fds[2] = -1;
  for (int i = 0; i < 3; i++)
    if ((modes[i] == -1 && tsn2_socketpair_cloexec(pipes[i]) < 0) || (modes[i] == 0 && tsn2_pipe_cloexec(pipes[i]) < 0)) {
      int e = errno;
      for (int k = 0; k < i; k++) if (pipes[k][0] >= 0) { close(pipes[k][0]); close(pipes[k][1]); }
      return -e;
    }
  tsn2_flush(); fflush(stdout); fflush(stderr);
#ifdef __APPLE__
  int errp[2] = { -1, -1 };
  if (tsn2_pipe_cloexec(errp) < 0) {
    int pe = errno;
    for (int k = 0; k < 3; k++) if (pipes[k][0] >= 0) { close(pipes[k][0]); close(pipes[k][1]); }
    return -pe;
  }
#endif
  sigset_t all, old; sigfillset(&all); sigprocmask(SIG_SETMASK, &all, &old);
  char **saved_env = environ;
  volatile int child_err = 0;
  int *xs = (int *)malloc(sizeof(int) * (size_t)(nextra + 1));   // (the child of vfork writes it: a copy)
  for (int i = 0; i < nextra; i++) xs[i] = extra[i];
#ifdef __APPLE__
  pid_t pid = fork();
#else
  pid_t pid = vfork();
#endif
  if (pid == 0) {
#ifdef __APPLE__
    close(errp[0]);
    if (errp[1] < 3 + nextra) errp[1] = fcntl(errp[1], F_DUPFD_CLOEXEC, 3 + nextra);
#endif
    for (int s = 1; s < 32; s++) {
      if (s == SIGKILL || s == SIGSTOP) continue;
      struct sigaction sa;
      if (sigaction(s, NULL, &sa) == 0 && sa.sa_handler != SIG_DFL) { sa.sa_handler = SIG_DFL; sa.sa_flags = 0; sigaction(s, &sa, NULL); }
    }
    if (detached) setsid();
    // sources in the range of the targets move out of it first (a target must not overwrite a source still to be used)
    int from[3] = { -1, -1, -1 };
    for (int i = 0; i < 3; i++) if (modes[i] >= 3) { from[i] = modes[i] - 3; if (from[i] < 3 + nextra && from[i] != i) from[i] = fcntl(from[i], F_DUPFD_CLOEXEC, 3 + nextra); }
    for (int i = 0; i < nextra; i++) if (xs[i] >= 0 && xs[i] < 3 + nextra && xs[i] != 3 + i) xs[i] = fcntl(xs[i], F_DUPFD_CLOEXEC, 3 + nextra);
    for (int i = 0; i < 3; i++) {
      int fd = -1;
      if (modes[i] <= 0) fd = i == 0 ? pipes[i][0] : pipes[i][1];
      else if (modes[i] == 1) fd = open("/dev/null", i == 0 ? O_RDONLY : O_WRONLY);
      else if (modes[i] >= 3) fd = from[i];   // a descriptor of the parent (stdio: [fd, ...])
      if (fd >= 0) { if (fd == i) fcntl(fd, F_SETFD, 0); else dup2(fd, i); }
    }
    for (int i = 0; i < nextra; i++) if (xs[i] >= 0) { if (xs[i] == 3 + i) fcntl(xs[i], F_SETFD, 0); else dup2(xs[i], 3 + i); }
    sigset_t none; sigemptyset(&none); sigprocmask(SIG_SETMASK, &none, NULL);
    int e = 0;
    if (dir && chdir(dir) < 0) e = errno;
    if (!e) { environ = envp; execvp(file, argv); e = errno; }
#ifdef __APPLE__
    ssize_t wr = write(errp[1], &e, sizeof e); (void)wr;
#else
    child_err = e;
#endif
    _exit(127);
  }
  environ = saved_env;
  int e = pid < 0 ? errno : 0;
  free(xs);
  sigprocmask(SIG_SETMASK, &old, NULL);
#ifdef __APPLE__
  close(errp[1]);
  if (pid > 0) {
    int ce = 0; ssize_t rn;
    do rn = read(errp[0], &ce, sizeof ce); while (rn < 0 && errno == EINTR);
    if (rn == (ssize_t)sizeof ce && ce) child_err = ce;
  }
  close(errp[0]);
#endif
  for (int i = 0; i < 3; i++)
    if (pipes[i][0] >= 0) {
      if (i == 0) { close(pipes[i][0]); fds[i] = pipes[i][1]; }
      else { close(pipes[i][1]); fds[i] = pipes[i][0]; }
    }
  if (pid > 0 && child_err) { e = child_err; int st; while (waitpid(pid, &st, 0) < 0 && errno == EINTR) {} }
  if (e) { for (int i = 0; i < 3; i++) if (fds[i] >= 0) { close(fds[i]); fds[i] = -1; } return -e; }
  return pid;
}
TSN2_FN double tsn2_proc_ms(void) { struct timespec ts; tsn2_clock_mono(&ts); return (double)ts.tv_sec * 1000.0 + (double)ts.tv_nsec / 1e6; }

#ifdef TSN2_BYTES_H
// ---- spawnSync ----
// Run a child to completion: write input to its stdin, collect stdout / stderr, wait. timeout ms (0 = none) and output over
// maxBuffer (0 = none) send killSignal. Returns [pid, exit status (-1 when killed by a signal), signal number, errno (spawn
// failure; 0 = started), timed out, over maxBuffer, stdout Buffer | undefined, stderr Buffer | undefined]; the Buffers have
// the prototype of new.target nt (Buffer) and exist for piped fds.
TSN2_VAR struct { uint8_t *buf; size_t len, cap; } tsn2_ss[3];
TSN2_FN void tsn2_ss_add(int i, const uint8_t *d, size_t n) {
  if (tsn2_ss[i].len + n > tsn2_ss[i].cap) { size_t c = tsn2_ss[i].cap ? tsn2_ss[i].cap : 4096; while (c < tsn2_ss[i].len + n) c *= 2; tsn2_ss[i].buf = (uint8_t *)realloc(tsn2_ss[i].buf, c); tsn2_ss[i].cap = c; }
  memcpy(tsn2_ss[i].buf + tsn2_ss[i].len, d, n); tsn2_ss[i].len += n;
}
TSN2_FN TsnV __tsn2_spawn_sync(TsnV nt, TsnV filev, TsnV args, TsnV env, TsnV cwdv, TsnV modev, TsnV input, TsnV timeoutv, TsnV killv, TsnV maxv) {
  int modes[3], fds[3];
  for (int i = 0; i < 3; i++) modes[i] = tsn2_isarr(modev) && (uint32_t)i < ((TsnArr2 *)tsn2_o(modev))->len ? (int)tsn2_tonum(tsn2_arr_get(((TsnArr2 *)tsn2_o(modev)), i)) : 0;
  double timeout = tsn2_tonum(timeoutv), maxbuf = tsn2_tonum(maxv); int killsig = tsn2_node_int(killv);
  char *file = tsn2_node_cstr(filev), **argv = tsn2_proc_strv(args), **envp = tsn2_proc_strv(env);
  char *dir = tsn2_isstr(cwdv) && tsn2_s(cwdv)->len ? tsn2_node_cstr(cwdv) : NULL;
  tsn2_ss[1].len = tsn2_ss[2].len = 0;
  int pid = tsn2_spawn_core(file, argv, envp, dir, modes, false, fds, NULL, 0);
  free(file); tsn2_proc_freev(argv); tsn2_proc_freev(envp); free(dir);
  double r[6] = { 0, 0, 0, 0, 0, 0 };
  if (pid < 0) {
    r[3] = -pid;
    TsnV a[8]; for (int i = 0; i < 6; i++) a[i] = tsn2_num(r[i]);
    a[6] = a[7] = TSN2_UNDEF;
    return tsn2_new_arr(8, a);
  }
  r[0] = pid;
  // the input bytes are copied first: no JS runs during the loop, but keep the C side independent of the heap
  size_t inlen = 0, inoff = 0; uint8_t *in = NULL;
  if (tsn2_is_bytes(input)) { TsnTA2 *t = tsn2_ta(input); inlen = tsn2_ta_bytes(t); in = (uint8_t *)malloc(inlen + 1); memcpy(in, tsn2_ta_ptr(t), inlen); }
  if (fds[0] >= 0) { fcntl(fds[0], F_SETFL, O_NONBLOCK); if (inlen == 0) { close(fds[0]); fds[0] = -1; } }
  double start = tsn2_proc_ms(); bool timed = false, over = false;
  struct sigaction ign = { 0 }, oldpipe; ign.sa_handler = SIG_IGN; sigaction(SIGPIPE, &ign, &oldpipe);
  for (;;) {
    struct pollfd p[3]; int np = 0, who[3];
    for (int i = 0; i < 3; i++) if (fds[i] >= 0) { p[np].fd = fds[i]; p[np].events = i == 0 ? POLLOUT : POLLIN; p[np].revents = 0; who[np++] = i; }
    if (np == 0) break;
    int wait = -1;
    if (timeout > 0 && !timed) { double left = timeout - (tsn2_proc_ms() - start); wait = left <= 0 ? 0 : left > 2e9 ? 2000000000 : (int)ceil(left); }
    int k = poll(p, (nfds_t)np, wait);
    if (k < 0) { if (errno == EINTR) continue; break; }
    if (k == 0) { timed = true; kill(pid, killsig); continue; }
    for (int j = 0; j < np; j++) {
      int i = who[j];
      if (!p[j].revents) continue;
      if (i == 0) {
        ssize_t w = write(fds[0], in + inoff, inlen - inoff);
        if (w > 0) inoff += (size_t)w;
        if (w < 0 && errno != EAGAIN && errno != EINTR) inoff = inlen;
        if (inoff >= inlen) { close(fds[0]); fds[0] = -1; }
        continue;
      }
      uint8_t buf[65536]; ssize_t n = read(fds[i], buf, sizeof buf);
      if (n < 0 && errno == EINTR) continue;
      if (n <= 0) { close(fds[i]); fds[i] = -1; continue; }
      tsn2_ss_add(i, buf, (size_t)n);
      if (maxbuf > 0 && (double)tsn2_ss[i].len > maxbuf && !over) { over = true; kill(pid, killsig); }
    }
  }
  free(in);
  sigaction(SIGPIPE, &oldpipe, NULL);
  int st = 0;
  for (;;) {
    if (timeout > 0 && !timed) {
      // both outputs closed, the process still running: keep waiting under the timeout
      pid_t w = waitpid(pid, &st, WNOHANG);
      if (w == pid) break;
      if (tsn2_proc_ms() - start >= timeout) { timed = true; kill(pid, killsig); continue; }
      struct timespec ts = { 0, 1000000 }; nanosleep(&ts, NULL);
      continue;
    }
    if (waitpid(pid, &st, 0) == pid || errno != EINTR) break;
  }
  if (WIFEXITED(st)) r[1] = WEXITSTATUS(st);
  else if (WIFSIGNALED(st)) { r[1] = -1; r[2] = WTERMSIG(st); }
  r[4] = timed; r[5] = over;
  TsnV a[8]; for (int i = 0; i < 6; i++) a[i] = tsn2_num(r[i]);
  a[6] = a[7] = TSN2_UNDEF;
  TSN2_NODE_ROOT_ARR(a, 8);
  TsnHC2 *vh = tsn2_bytes_proto_h(nt);
  for (int i = 1; i <= 2; i++) {
    if (modes[i] != 0) { a[5 + i] = TSN2_UNDEF; continue; }
    TsnV b = tsn2_ta_alloc(vh, TSN2_EK_U8, tsn2_ss[i].len);
    if (tsn2_ss[i].len) memcpy(tsn2_ta_ptr(tsn2_ta(b)), tsn2_ss[i].buf, tsn2_ss[i].len);
    a[5 + i] = b;
  }
  return tsn2_new_arr(8, a);
}
#endif
TSN2_FN TsnV __tsn2_kill(TsnV pid, TsnV sig) { return tsn2_num(kill((pid_t)tsn2_node_int(pid), tsn2_node_int(sig)) < 0 ? -(double)errno : 0); }
#endif
