// Timer-only and fd-backed waits both advance ELU. A ready pipe and its
// synchronous callback should add no idle time, even with an infinite timeout.
#include "tsn2.h"
#include "tsn2_node.h"
#include <assert.h>

static int reads;
static void on_read(void *ud, int fd, int events) {
  (void)ud;
  char c;
  assert((events & TSN2_IO_R) && read(fd, &c, 1) == 1);
  reads++;
  __tsn2_sleep_ms(tsn2_num(2));
}

static void check_wait(void) {
  double active = tsn2_d(__tsn2_loop_active_ms());
  double idle = tsn2_d(__tsn2_loop_idle_ms());
  tsn2_io_poll(5);
  assert(tsn2_d(__tsn2_loop_idle_ms()) > idle);
  assert(tsn2_d(__tsn2_loop_active_ms()) >= active);
}

int main(int argc, char **argv) {
  tsn2_gc_stack_base(__builtin_frame_address(0));
  tsn2_start(argc, argv);
  assert(tsn2_d(__tsn2_loop_active_ms()) < 0);
  tsn2_run_loop();
  check_wait();
  int p[2];
  assert(pipe(p) == 0);
  int h = tsn2_io_watch(p[0], TSN2_IO_R, on_read, NULL, TSN2_UNDEF);
  assert(h >= 0);
  check_wait();
  double idle = tsn2_d(__tsn2_loop_idle_ms());
  double active = tsn2_d(__tsn2_loop_active_ms());
  tsn2_io_poll(0);
  assert(write(p[1], "x", 1) == 1);
  tsn2_io_poll(-1);
  assert(reads == 1 && tsn2_d(__tsn2_loop_idle_ms()) == idle);
  assert(tsn2_d(__tsn2_loop_active_ms()) > active);
  tsn2_io_unwatch(h);
  close(p[0]); close(p[1]);
  tsn2_run_loop();
  assert(tsn2_d(__tsn2_loop_idle_ms()) == idle && tsn2_d(__tsn2_loop_active_ms()) > active);
  puts("loop ELU ok");
  return 0;
}
