// tsn2_fswatch.h — fs.watch for lib/node/fs.ts: libuv's Linux uv_fs_event (one inotify descriptor per process, read
// by the loop through an fd watcher in fs.ts). Included by tsn2_node.h after tsn2_tty.h.
#ifndef TSN2_FSWATCH_H
#define TSN2_FSWATCH_H
#include <sys/inotify.h>

// inotify_init1(IN_NONBLOCK | IN_CLOEXEC): the descriptor or -errno
TSN2_FN TsnV __tsn2_inotify_init(void) {
  int fd = inotify_init1(IN_NONBLOCK | IN_CLOEXEC);
  return tsn2_num(fd < 0 ? -(double)errno : (double)fd);
}
// the events libuv asks for; the watch descriptor or -errno (the same path twice gives the same descriptor)
TSN2_FN TsnV __tsn2_inotify_add(TsnV fdv, TsnV pathv) {
  char *p = tsn2_node_cstr(pathv);
  int wd = inotify_add_watch(tsn2_node_int(fdv), p, IN_ATTRIB | IN_CREATE | IN_MODIFY | IN_DELETE | IN_DELETE_SELF | IN_MOVE_SELF | IN_MOVED_FROM | IN_MOVED_TO);
  int e = errno; free(p);
  return tsn2_num(wd < 0 ? -(double)e : (double)wd);
}
TSN2_FN TsnV __tsn2_inotify_rm(TsnV fdv, TsnV wdv) { inotify_rm_watch(tsn2_node_int(fdv), tsn2_node_int(wdv)); return TSN2_UNDEF; }
TSN2_FN void tsn2_arr_push1(TsnV a, TsnV x);   // tsn2_lib.h
// the pending events as a flat array [wd, events, name, ...]: events 1 = change (IN_ATTRIB / IN_MODIFY), 2 = rename
// (anything else), both bits possible (libuv's uv__inotify_read); name is the entry's name, or null when the event is
// about the watched path itself. [] when nothing is pending.
TSN2_FN TsnV __tsn2_inotify_read(TsnV fdv) {
  int fd = tsn2_node_int(fdv);
  TsnV out = tsn2_new_arr(0, NULL);
  char buf[4096] __attribute__((aligned(__alignof__(struct inotify_event))));
  for (;;) {
    ssize_t n;
    do n = read(fd, buf, sizeof buf); while (n < 0 && errno == EINTR);
    if (n <= 0) break;
    for (char *p = buf; p < buf + n; ) {
      const struct inotify_event *e = (const struct inotify_event *)p;
      int ev = 0;
      if (e->mask & (IN_ATTRIB | IN_MODIFY)) ev |= 1;
      if (e->mask & ~(uint32_t)(IN_ATTRIB | IN_MODIFY)) ev |= 2;
      TsnV a[3] = { tsn2_num((double)e->wd), tsn2_num((double)ev), e->len ? tsn2_node_str(e->name) : TSN2_NULL };
      for (int i = 0; i < 3; i++) tsn2_arr_push1(out, a[i]);
      p += sizeof(struct inotify_event) + e->len;
    }
  }
  return out;
}
#endif
