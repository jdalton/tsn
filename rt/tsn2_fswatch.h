// tsn2_fswatch.h — fs.watch for lib/node/fs.ts: libuv's Linux uv_fs_event (one inotify descriptor per process, read
// by the loop through an fd watcher in fs.ts). Included by tsn2_node.h after tsn2_tty.h.
#ifndef TSN2_FSWATCH_H
#define TSN2_FSWATCH_H
TSN2_FN void tsn2_arr_push1(TsnV a, TsnV x);   // tsn2_lib.h
#ifdef __APPLE__
#include <sys/event.h>
typedef struct {
  int wd, vfd;
  bool live, is_dir;
  char *path;
  char **ents;
  size_t nents;
} TsnFsW2;
TSN2_VAR TsnFsW2 *tsn2_fsw;
TSN2_VAR int tsn2_nfsw;
TSN2_VAR int tsn2_fswcap;
TSN2_VAR int tsn2_fsw_next TSN2_I(= 1);

TSN2_FN void tsn2_fsw_free_ents(char **ents, size_t n) {
  for (size_t i = 0; i < n; i++) free(ents[i]);
  free(ents);
}
TSN2_FN char **tsn2_fsw_scan(const char *path, size_t *out_n) {
  DIR *d = opendir(path);
  *out_n = 0;
  if (!d) return NULL;
  char **v = NULL; size_t n = 0, cap = 0; struct dirent *ent;
  while ((ent = readdir(d)) != NULL) {
    if (!strcmp(ent->d_name, ".") || !strcmp(ent->d_name, "..")) continue;
    if (n == cap) { cap = cap ? cap * 2 : 16; v = (char **)realloc(v, cap * sizeof(char *)); }
    v[n++] = strdup(ent->d_name);
  }
  closedir(d);
  *out_n = n;
  return v;
}
TSN2_FN bool tsn2_fsw_has(char **v, size_t n, const char *s) {
  for (size_t i = 0; i < n; i++) if (!strcmp(v[i], s)) return true;
  return false;
}
TSN2_FN TsnV __tsn2_inotify_init(void) {
  int kq = kqueue();
  if (kq >= 0) fcntl(kq, F_SETFD, FD_CLOEXEC);
  return tsn2_num(kq < 0 ? -(double)errno : (double)kq);
}
TSN2_FN TsnV __tsn2_inotify_add(TsnV fdv, TsnV pathv) {
  int kq = tsn2_node_int(fdv);
  char *p = tsn2_node_cstr(pathv);
  for (int i = 0; i < tsn2_nfsw; i++) {
    if (tsn2_fsw[i].live && !strcmp(tsn2_fsw[i].path, p)) { free(p); return tsn2_num((double)tsn2_fsw[i].wd); }
  }
  int vfd = open(p, O_EVTONLY | O_CLOEXEC);
  if (vfd < 0) { int e = errno; free(p); return tsn2_num(-(double)e); }
  struct stat st;
  bool is_dir = fstat(vfd, &st) == 0 && S_ISDIR(st.st_mode);
  int slot = -1;
  for (int i = 0; i < tsn2_nfsw; i++) if (!tsn2_fsw[i].live) { slot = i; break; }
  if (slot < 0) {
    if (tsn2_nfsw == tsn2_fswcap) { tsn2_fswcap = tsn2_fswcap ? tsn2_fswcap * 2 : 8; tsn2_fsw = (TsnFsW2 *)realloc(tsn2_fsw, sizeof(TsnFsW2) * (size_t)tsn2_fswcap); }
    slot = tsn2_nfsw++;
  }
  int wd = tsn2_fsw_next++;
  struct kevent ev;
  EV_SET(&ev, (uintptr_t)vfd, EVFILT_VNODE, EV_ADD | EV_ENABLE | EV_CLEAR,
         NOTE_WRITE | NOTE_EXTEND | NOTE_ATTRIB | NOTE_DELETE | NOTE_RENAME | NOTE_REVOKE, 0, (void *)(intptr_t)wd);
  if (kevent(kq, &ev, 1, NULL, 0, NULL) < 0) { int e = errno; close(vfd); free(p); return tsn2_num(-(double)e); }
  TsnFsW2 *w = &tsn2_fsw[slot];
  w->wd = wd; w->vfd = vfd; w->live = true; w->is_dir = is_dir; w->path = p;
  w->ents = is_dir ? tsn2_fsw_scan(p, &w->nents) : NULL;
  if (!is_dir) w->nents = 0;
  return tsn2_num((double)wd);
}
TSN2_FN TsnV __tsn2_inotify_rm(TsnV fdv, TsnV wdv) {
  (void)fdv;
  int wd = tsn2_node_int(wdv);
  for (int i = 0; i < tsn2_nfsw; i++) {
    if (tsn2_fsw[i].live && tsn2_fsw[i].wd == wd) {
      close(tsn2_fsw[i].vfd);
      free(tsn2_fsw[i].path);
      tsn2_fsw_free_ents(tsn2_fsw[i].ents, tsn2_fsw[i].nents);
      tsn2_fsw[i].live = false;
      tsn2_fsw[i].path = NULL;
      tsn2_fsw[i].ents = NULL;
      tsn2_fsw[i].nents = 0;
      break;
    }
  }
  return TSN2_UNDEF;
}
TSN2_FN TsnV __tsn2_inotify_read(TsnV fdv) {
  int kq = tsn2_node_int(fdv);
  TsnV out = tsn2_new_arr(0, NULL);
  struct kevent evs[64];
  struct timespec zero = { 0, 0 };
  for (;;) {
    int n;
    do n = kevent(kq, NULL, 0, evs, 64, &zero); while (n < 0 && errno == EINTR);
    if (n <= 0) break;
    for (int i = 0; i < n; i++) {
      int wd = (int)(intptr_t)evs[i].udata;
      uint32_t ff = evs[i].fflags;
      TsnFsW2 *w = NULL;
      for (int j = 0; j < tsn2_nfsw; j++) if (tsn2_fsw[j].live && tsn2_fsw[j].wd == wd) { w = &tsn2_fsw[j]; break; }
      if (!w) continue;
      bool emitted = false;
      if (w->is_dir && (ff & (NOTE_WRITE | NOTE_EXTEND))) {
        size_t nn = 0;
        char **cur = tsn2_fsw_scan(w->path, &nn);
        for (size_t k = 0; k < nn; k++) {
          if (!tsn2_fsw_has(w->ents, w->nents, cur[k])) {
            TsnV a[3] = { tsn2_num((double)wd), tsn2_num(2), tsn2_node_str(cur[k]) };
            for (int m = 0; m < 3; m++) tsn2_arr_push1(out, a[m]);
            emitted = true;
          }
        }
        for (size_t k = 0; k < w->nents; k++) {
          if (!tsn2_fsw_has(cur, nn, w->ents[k])) {
            TsnV a[3] = { tsn2_num((double)wd), tsn2_num(2), tsn2_node_str(w->ents[k]) };
            for (int m = 0; m < 3; m++) tsn2_arr_push1(out, a[m]);
            emitted = true;
          }
        }
        tsn2_fsw_free_ents(w->ents, w->nents);
        w->ents = cur; w->nents = nn;
      }
      if (!emitted) {
        int ev = 0;
        if (ff & (NOTE_WRITE | NOTE_EXTEND | NOTE_ATTRIB)) ev |= 1;
        if (ff & (NOTE_DELETE | NOTE_RENAME | NOTE_REVOKE)) ev |= 2;
        if (!ev) ev = 1;
        TsnV a[3] = { tsn2_num((double)wd), tsn2_num((double)ev), TSN2_NULL };
        for (int m = 0; m < 3; m++) tsn2_arr_push1(out, a[m]);
      }
    }
  }
  return out;
}
#else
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
#endif
