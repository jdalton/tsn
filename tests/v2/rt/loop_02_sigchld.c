// the same as loop_01, with child exits seen through the SIGCHLD self-pipe instead of pidfd_open
#define TSN2_NO_PIDFD 1
#include "loop_01_events.c"
