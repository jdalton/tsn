// event sources of the v2 loop (rt/tsn2_loop.h): a pipe, a child, close callbacks, an unref'd watcher, phase order
#include "tsn2.h"
#include "tsn2_node.h"  // what generated code includes (rt/tsn2_bytes.h behind it)
static int rd, idle_h, n_reads;
static void on_close(void *ud) { printf("close: %s\n", (const char *)ud); }
static void on_child(void *ud, pid_t pid, int st) { (void)ud; (void)pid; printf("child exited: %d\n", WIFEXITED(st) ? WEXITSTATUS(st) : -1); tsn2_on_close(on_close, "child"); }
static void on_read(void *ud, int fd, int ev) {
  (void)ud; char buf[64]; ssize_t n = read(fd, buf, sizeof buf);
  if (n > 0) { n_reads++; printf("read: %.*s", (int)n, buf); return; }
  printf("eof%s\n", ev & TSN2_IO_ERR ? " (hup)" : "");
  tsn2_io_unwatch(rd);
  close(fd);
  tsn2_on_close(on_close, "pipe");
}
static void on_idle(void *ud, int fd, int ev) { (void)ud; (void)fd; (void)ev; printf("never\n"); }
int main(int argc, char **argv) {
  tsn2_start(argc, argv);
  int p[2], q[2];
  if (pipe(p) || pipe(q)) return 2;
  fflush(stdout);
  pid_t pid = fork();
  if (pid == 0) {
    close(p[0]);
    struct timespec ts = {0, 20 * 1000000}; nanosleep(&ts, NULL);
    ssize_t r = write(p[1], "hello\n", 6); (void)r;
    close(p[1]);
    ts.tv_nsec = 80 * 1000000; nanosleep(&ts, NULL);
    _exit(3);
  }
  close(p[1]);
  rd = tsn2_io_watch(p[0], TSN2_IO_R, on_read, NULL, TSN2_UNDEF);
  int again = tsn2_io_watch(p[0], TSN2_IO_R, on_read, NULL, TSN2_UNDEF); int eexist = errno == EEXIST;
  printf("watch: %d, again: %d (errno EEXIST: %d)\n", rd >= 0, again, eexist);
  // a watcher nobody will wake: unref'd, it does not keep the loop alive
  idle_h = tsn2_io_watch(q[0], TSN2_IO_R, on_idle, NULL, TSN2_UNDEF);
  tsn2_io_ref(idle_h, false);
  printf("child watch: %d\n", tsn2_child_watch(pid, on_child, NULL, TSN2_UNDEF) >= 0);
  printf("main done\n");
  return tsn2_exit();
}
