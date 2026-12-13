// tsn2_net.h — node:net's system side for v2 (lib/node/internal/net.ts, the TCP handle): non-blocking TCP and
// Unix-domain sockets. Ported from v1's rt/tsn_sock.h. Readiness comes from the loop's fd watchers (tsn2_fdio.h
// __tsn2_io_watch); reads use __tsn2_fd_read_nb. Numbers are returned as fd / count, or -errno (getaddrinfo failures as
// libuv's UV_EAI_* values). Included by tsn2_node.h after tsn2_fdio.h. Linux only.
#ifndef TSN2_NET_H
#define TSN2_NET_H
#include <sys/socket.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <sys/un.h>
#include <arpa/inet.h>
#include <netdb.h>
#include <stddef.h>

TSN2_FN int tsn2_sock_socket(int family) {
  int fd = socket(family, SOCK_STREAM, 0);
  if (fd < 0) return -1;
  fcntl(fd, F_SETFL, O_NONBLOCK);
  fcntl(fd, F_SETFD, FD_CLOEXEC);
#ifdef SO_NOSIGPIPE
  { int one = 1; setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &one, sizeof one); }
#endif
  return fd;
}
TSN2_FN int tsn2_eai_to_uv(int e) {
#ifdef EAI_NONAME
  if (e == EAI_NONAME) return -3008;
#endif
#ifdef EAI_NODATA
  if (e == EAI_NODATA) return -3007;
#endif
#ifdef EAI_AGAIN
  if (e == EAI_AGAIN) return -3001;
#endif
  return -3003;
}
// an IP literal or a host name → sockaddr: 0 or a negative libuv code
TSN2_FN int tsn2_sock_resolve(const char *host, int port, struct sockaddr_storage *out, socklen_t *outlen) {
  struct in_addr a4; struct in6_addr a6;
  if (inet_pton(AF_INET, host, &a4) == 1) {
    struct sockaddr_in *s = (struct sockaddr_in *)out; memset(s, 0, sizeof *s);
    s->sin_family = AF_INET; s->sin_port = htons((uint16_t)port); s->sin_addr = a4; *outlen = sizeof *s; return 0;
  }
  if (inet_pton(AF_INET6, host, &a6) == 1) {
    struct sockaddr_in6 *s = (struct sockaddr_in6 *)out; memset(s, 0, sizeof *s);
    s->sin6_family = AF_INET6; s->sin6_port = htons((uint16_t)port); s->sin6_addr = a6; *outlen = sizeof *s; return 0;
  }
  struct addrinfo hints; memset(&hints, 0, sizeof hints); hints.ai_family = AF_UNSPEC; hints.ai_socktype = SOCK_STREAM;
  char ps[16]; snprintf(ps, sizeof ps, "%d", port);
  struct addrinfo *res = NULL; int r = getaddrinfo(host, ps, &hints, &res);
  if (r != 0 || !res) { if (res) freeaddrinfo(res); return tsn2_eai_to_uv(r); }
  memcpy(out, res->ai_addr, res->ai_addrlen); *outlen = res->ai_addrlen; freeaddrinfo(res); return 0;
}
// host → [ip, "IPv4" | "IPv6", ...]; on failure [code] (a negative number). family: 4, 6, else (0 / undefined) any
TSN2_FN TsnV __tsn2_getaddrinfo(TsnV hostv, TsnV portv, TsnV famv) {
  char *h = tsn2_node_cstr(hostv);
  int fam = famv == TSN2_UNDEF ? 0 : tsn2_node_int(famv);
  struct addrinfo hints; memset(&hints, 0, sizeof hints); hints.ai_family = fam == 4 ? AF_INET : fam == 6 ? AF_INET6 : AF_UNSPEC; hints.ai_socktype = SOCK_STREAM;
  char ps[16]; snprintf(ps, sizeof ps, "%d", tsn2_node_int(portv));
  struct addrinfo *res = NULL; int r = getaddrinfo(h, ps, &hints, &res); free(h);
  if (r != 0 || !res) { if (res) freeaddrinfo(res); TsnV e = tsn2_num((double)tsn2_eai_to_uv(r)); return tsn2_new_arr(1, &e); }
  int n = 0; for (struct addrinfo *p = res; p; p = p->ai_next) n += 2;
  char **v = (char **)calloc((size_t)n + 1, sizeof(char *)); int k = 0;
  for (struct addrinfo *p = res; p; p = p->ai_next) {
    char ip[INET6_ADDRSTRLEN];
    if (p->ai_family == AF_INET) { if (!inet_ntop(AF_INET, &((struct sockaddr_in *)p->ai_addr)->sin_addr, ip, sizeof ip)) continue; v[k++] = strdup(ip); v[k++] = strdup("IPv4"); }
    else if (p->ai_family == AF_INET6) { if (!inet_ntop(AF_INET6, &((struct sockaddr_in6 *)p->ai_addr)->sin6_addr, ip, sizeof ip)) continue; v[k++] = strdup(ip); v[k++] = strdup("IPv6"); }
  }
  freeaddrinfo(res);
  TsnV out = tsn2_node_strs(k, v);
  for (int i = 0; i < k; i++) free(v[i]);
  free(v);
  return out;
}
// a Unix-domain address; a path starting with \0 is Linux's abstract namespace. 0 when too long.
TSN2_FN socklen_t tsn2_sock_unix_addr(TsnV pathv, struct sockaddr_un *sa) {
  size_t len = 0; char *d = tsn2_node_utf8(pathv, &len);
  memset(sa, 0, sizeof *sa); sa->sun_family = AF_UNIX;
  size_t off = offsetof(struct sockaddr_un, sun_path); socklen_t r = 0;
  if (len > 0 && d[0] == 0) { if (len - 1 < sizeof sa->sun_path) { memcpy(sa->sun_path + 1, d + 1, len - 1); r = (socklen_t)(off + len); } }
  else if (len < sizeof sa->sun_path) { memcpy(sa->sun_path, d, len); sa->sun_path[len] = 0; r = (socklen_t)(off + len + 1); }
  free(d);
  return r;
}

TSN2_FN TsnV __tsn2_tcp_listen(TsnV hostv, TsnV portv, TsnV backlogv) {
  struct sockaddr_storage ss; socklen_t sl; char *h = tsn2_node_cstr(hostv);
  int ok = tsn2_sock_resolve(h, tsn2_node_int(portv), &ss, &sl); free(h);
  if (ok < 0) return tsn2_num((double)ok);
  int fd = tsn2_sock_socket(ss.ss_family); if (fd < 0) return tsn2_num(-(double)errno);
  int one = 1; setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &one, sizeof one);
  if (ss.ss_family == AF_INET6) { int zero = 0; setsockopt(fd, IPPROTO_IPV6, IPV6_V6ONLY, &zero, sizeof zero); }
  if (bind(fd, (struct sockaddr *)&ss, sl) < 0 || listen(fd, tsn2_node_int(backlogv)) < 0) { int e = errno; close(fd); return tsn2_num(-(double)e); }
  return tsn2_num((double)fd);
}
TSN2_FN TsnV __tsn2_unix_listen(TsnV pathv, TsnV backlogv) {
  struct sockaddr_un sa; socklen_t sl = tsn2_sock_unix_addr(pathv, &sa);
  if (sl == 0) return tsn2_num(-(double)ENAMETOOLONG);
  int fd = tsn2_sock_socket(AF_UNIX); if (fd < 0) return tsn2_num(-(double)errno);
  if (bind(fd, (struct sockaddr *)&sa, sl) < 0 || listen(fd, tsn2_node_int(backlogv)) < 0) { int e = errno; close(fd); return tsn2_num(-(double)e); }
  return tsn2_num((double)fd);
}
// a non-blocking connect: the fd (the connection completes later: __tsn2_sock_check) or -errno
TSN2_FN TsnV __tsn2_tcp_connect(TsnV hostv, TsnV portv) {
  struct sockaddr_storage ss; socklen_t sl; char *h = tsn2_node_cstr(hostv);
  int ok = tsn2_sock_resolve(h, tsn2_node_int(portv), &ss, &sl); free(h);
  if (ok < 0) return tsn2_num((double)ok);
  int fd = tsn2_sock_socket(ss.ss_family); if (fd < 0) return tsn2_num(-(double)errno);
  if (connect(fd, (struct sockaddr *)&ss, sl) < 0 && errno != EINPROGRESS) { int e = errno; close(fd); return tsn2_num(-(double)e); }
  return tsn2_num((double)fd);
}
TSN2_FN TsnV __tsn2_unix_connect(TsnV pathv) {
  struct sockaddr_un sa; socklen_t sl = tsn2_sock_unix_addr(pathv, &sa);
  if (sl == 0) return tsn2_num(-(double)ENAMETOOLONG);
  int fd = tsn2_sock_socket(AF_UNIX); if (fd < 0) return tsn2_num(-(double)errno);
  if (connect(fd, (struct sockaddr *)&sa, sl) < 0 && errno != EINPROGRESS) { int e = errno; close(fd); return tsn2_num(-(double)e); }
  return tsn2_num((double)fd);
}
// a connecting socket: 0 when connected, -EINPROGRESS while still connecting, else -errno
TSN2_FN TsnV __tsn2_sock_check(TsnV fdv) {
  int fd = tsn2_node_int(fdv), e = 0; socklen_t l = sizeof e;
  if (getsockopt(fd, SOL_SOCKET, SO_ERROR, &e, &l) < 0) return tsn2_num(-(double)errno);
  if (e) return tsn2_num(-(double)e);
  struct sockaddr_storage ss; socklen_t sl = sizeof ss;
  if (getpeername(fd, (struct sockaddr *)&ss, &sl) < 0) return tsn2_num(errno == ENOTCONN ? -(double)EINPROGRESS : -(double)errno);
  return tsn2_num(0);
}
TSN2_FN TsnV __tsn2_sock_accept(TsnV fdv) {
  int n = accept(tsn2_node_int(fdv), NULL, NULL);
  if (n < 0) return tsn2_num(-(double)errno);
  fcntl(n, F_SETFL, O_NONBLOCK); fcntl(n, F_SETFD, FD_CLOEXEC);
#ifdef SO_NOSIGPIPE
  { int one = 1; setsockopt(n, SOL_SOCKET, SO_NOSIGPIPE, &one, sizeof one); }
#endif
  return tsn2_num((double)n);
}
TSN2_FN TsnV __tsn2_sock_shutdown(TsnV fdv, TsnV howv) { return tsn2_num(shutdown(tsn2_node_int(fdv), tsn2_node_int(howv)) < 0 ? -(double)errno : 0); }
TSN2_FN TsnV __tsn2_sock_set_linger0(TsnV fdv) { struct linger l = { 1, 0 }; return tsn2_num(setsockopt(tsn2_node_int(fdv), SOL_SOCKET, SO_LINGER, &l, sizeof l) < 0 ? -(double)errno : 0); }
TSN2_FN TsnV __tsn2_sock_set_nodelay(TsnV fdv, TsnV on) { int v = tsn2_truthy(on); return tsn2_num(setsockopt(tsn2_node_int(fdv), IPPROTO_TCP, TCP_NODELAY, &v, sizeof v) < 0 ? -(double)errno : 0); }
TSN2_FN TsnV __tsn2_sock_set_keepalive(TsnV fdv, TsnV on, TsnV delayv) {
  int fd = tsn2_node_int(fdv), v = tsn2_truthy(on);
  if (setsockopt(fd, SOL_SOCKET, SO_KEEPALIVE, &v, sizeof v) < 0) return tsn2_num(-(double)errno);
#ifdef TCP_KEEPIDLE
  int d = tsn2_node_int(delayv); if (v && d > 0) setsockopt(fd, IPPROTO_TCP, TCP_KEEPIDLE, &d, sizeof d);
#elif defined(TCP_KEEPALIVE)
  int d = tsn2_node_int(delayv); if (v && d > 0) setsockopt(fd, IPPROTO_TCP, TCP_KEEPALIVE, &d, sizeof d);
#else
  (void)delayv;
#endif
  return tsn2_num(0);
}
// one non-blocking send of view bytes [off, off + len) (no SIGPIPE): the count, or -errno (-EAGAIN: the kernel is full)
TSN2_FN TsnV __tsn2_sock_write(TsnV fdv, TsnV v, TsnV offv, TsnV lenv) {
  if (!tsn2_is_bytes(v)) return tsn2_ta_need(v);
  TsnTA2 *t = tsn2_ta(v); size_t off = (size_t)tsn2_tonum(offv), len = (size_t)tsn2_tonum(lenv);
  if (off + len > tsn2_ta_bytes(t)) return tsn2_bytes_err(TSN2_B_RANGE, "ERR_OUT_OF_RANGE", "write out of the buffer's bounds");
  ssize_t n;
#ifdef MSG_NOSIGNAL
  do { n = send(tsn2_node_int(fdv), tsn2_ta_ptr(t) + off, len, MSG_NOSIGNAL); } while (n < 0 && errno == EINTR);
#else
  do { n = send(tsn2_node_int(fdv), tsn2_ta_ptr(t) + off, len, 0); } while (n < 0 && errno == EINTR);
#endif
  if (n < 0 && errno == ENOTSOCK) {   // a pipe (net.Socket({ fd })): write(2) with SIGPIPE ignored
    struct sigaction ign = { 0 }, oldpipe; ign.sa_handler = SIG_IGN; sigaction(SIGPIPE, &ign, &oldpipe);
    do { n = write(tsn2_node_int(fdv), tsn2_ta_ptr(t) + off, len); } while (n < 0 && errno == EINTR);
    int e = errno; sigaction(SIGPIPE, &oldpipe, NULL); errno = e;
  }
  return tsn2_num(n < 0 ? -(double)errno : (double)n);
}
// what 0: getsockname, 1: getpeername → TCP [address, family, port]; Unix [path]; [] when unavailable
TSN2_FN TsnV __tsn2_sock_addr(TsnV fdv, TsnV whatv) {
  int fd = tsn2_node_int(fdv); struct sockaddr_storage ss; socklen_t sl = sizeof ss;
  int r = tsn2_node_int(whatv) == 0 ? getsockname(fd, (struct sockaddr *)&ss, &sl) : getpeername(fd, (struct sockaddr *)&ss, &sl);
  if (r < 0) return tsn2_new_arr(0, NULL);
  char ip[INET6_ADDRSTRLEN], port[16];
  if (ss.ss_family == AF_INET || ss.ss_family == AF_INET6) {
    bool v4 = ss.ss_family == AF_INET;
    const void *a = v4 ? (const void *)&((struct sockaddr_in *)&ss)->sin_addr : (const void *)&((struct sockaddr_in6 *)&ss)->sin6_addr;
    if (!inet_ntop(ss.ss_family, a, ip, sizeof ip)) return tsn2_new_arr(0, NULL);
    snprintf(port, sizeof port, "%u", (unsigned)ntohs(v4 ? ((struct sockaddr_in *)&ss)->sin_port : ((struct sockaddr_in6 *)&ss)->sin6_port));
    char *v[3] = { ip, (char *)(v4 ? "IPv4" : "IPv6"), port };
    return tsn2_node_strs(3, v);
  }
  if (ss.ss_family == AF_UNIX) {
    struct sockaddr_un *s = (struct sockaddr_un *)&ss; socklen_t off = offsetof(struct sockaddr_un, sun_path);
    size_t len = sl > off ? sl - off : 0;
    if (len > 0 && s->sun_path[len - 1] == 0) len--;
    TsnV p = tsn2_node_from_utf8(s->sun_path, len);
    return tsn2_new_arr(1, &p);
  }
  return tsn2_new_arr(0, NULL);
}
// fn() in the loop's close phase (libuv's uv_close callbacks)
TSN2_FN void tsn2_net_on_close(void *ud) {
  int s = (int)(intptr_t)ud;
  if (s >= tsn2_nfdcb || !tsn2_fdcb[s].live) return;
  TsnV fn = tsn2_fdcb[s].fn; tsn2_fdcb[s].live = false; tsn2_fdcb[s].fn = TSN2_UNDEF;
  tsn2_call(fn, TSN2_UNDEF, 0, NULL);
}
TSN2_FN TsnV __tsn2_close_cb(TsnV fn) { int s = tsn2_fdcb_new(fn, true); tsn2_on_close(tsn2_net_on_close, (void *)(intptr_t)s); return TSN2_UNDEF; }
#endif
