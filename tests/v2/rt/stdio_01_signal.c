// Interrupt a real flush deterministically after the bytes reach the file
// but before the runtime knows that fwrite has completed.
#include <stdio.h>
#include <signal.h>
#include <sys/wait.h>
#include <unistd.h>
static int interrupt_write;
static size_t test_write(const void *p, size_t size, size_t count, FILE *stream) {
  size_t result = fwrite(p, size, count, stream);
  if (stream == stdout && interrupt_write) {
    interrupt_write = 0;
    fflush(stream);
    raise(SIGTERM);
  }
  return result;
}
#define fwrite test_write
#include "tsn2.h"
#undef fwrite
#include "tsn2_node.h"

static char payload[65537];
static int check_pipe(int full) {
  pid_t child = fork();
  if (child < 0) return 1;
  if (!child) {
    alarm(3);
    int fds[2];
    if (pipe(fds) || dup2(fds[1], STDOUT_FILENO) < 0) _exit(2);
    signal(SIGPIPE, SIG_DFL);
    if (full) {
      int flags = fcntl(fds[1], F_GETFL);
      if (fcntl(fds[1], F_SETFL, flags | O_NONBLOCK)) _exit(3);
      while (write(fds[1], payload, PIPE_BUF) > 0) {}
      if (errno != EAGAIN || fcntl(fds[1], F_SETFL, flags)) _exit(4);
    } else close(fds[0]);
    tsn2_out(payload, 23);
    raise(SIGTERM);
    _exit(5);
  }
  int status;
  return waitpid(child, &status, 0) != child || !WIFSIGNALED(status) || WTERMSIG(status) != SIGTERM;
}

static int check(size_t n, int interrupt) {
  FILE *file = tmpfile();
  if (!file) return 1;
  pid_t child = fork();
  if (child < 0) return 2;
  if (!child) {
    alarm(3);
    if (dup2(fileno(file), STDOUT_FILENO) < 0) _exit(2);
    interrupt_write = interrupt;
    tsn2_out(payload, n);
    if (interrupt) tsn2_flush();
    else raise(SIGTERM);
    _exit(3);
  }
  int status;
  if (waitpid(child, &status, 0) != child || !WIFSIGNALED(status) || WTERMSIG(status) != SIGTERM) return 3;
  rewind(file);
  char bytes[sizeof payload + 1];
  size_t count = fread(bytes, 1, sizeof bytes, file);
  fclose(file);
  return count != n || memcmp(payload, bytes, n) != 0;
}
int main(int argc, char **argv) {
  memset(payload, 'x', sizeof payload);
  if (check(23, 0) || check(23, 1) || check(65536, 1) || check(sizeof payload, 1)) return 1;
  if (check_pipe(0) || check_pipe(1)) return 2;
  puts("signal output once");
  return 0;
}
