// tsn2_tls.h — natives of node:tls for v2 (lib/node/internal/tls.ts) over the sans-IO rustls sessions of net/src/tls.rs
// (net/'s libtsn_net.a, the library v1's rt/tsn_tls.h uses). Everything is synchronous and on the main thread: the TLSWrap
// handle in TypeScript moves bytes between the socket descriptor and the session; nothing here holds a TsnV.
// Included by tsn2_node.h when the generated C defines TSN2_NET (the program's link set has "net": src/lir_opt.rs).
//
// Ids (contexts, sessions) are the library's u64 counters, passed as numbers. Byte blocks the library returns are kept in
// one pending slot: __tsn2_tls_take / _info_bytes / _roots return their length, __tsn2_tls_fetch(view) copies the block into
// a view of that length and frees it (the TS side allocates the Buffer, so no Buffer is built in C).
#ifndef TSN2_TLS_H
#define TSN2_TLS_H

extern uint64_t tsn_tls_ctx_new(int32_t server, const uint8_t *cert, size_t cert_len, const uint8_t *key, size_t key_len, const uint8_t *ca, size_t ca_len,
                                int32_t has_ca, const uint8_t *alpn, size_t alpn_len, const uint8_t *minv, size_t minv_len, const uint8_t *maxv, size_t maxv_len);
extern void tsn_tls_last_error(uint8_t **out, size_t *out_len);
extern void tsn_tls_ctx_free(uint64_t ctx);
extern uint64_t tsn_tls_new(uint64_t ctx, const uint8_t *name, size_t name_len);
extern int32_t tsn_tls_feed(uint64_t id, const uint8_t *p, size_t n);
extern void tsn_tls_take(uint64_t id, int32_t which, uint8_t **out, size_t *out_len);
extern int32_t tsn_tls_write(uint64_t id, const uint8_t *p, size_t n);
extern int32_t tsn_tls_state(uint64_t id);
extern void tsn_tls_info(uint64_t id, int32_t what, uint8_t **out, size_t *out_len);
extern void tsn_tls_close_notify(uint64_t id);
extern void tsn_tls_free(uint64_t id);
extern void tsn_tls_roots(int32_t which, uint8_t **out, size_t *out_len);
extern int32_t tsn_tls_set_default(const uint8_t *p, size_t n);
extern void tsn_tls_x509(const uint8_t *p, size_t n, uint8_t **out, size_t *out_len);
extern void tsn_tls_pem_der(const uint8_t *p, size_t n, uint8_t **out, size_t *out_len);
extern void tsn_net_free(uint8_t *data, size_t len);

TSN2_VAR struct { uint8_t *p; size_t n; } tsn2_tls_pend;   // the block __tsn2_tls_fetch copies next

TSN2_FN uint64_t tsn2_tls_id(TsnV v) { return (uint64_t)tsn2_tonum(v); }
TSN2_FN TsnV tsn2_tls_num(uint64_t id) { return tsn2_num((double)id); }   // counters from 1: far below 2^53
// a string argument as UTF-8 bytes (malloc'd, NUL-terminated); *n its length
TSN2_FN char *tsn2_tls_bytes_of(TsnV s, size_t *n) { char *p = tsn2_node_cstr(s); *n = strlen(p); return p; }
// a Rust block → a JS string (UTF-8), freeing the block
TSN2_FN TsnV tsn2_tls_text(uint8_t *p, size_t n) { TsnV s = tsn2_node_from_utf8((const char *)(p ? (const char *)p : ""), n); if (p) tsn_net_free(p, n); return s; }
// a Rust block kept for __tsn2_tls_fetch; returns its length
TSN2_FN TsnV tsn2_tls_keep(uint8_t *p, size_t n) {
  if (tsn2_tls_pend.p) tsn_net_free(tsn2_tls_pend.p, tsn2_tls_pend.n);
  tsn2_tls_pend.p = p; tsn2_tls_pend.n = n;
  return tsn2_num((double)n);
}
TSN2_FN bool tsn2_tls_view(TsnV v, uint8_t **p, size_t *n) {
  if (!tsn2_is_bytes(v)) return false;
  TsnTA2 *t = tsn2_ta(v); *p = tsn2_ta_ptr(t); *n = tsn2_ta_bytes(t); return true;
}

// A secure context: server (cert chain + key PEMs) or client (ca PEMs replacing the default store when hasCa). alpn: names
// separated by "\n"; minv / maxv: "TLSv1.2" / "TLSv1.3" or "". The id, 0 on error (__tsn2_tls_last_error).
TSN2_FN TsnV __tsn2_tls_ctx(TsnV server, TsnV cert, TsnV key, TsnV ca, TsnV has_ca, TsnV alpn, TsnV minv, TsnV maxv) {
  size_t n1, n2, n3, n4, n5, n6;
  char *c = tsn2_tls_bytes_of(cert, &n1), *k = tsn2_tls_bytes_of(key, &n2), *a = tsn2_tls_bytes_of(ca, &n3), *al = tsn2_tls_bytes_of(alpn, &n4);
  char *mi = tsn2_tls_bytes_of(minv, &n5), *ma = tsn2_tls_bytes_of(maxv, &n6);
  uint64_t id = tsn_tls_ctx_new(tsn2_truthy(server), (const uint8_t *)c, n1, (const uint8_t *)k, n2, (const uint8_t *)a, n3, tsn2_truthy(has_ca),
                                (const uint8_t *)al, n4, (const uint8_t *)mi, n5, (const uint8_t *)ma, n6);
  free(c); free(k); free(a); free(al); free(mi); free(ma);
  return tsn2_tls_num(id);
}
TSN2_FN TsnV __tsn2_tls_last_error(void) { uint8_t *p; size_t n; tsn_tls_last_error(&p, &n); return tsn2_tls_text(p, n); }
TSN2_FN TsnV __tsn2_tls_ctx_free(TsnV ctx) { tsn_tls_ctx_free(tsn2_tls_id(ctx)); return TSN2_UNDEF; }
// a session on a context (name: the server name a client connects to); 0 on error
TSN2_FN TsnV __tsn2_tls_new(TsnV ctx, TsnV name) {
  size_t n; char *s = tsn2_tls_bytes_of(name, &n); uint64_t id = tsn_tls_new(tsn2_tls_id(ctx), (const uint8_t *)s, n); free(s);
  return tsn2_tls_num(id);
}
// ciphertext received (view[off, off + len)); undefined data: the transport reached EOF. 0, or -1 on a fatal TLS error (the
// alert to send is then in the ciphertext)
TSN2_FN TsnV __tsn2_tls_feed(TsnV id, TsnV data, TsnV off, TsnV len) {
  if (data == TSN2_UNDEF) return tsn2_num((double)tsn_tls_feed(tsn2_tls_id(id), NULL, 0));
  uint8_t *p; size_t n; if (!tsn2_tls_view(data, &p, &n)) return tsn2_unsup("tls feed of a non-view");
  size_t o = (size_t)tsn2_node_int(off), l = (size_t)tsn2_node_int(len);
  if (o > n || l > n - o) return tsn2_unsup("tls feed out of the buffer");
  return tsn2_num((double)tsn_tls_feed(tsn2_tls_id(id), p + o, l));
}
// the pending plaintext (0) or ciphertext to send (1): its length; the bytes come with __tsn2_tls_fetch
TSN2_FN TsnV __tsn2_tls_take(TsnV id, TsnV which) { uint8_t *p; size_t n; tsn_tls_take(tsn2_tls_id(id), tsn2_node_int(which), &p, &n); return tsn2_tls_keep(p, n); }
// copy the kept block into view (exactly its length) and free it
TSN2_FN TsnV __tsn2_tls_fetch(TsnV view) {
  uint8_t *p; size_t n; if (!tsn2_tls_view(view, &p, &n) || n != tsn2_tls_pend.n) return tsn2_unsup("tls fetch into a wrong view");
  if (n) memcpy(p, tsn2_tls_pend.p, n);
  if (tsn2_tls_pend.p) tsn_net_free(tsn2_tls_pend.p, tsn2_tls_pend.n);
  tsn2_tls_pend.p = NULL; tsn2_tls_pend.n = 0;
  return TSN2_UNDEF;
}
// plaintext to send (view[off, off + len)). 0, or -1 when the session failed
TSN2_FN TsnV __tsn2_tls_write(TsnV id, TsnV data, TsnV off, TsnV len) {
  uint8_t *p; size_t n; if (!tsn2_tls_view(data, &p, &n)) return tsn2_unsup("tls write of a non-view");
  size_t o = (size_t)tsn2_node_int(off), l = (size_t)tsn2_node_int(len);
  if (o > n || l > n - o) return tsn2_unsup("tls write out of the buffer");
  return tsn2_num((double)tsn_tls_write(tsn2_tls_id(id), p + o, l));
}
// bits: 1 handshaking, 2 close_notify received, 4 fatal error, 8 plaintext pending, 16 ciphertext pending
TSN2_FN TsnV __tsn2_tls_state(TsnV id) { return tsn2_num((double)tsn_tls_state(tsn2_tls_id(id))); }
// 0 ALPN, 1 protocol, 2 cipher (OpenSSL name), 3 cipher standard name, 4 verify error code, 5 its message, 6 SNI received, 7 fatal error text
TSN2_FN TsnV __tsn2_tls_info(TsnV id, TsnV what) { uint8_t *p; size_t n; tsn_tls_info(tsn2_tls_id(id), tsn2_node_int(what), &p, &n); return tsn2_tls_text(p, n); }
// DER of the peer's certificate i (0 = the leaf): its length (0 when there is none); the bytes come with __tsn2_tls_fetch
TSN2_FN TsnV __tsn2_tls_peer_cert(TsnV id, TsnV i) { uint8_t *p; size_t n; tsn_tls_info(tsn2_tls_id(id), 100 + tsn2_node_int(i), &p, &n); return tsn2_tls_keep(p, n); }
TSN2_FN TsnV __tsn2_tls_close_notify(TsnV id) { tsn_tls_close_notify(tsn2_tls_id(id)); return TSN2_UNDEF; }
TSN2_FN TsnV __tsn2_tls_free(TsnV id) { tsn_tls_free(tsn2_tls_id(id)); return TSN2_UNDEF; }
// PEM certificates separated by "\n": 0 default, 1 bundled, 2 extra (NODE_EXTRA_CA_CERTS), 3 system
TSN2_FN TsnV __tsn2_tls_roots(TsnV which) { uint8_t *p; size_t n; tsn_tls_roots(tsn2_node_int(which), &p, &n); return tsn2_tls_text(p, n); }
// replace the default store (concatenated PEMs). 0, or -1 when a certificate does not parse
TSN2_FN TsnV __tsn2_tls_set_default(TsnV pems) { size_t n; char *s = tsn2_tls_bytes_of(pems, &n); int32_t r = tsn_tls_set_default((const uint8_t *)s, n); free(s); return tsn2_num(r); }
// a DER certificate's fields, "key\tvalue" lines (net/src/x509.rs); empty when it does not parse
TSN2_FN TsnV __tsn2_tls_x509(TsnV der) {
  uint8_t *p; size_t n; if (!tsn2_tls_view(der, &p, &n)) return tsn2_unsup("tls x509 of a non-view");
  uint8_t *o; size_t on; tsn_tls_x509(p, n, &o, &on); return tsn2_tls_text(o, on);
}
// PEM → DER of its first certificate: its length (0 if none); the bytes come with __tsn2_tls_fetch
TSN2_FN TsnV __tsn2_tls_pem_der(TsnV pem) { size_t n; char *s = tsn2_tls_bytes_of(pem, &n); uint8_t *p; size_t pn; tsn_tls_pem_der((const uint8_t *)s, n, &p, &pn); free(s); return tsn2_tls_keep(p, pn); }
#endif
