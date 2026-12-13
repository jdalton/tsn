// tsn2_http.h — node:http's parser binding for v2 (lib/node/internal/http.ts HTTPParser): llhttp (rt/third_party/llhttp,
// the copy Node v24.21.0 vendors, llhttp 9.4.3, MIT) plus a thin equivalent of Node's src/node_http_parser.cc, ported from
// v1's rt/tsn_http_parser.h. Compiled only into programs that call a __tsn2_hp_ native (the link set "http", src/lir_opt.rs, defines
// TSN2_HTTP then); included by tsn2_node.h after tsn2_bytes.h.
//
// As in node_http_parser.cc: header fields / values accumulate across execute() calls (32 pairs at most before they are
// flushed to kOnHeaders), the URL and status message likewise; callbacks kOnMessageBegin, kOnHeaders, kOnHeadersComplete
// (whose result makes llhttp skip the body or treat the message as an upgrade), kOnBody, kOnMessageComplete; a header
// section over max_http_header_size (16 KiB default) is HPE_HEADER_OVERFLOW. Each parser holds one JS listener called with
// the callback kind; it reads what it needs with the natives below. An exception thrown by the listener stops the parse and
// stays pending, so execute() throws it, as Node's parser.execute does.
//
// Fields, values, URL and status are kept as Latin-1 byte buffers (Node's OneByteString) and become strings when handed
// over; the parsers live in a malloc'd table whose listeners / flushed header arrays a GC tracer visits.
#ifndef TSN2_HTTP_H
#define TSN2_HTTP_H
#include "third_party/llhttp/llhttp.h"
// (llhttp's sources and the wrappers are compiled once, in the runtime's unit of a multi-unit program: tsn2_linkage.h)
#if TSN2_RT_UNIT
// llhttp.c (llparse output) declares the callbacks api.c / http.c define with `const unsigned char *` parameters where
// those define them with `const char *`; compiled as one translation unit the two disagree, so llhttp.c's references are
// renamed to forwarding wrappers (llhttp's sources are unchanged).
#define llhttp__after_headers_complete tsn2_llu_after_headers_complete
#define llhttp__after_message_complete tsn2_llu_after_message_complete
#define llhttp__before_headers_complete tsn2_llu_before_headers_complete
#define llhttp__on_body tsn2_llu_on_body
#define llhttp__on_chunk_complete tsn2_llu_on_chunk_complete
#define llhttp__on_chunk_extension_name tsn2_llu_on_chunk_extension_name
#define llhttp__on_chunk_extension_name_complete tsn2_llu_on_chunk_extension_name_complete
#define llhttp__on_chunk_extension_value tsn2_llu_on_chunk_extension_value
#define llhttp__on_chunk_extension_value_complete tsn2_llu_on_chunk_extension_value_complete
#define llhttp__on_chunk_header tsn2_llu_on_chunk_header
#define llhttp__on_header_field tsn2_llu_on_header_field
#define llhttp__on_header_field_complete tsn2_llu_on_header_field_complete
#define llhttp__on_header_value tsn2_llu_on_header_value
#define llhttp__on_header_value_complete tsn2_llu_on_header_value_complete
#define llhttp__on_headers_complete tsn2_llu_on_headers_complete
#define llhttp__on_message_begin tsn2_llu_on_message_begin
#define llhttp__on_message_complete tsn2_llu_on_message_complete
#define llhttp__on_method tsn2_llu_on_method
#define llhttp__on_method_complete tsn2_llu_on_method_complete
#define llhttp__on_protocol tsn2_llu_on_protocol
#define llhttp__on_protocol_complete tsn2_llu_on_protocol_complete
#define llhttp__on_reset tsn2_llu_on_reset
#define llhttp__on_status tsn2_llu_on_status
#define llhttp__on_status_complete tsn2_llu_on_status_complete
#define llhttp__on_url tsn2_llu_on_url
#define llhttp__on_url_complete tsn2_llu_on_url_complete
#define llhttp__on_version tsn2_llu_on_version
#define llhttp__on_version_complete tsn2_llu_on_version_complete
#include "third_party/llhttp/llhttp.c"
#undef llhttp__after_headers_complete
#undef llhttp__after_message_complete
#undef llhttp__before_headers_complete
#undef llhttp__on_body
#undef llhttp__on_chunk_complete
#undef llhttp__on_chunk_extension_name
#undef llhttp__on_chunk_extension_name_complete
#undef llhttp__on_chunk_extension_value
#undef llhttp__on_chunk_extension_value_complete
#undef llhttp__on_chunk_header
#undef llhttp__on_header_field
#undef llhttp__on_header_field_complete
#undef llhttp__on_header_value
#undef llhttp__on_header_value_complete
#undef llhttp__on_headers_complete
#undef llhttp__on_message_begin
#undef llhttp__on_message_complete
#undef llhttp__on_method
#undef llhttp__on_method_complete
#undef llhttp__on_protocol
#undef llhttp__on_protocol_complete
#undef llhttp__on_reset
#undef llhttp__on_status
#undef llhttp__on_status_complete
#undef llhttp__on_url
#undef llhttp__on_url_complete
#undef llhttp__on_version
#undef llhttp__on_version_complete
#include "third_party/llhttp/api.c"
#include "third_party/llhttp/http.c"
int tsn2_llu_after_headers_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__after_headers_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_after_message_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__after_message_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_before_headers_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__before_headers_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_body(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_body((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_chunk_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_chunk_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_chunk_extension_name(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_chunk_extension_name((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_chunk_extension_name_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_chunk_extension_name_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_chunk_extension_value(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_chunk_extension_value((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_chunk_extension_value_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_chunk_extension_value_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_chunk_header(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_chunk_header((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_header_field(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_header_field((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_header_field_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_header_field_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_header_value(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_header_value((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_header_value_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_header_value_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_headers_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_headers_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_message_begin(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_message_begin((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_message_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_message_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_method(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_method((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_method_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_method_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_protocol(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_protocol((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_protocol_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_protocol_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_reset(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_reset((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_status(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_status((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_status_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_status_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_url(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_url((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_url_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_url_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_version(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_version((llhttp_t *)s, (const char *)p, (const char *)e); }
int tsn2_llu_on_version_complete(llhttp__internal_t *s, const unsigned char *p, const unsigned char *e) { return llhttp__on_version_complete((llhttp_t *)s, (const char *)p, (const char *)e); }
#endif
#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC push_options
#pragma GCC optimize("O2")
#endif

enum { TSN2_HP_ON_MESSAGE_BEGIN = 0, TSN2_HP_ON_HEADERS = 1, TSN2_HP_ON_HEADERS_COMPLETE = 2, TSN2_HP_ON_BODY = 3, TSN2_HP_ON_MESSAGE_COMPLETE = 4 };
#define TSN2_HP_MAX_FIELDS 32

typedef struct { char *p; size_t n, cap; } TsnHpBuf2;
TSN2_FN void tsn2_hp_bclear(TsnHpBuf2 *b) { b->n = 0; }
TSN2_FN void tsn2_hp_bput(TsnHpBuf2 *b, const char *at, size_t n) {
  if (b->n + n > b->cap) { size_t c = b->cap ? b->cap * 2 : 64; while (c < b->n + n) c *= 2; b->p = (char *)realloc(b->p, c); if (!b->p) tsn2_oom(); b->cap = c; }
  memcpy(b->p + b->n, at, n); b->n += n;
}
TSN2_FN TsnV tsn2_hp_str(const char *p, size_t n) { return tsn2_sv(tsn2_str1(p, n)); }   // Latin-1 bytes → string
// Interned permanent strings for common standard HTTP header names: avoids allocating 4-8 TsnStr2 blocks per request
TSN2_FN TsnV tsn2_hp_field_str(const char *p, size_t n) {
  switch (n) {
    case 4:
      if (!memcmp(p, "Host", 4)) return tsn2_cs("Host");
      if (!memcmp(p, "host", 4)) return tsn2_cs("host");
      if (!memcmp(p, "Date", 4)) return tsn2_cs("Date");
      if (!memcmp(p, "date", 4)) return tsn2_cs("date");
      if (!memcmp(p, "ETag", 4)) return tsn2_cs("ETag");
      if (!memcmp(p, "Vary", 4)) return tsn2_cs("Vary");
      break;
    case 6:
      if (!memcmp(p, "Accept", 6)) return tsn2_cs("Accept");
      if (!memcmp(p, "accept", 6)) return tsn2_cs("accept");
      if (!memcmp(p, "Cookie", 6)) return tsn2_cs("Cookie");
      if (!memcmp(p, "cookie", 6)) return tsn2_cs("cookie");
      if (!memcmp(p, "Origin", 6)) return tsn2_cs("Origin");
      if (!memcmp(p, "origin", 6)) return tsn2_cs("origin");
      if (!memcmp(p, "Server", 6)) return tsn2_cs("Server");
      if (!memcmp(p, "Expect", 6)) return tsn2_cs("Expect");
      break;
    case 7:
      if (!memcmp(p, "Referer", 7)) return tsn2_cs("Referer");
      if (!memcmp(p, "Upgrade", 7)) return tsn2_cs("Upgrade");
      if (!memcmp(p, "Expires", 7)) return tsn2_cs("Expires");
      break;
    case 8:
      if (!memcmp(p, "Location", 8)) return tsn2_cs("Location");
      break;
    case 10:
      if (!memcmp(p, "Connection", 10)) return tsn2_cs("Connection");
      if (!memcmp(p, "connection", 10)) return tsn2_cs("connection");
      if (!memcmp(p, "User-Agent", 10)) return tsn2_cs("User-Agent");
      if (!memcmp(p, "user-agent", 10)) return tsn2_cs("user-agent");
      if (!memcmp(p, "Keep-Alive", 10)) return tsn2_cs("Keep-Alive");
      if (!memcmp(p, "Set-Cookie", 10)) return tsn2_cs("Set-Cookie");
      break;
    case 12:
      if (!memcmp(p, "Content-Type", 12)) return tsn2_cs("Content-Type");
      if (!memcmp(p, "content-type", 12)) return tsn2_cs("content-type");
      break;
    case 13:
      if (!memcmp(p, "Authorization", 13)) return tsn2_cs("Authorization");
      if (!memcmp(p, "authorization", 13)) return tsn2_cs("authorization");
      if (!memcmp(p, "Cache-Control", 13)) return tsn2_cs("Cache-Control");
      if (!memcmp(p, "cache-control", 13)) return tsn2_cs("cache-control");
      if (!memcmp(p, "Last-Modified", 13)) return tsn2_cs("Last-Modified");
      if (!memcmp(p, "If-None-Match", 13)) return tsn2_cs("If-None-Match");
      break;
    case 14:
      if (!memcmp(p, "Content-Length", 14)) return tsn2_cs("Content-Length");
      if (!memcmp(p, "content-length", 14)) return tsn2_cs("content-length");
      break;
    case 15:
      if (!memcmp(p, "Accept-Encoding", 15)) return tsn2_cs("Accept-Encoding");
      if (!memcmp(p, "accept-encoding", 15)) return tsn2_cs("accept-encoding");
      if (!memcmp(p, "Accept-Language", 15)) return tsn2_cs("Accept-Language");
      if (!memcmp(p, "X-Forwarded-For", 15)) return tsn2_cs("X-Forwarded-For");
      break;
    case 16:
      if (!memcmp(p, "Content-Encoding", 16)) return tsn2_cs("Content-Encoding");
      break;
    case 17:
      if (!memcmp(p, "Transfer-Encoding", 17)) return tsn2_cs("Transfer-Encoding");
      if (!memcmp(p, "transfer-encoding", 17)) return tsn2_cs("transfer-encoding");
      if (!memcmp(p, "If-Modified-Since", 17)) return tsn2_cs("If-Modified-Since");
      break;
  }
  return tsn2_hp_str(p, n);
}

typedef struct {
  llhttp_t parser;
  llhttp_settings_t settings;
  TsnV cb;                         // the JS listener
  TsnHpBuf2 fields[TSN2_HP_MAX_FIELDS], values[TSN2_HP_MAX_FIELDS];
  int num_fields, num_values;
  TsnHpBuf2 url, status_message;
  TsnV flushed;                    // headers handed to the current kOnHeaders callback (undefined otherwise)
  bool have_flushed, headers_completed, has_host, has_expect;
  double msg_start;
  uint64_t header_nread, max_http_header_size;
  int header_pairs;
  const char *body_at; size_t body_len;   // the body chunk of the current kOnBody callback
  int result;                      // kOnHeadersComplete's result
  const char *cur_data; size_t cur_len;   // the buffer being executed (getCurrentBuffer)
  llhttp_errno_t last_err;
} TsnHttpParser2;

TSN2_VAR TsnHttpParser2 **tsn2_hp_table; TSN2_VAR size_t tsn2_hp_len; TSN2_VAR size_t tsn2_hp_cap; TSN2_VAR bool tsn2_hp_traced;
TSN2_FN void tsn2_hp_trace(void *data) {
  (void)data;
  for (size_t i = 0; i < tsn2_hp_len; i++) if (tsn2_hp_table[i]) { tsn2_visit_v(&tsn2_hp_table[i]->cb); tsn2_visit_v(&tsn2_hp_table[i]->flushed); }
}

// the listener; an exception it throws stays pending and stops the parse (HPE_USER)
TSN2_FN int tsn2_hp_call(TsnHttpParser2 *p, int kind) {
  TsnV a = tsn2_num((double)kind);
  tsn2_call(p->cb, TSN2_UNDEF, 1, &a);
  if (tsn2_pend) { llhttp_set_error_reason(&p->parser, "HPE_JS_EXCEPTION:JS Exception"); return HPE_USER; }
  return 0;
}
// TrackHeader: the header section (request / status line, fields, values) may not exceed max_http_header_size
TSN2_FN int tsn2_hp_track(TsnHttpParser2 *p, size_t len) {
  p->header_nread += len;
  if (p->header_nread >= p->max_http_header_size) { llhttp_set_error_reason(&p->parser, "HPE_HEADER_OVERFLOW:Header overflow"); return HPE_USER; }
  return 0;
}
TSN2_FN TsnHttpParser2 *tsn2_hp_of(llhttp_t *l) { return (TsnHttpParser2 *)l->data; }

TSN2_FN void tsn2_hp_scan_flags(TsnHttpParser2 *p) {
  for (int i = 0; i < p->num_values; i++) {
    size_t fl = p->fields[i].n;
    const char *fp = p->fields[i].p;
    if (fl == 4 && !p->has_host && ((fp[0] | 32) == 'h') && ((fp[1] | 32) == 'o') && ((fp[2] | 32) == 's') && ((fp[3] | 32) == 't')) p->has_host = true;
    else if (fl == 6 && !p->has_expect && ((fp[0] | 32) == 'e') && ((fp[1] | 32) == 'x') && ((fp[2] | 32) == 'p') && ((fp[3] | 32) == 'e') && ((fp[4] | 32) == 'c') && ((fp[5] | 32) == 't')) p->has_expect = true;
  }
}
// [field, value, ...]; ToTrimmedString drops trailing spaces / tabs of a value
TSN2_FN TsnV tsn2_hp_create_headers(TsnHttpParser2 *p) {
  int n = p->num_values * 2;
  TsnV a[TSN2_HP_MAX_FIELDS * 2];
  for (int i = 0; i < p->num_values; i++) {
    a[2 * i] = tsn2_hp_field_str(p->fields[i].p, p->fields[i].n);
    size_t k = p->values[i].n; while (k > 0 && (p->values[i].p[k - 1] == ' ' || p->values[i].p[k - 1] == '\t')) k--;
    a[2 * i + 1] = tsn2_hp_str(p->values[i].p, k);
  }
  return tsn2_new_arr((uint32_t)n, a);
}
TSN2_FN int tsn2_hp_flush(TsnHttpParser2 *p) {
  if (!p->headers_completed) tsn2_hp_scan_flags(p);
  p->flushed = tsn2_hp_create_headers(p);
  int rv = tsn2_hp_call(p, TSN2_HP_ON_HEADERS);
  p->flushed = TSN2_UNDEF;
  tsn2_hp_bclear(&p->url);
  p->have_flushed = true;
  return rv;
}
TSN2_FN int tsn2_hp_on_message_begin(llhttp_t *l) {
  TsnHttpParser2 *p = tsn2_hp_of(l);
  p->num_fields = p->num_values = 0;
  p->headers_completed = false; p->have_flushed = false;
  p->has_host = false; p->has_expect = false;
  p->msg_start = tsn2_wall_now_ms();
  tsn2_hp_bclear(&p->url); tsn2_hp_bclear(&p->status_message);
  return 0;
}
TSN2_FN int tsn2_hp_on_url(llhttp_t *l, const char *at, size_t n) {
  TsnHttpParser2 *p = tsn2_hp_of(l); int rv = tsn2_hp_track(p, n); if (rv) return rv;
  tsn2_hp_bput(&p->url, at, n); return 0;
}
TSN2_FN int tsn2_hp_on_status(llhttp_t *l, const char *at, size_t n) {
  TsnHttpParser2 *p = tsn2_hp_of(l); int rv = tsn2_hp_track(p, n); if (rv) return rv;
  tsn2_hp_bput(&p->status_message, at, n); return 0;
}
TSN2_FN int tsn2_hp_on_header_field(llhttp_t *l, const char *at, size_t n) {
  TsnHttpParser2 *p = tsn2_hp_of(l); int rv = tsn2_hp_track(p, n); if (rv) return rv;
  if (p->num_fields == p->num_values) {
    // start of new field name
    p->header_pairs++;
    p->num_fields++;
    if (p->num_fields == TSN2_HP_MAX_FIELDS) {
      // ran out of space - flush to javascript land
      rv = tsn2_hp_flush(p); if (rv) return rv;
      p->num_fields = 1;
      p->num_values = 0;
    }
    tsn2_hp_bclear(&p->fields[p->num_fields - 1]);
  }
  tsn2_hp_bput(&p->fields[p->num_fields - 1], at, n);
  return 0;
}
TSN2_FN int tsn2_hp_on_header_value(llhttp_t *l, const char *at, size_t n) {
  TsnHttpParser2 *p = tsn2_hp_of(l); int rv = tsn2_hp_track(p, n); if (rv) return rv;
  if (p->num_values != p->num_fields) {
    // start of new header value
    p->num_values++;
    tsn2_hp_bclear(&p->values[p->num_values - 1]);
  }
  tsn2_hp_bput(&p->values[p->num_values - 1], at, n);
  return 0;
}
TSN2_FN int tsn2_hp_on_headers_complete(llhttp_t *l) {
  TsnHttpParser2 *p = tsn2_hp_of(l);
  tsn2_hp_scan_flags(p);
  p->headers_completed = true;
  p->header_nread = 0;
  if (p->have_flushed) {
    // Slow case, flush remaining headers.
    int rv = tsn2_hp_flush(p); if (rv) return -1;
  }
  p->result = 0;
  uint32_t packed = ((uint32_t)p->parser.http_major & 15u)
                  | (((uint32_t)p->parser.http_minor & 15u) << 4)
                  | (((uint32_t)p->parser.method & 255u) << 8)
                  | ((p->parser.upgrade ? 1u : 0u) << 16)
                  | ((llhttp_should_keep_alive(&p->parser) ? 1u : 0u) << 17)
                  | ((p->has_host ? 1u : 0u) << 18)
                  | ((p->has_expect ? 1u : 0u) << 19);
  bool is_req = p->parser.type == HTTP_REQUEST;
  TsnV args[5];
  args[0] = tsn2_num((double)TSN2_HP_ON_HEADERS_COMPLETE);
  args[1] = tsn2_num((double)packed);
  args[2] = p->have_flushed ? TSN2_UNDEF : tsn2_hp_create_headers(p);
  args[3] = is_req ? (p->have_flushed ? TSN2_UNDEF : tsn2_hp_str(p->url.p, p->url.n)) : tsn2_hp_str(p->status_message.p, p->status_message.n);
  args[4] = tsn2_num((double)p->parser.status_code);
  TsnV rv = tsn2_call(p->cb, TSN2_UNDEF, 5, args);
  if (tsn2_pend) { llhttp_set_error_reason(&p->parser, "HPE_JS_EXCEPTION:JS Exception"); return -1; }
  int res = tsn2_isnum(rv) ? (int)tsn2_d(rv) : p->result;
  p->num_fields = p->num_values = 0;
  p->header_pairs = 0;
  return res;
}
TSN2_FN int tsn2_hp_on_body(llhttp_t *l, const char *at, size_t n) {
  if (n == 0) return 0;
  TsnHttpParser2 *p = tsn2_hp_of(l);
  p->body_at = at; p->body_len = n;
  int rv = tsn2_hp_call(p, TSN2_HP_ON_BODY);
  p->body_at = NULL; p->body_len = 0;
  return rv;
}
TSN2_FN int tsn2_hp_on_message_complete(llhttp_t *l) {
  TsnHttpParser2 *p = tsn2_hp_of(l);
  if (p->num_fields) { int rv = tsn2_hp_flush(p); if (rv) return rv; }  // Flush trailing HTTP headers.
  p->header_pairs = 0;
  p->msg_start = 0;
  return tsn2_hp_call(p, TSN2_HP_ON_MESSAGE_COMPLETE);
}
// Reset nread for the next chunk
TSN2_FN int tsn2_hp_on_chunk_header(llhttp_t *l) { tsn2_hp_of(l)->header_nread = 0; return 0; }
TSN2_FN int tsn2_hp_on_chunk_complete(llhttp_t *l) { tsn2_hp_of(l)->header_nread = 0; return 0; }

// new HTTPParser() + initialize(type, ...): type 1 request, 2 response; lenient: Node's kLenient* flags. The handle.
TSN2_FN TsnV __tsn2_hp_new(TsnV typev, TsnV cb, TsnV maxv, TsnV lenientv) {
  if (!tsn2_hp_traced) { tsn2_hp_traced = true; tsn2_gc_tracer(tsn2_hp_trace, NULL); }
  TsnHttpParser2 *p = (TsnHttpParser2 *)calloc(1, sizeof *p);
  if (!p) tsn2_oom();
  p->cb = cb; p->flushed = TSN2_UNDEF;
  double mx = tsn2_tonum(maxv);
  p->max_http_header_size = mx > 0 ? (uint64_t)mx : 16384;
  llhttp_settings_init(&p->settings);
  p->settings.on_message_begin = tsn2_hp_on_message_begin;
  p->settings.on_url = tsn2_hp_on_url;
  p->settings.on_status = tsn2_hp_on_status;
  p->settings.on_header_field = tsn2_hp_on_header_field;
  p->settings.on_header_value = tsn2_hp_on_header_value;
  p->settings.on_headers_complete = tsn2_hp_on_headers_complete;
  p->settings.on_body = tsn2_hp_on_body;
  p->settings.on_message_complete = tsn2_hp_on_message_complete;
  p->settings.on_chunk_header = tsn2_hp_on_chunk_header;
  p->settings.on_chunk_complete = tsn2_hp_on_chunk_complete;
  llhttp_init(&p->parser, tsn2_node_int(typev) == 1 ? HTTP_REQUEST : HTTP_RESPONSE, &p->settings);
  int lf = tsn2_node_int(lenientv);
  if (lf & 1) llhttp_set_lenient_headers(&p->parser, 1);
  if (lf & 2) llhttp_set_lenient_chunked_length(&p->parser, 1);
  if (lf & 4) llhttp_set_lenient_keep_alive(&p->parser, 1);
  if (lf & 8) llhttp_set_lenient_transfer_encoding(&p->parser, 1);
  if (lf & 16) llhttp_set_lenient_version(&p->parser, 1);
  if (lf & 32) llhttp_set_lenient_data_after_close(&p->parser, 1);
  if (lf & 64) llhttp_set_lenient_optional_lf_after_cr(&p->parser, 1);
  if (lf & 128) llhttp_set_lenient_optional_cr_before_lf(&p->parser, 1);
  if (lf & 256) llhttp_set_lenient_optional_crlf_after_chunk(&p->parser, 1);
  if (lf & 512) llhttp_set_lenient_spaces_after_chunk_size(&p->parser, 1);
  p->parser.data = p;
  p->msg_start = tsn2_wall_now_ms();
  for (size_t i = 0; i < tsn2_hp_len; i++) if (!tsn2_hp_table[i]) { tsn2_hp_table[i] = p; return tsn2_num((double)i); }
  if (tsn2_hp_len == tsn2_hp_cap) {
    tsn2_hp_cap = tsn2_hp_cap ? tsn2_hp_cap * 2 : 16;
    tsn2_hp_table = (TsnHttpParser2 **)realloc(tsn2_hp_table, tsn2_hp_cap * sizeof *tsn2_hp_table);
    if (!tsn2_hp_table) tsn2_oom();
  }
  tsn2_hp_table[tsn2_hp_len] = p;
  return tsn2_num((double)tsn2_hp_len++);
}
TSN2_FN TsnHttpParser2 *tsn2_hp_get(TsnV h) { double d = tsn2_tonum(h); size_t i = d >= 0 ? (size_t)d : (size_t)-1; return i < tsn2_hp_len ? tsn2_hp_table[i] : NULL; }

// close(): free the parser
TSN2_FN TsnV __tsn2_hp_close(TsnV h) {
  TsnHttpParser2 *p = tsn2_hp_get(h); if (!p) return TSN2_UNDEF;
  tsn2_hp_table[(size_t)tsn2_tonum(h)] = NULL;
  for (int i = 0; i < TSN2_HP_MAX_FIELDS; i++) { free(p->fields[i].p); free(p->values[i].p); }
  free(p->url.p); free(p->status_message.p); free(p);
  return TSN2_UNDEF;
}

// execute(buffer) / finish(): [nread] on success ([] from finish), [-1, bytesParsed] on a parse error (__tsn2_hp_error);
// a JS exception from a callback is left pending (the result is then undefined)
TSN2_FN TsnV tsn2_hp_run(TsnHttpParser2 *p, const char *data, size_t len) {
  p->cur_data = data; p->cur_len = len;
  llhttp_errno_t err = data == NULL ? llhttp_finish(&p->parser) : llhttp_execute(&p->parser, data, len);
  p->last_err = err;
  size_t nread = len;
  if (err != HPE_OK) {
    nread = data ? (size_t)(llhttp_get_error_pos(&p->parser) - data) : 0;
    if (err == HPE_PAUSED_UPGRADE) { err = HPE_OK; llhttp_resume_after_upgrade(&p->parser); }
  }
  p->cur_data = NULL; p->cur_len = 0;
  if (tsn2_pend) return TSN2_UNDEF;
  if (!p->parser.upgrade && err != HPE_OK) { TsnV a[2] = { tsn2_num(-1), tsn2_num((double)nread) }; return tsn2_new_arr(2, a); }
  if (data != NULL) { TsnV a = tsn2_num((double)nread); return tsn2_new_arr(1, &a); }
  return tsn2_new_arr(0, NULL);
}
TSN2_FN TsnV __tsn2_hp_execute(TsnV h, TsnV v) {
  TsnHttpParser2 *p = tsn2_hp_get(h); if (!p) return tsn2_new_arr(0, NULL);
  if (!tsn2_is_bytes(v)) return tsn2_ta_need(v);
  TsnTA2 *t = tsn2_ta(v);
  return tsn2_hp_run(p, (const char *)tsn2_ta_ptr(t), tsn2_ta_bytes(t));
}
// execute first len bytes of v without allocating a return array: >= 0 bytes parsed on success, -1 - bytesParsed on parse error
TSN2_FN TsnV __tsn2_hp_execute_len(TsnV h, TsnV v, TsnV lenv) {
  TsnHttpParser2 *p = tsn2_hp_get(h); if (!p) return tsn2_num(0);
  if (!tsn2_is_bytes(v)) return tsn2_ta_need(v);
  TsnTA2 *t = tsn2_ta(v);
  size_t len = (size_t)tsn2_tonum(lenv);
  if (len > tsn2_ta_bytes(t)) len = tsn2_ta_bytes(t);
  const char *data = (const char *)tsn2_ta_ptr(t);
  p->cur_data = data; p->cur_len = len;
  llhttp_errno_t err = llhttp_execute(&p->parser, data, len);
  p->last_err = err;
  size_t nread = len;
  if (err != HPE_OK) {
    nread = (size_t)(llhttp_get_error_pos(&p->parser) - data);
    if (err == HPE_PAUSED_UPGRADE) { err = HPE_OK; llhttp_resume_after_upgrade(&p->parser); }
  }
  p->cur_data = NULL; p->cur_len = 0;
  if (tsn2_pend) return TSN2_UNDEF;
  if (!p->parser.upgrade && err != HPE_OK) return tsn2_num(-1.0 - (double)nread);
  return tsn2_num((double)nread);
}
TSN2_FN TsnV __tsn2_hp_finish_num(TsnV h) {
  TsnHttpParser2 *p = tsn2_hp_get(h); if (!p) return tsn2_num(0);
  p->cur_data = NULL; p->cur_len = 0;
  llhttp_errno_t err = llhttp_finish(&p->parser);
  p->last_err = err;
  if (err == HPE_PAUSED_UPGRADE) { err = HPE_OK; llhttp_resume_after_upgrade(&p->parser); }
  if (tsn2_pend) return TSN2_UNDEF;
  if (!p->parser.upgrade && err != HPE_OK) return tsn2_num(-1.0);
  return tsn2_num(0);
}
TSN2_FN TsnV __tsn2_hp_msg_start(TsnV h) { TsnHttpParser2 *p = tsn2_hp_get(h); return tsn2_num(p ? p->msg_start : 0); }
TSN2_FN TsnV __tsn2_hp_clear_msg_start(TsnV h) { TsnHttpParser2 *p = tsn2_hp_get(h); if (p) p->msg_start = 0; return TSN2_UNDEF; }
TSN2_FN TsnV __tsn2_hp_headers_done(TsnV h) { TsnHttpParser2 *p = tsn2_hp_get(h); return tsn2_bool(p && p->headers_completed); }
TSN2_FN TsnV __tsn2_hp_finish(TsnV h) { TsnHttpParser2 *p = tsn2_hp_get(h); return p ? tsn2_hp_run(p, NULL, 0) : tsn2_new_arr(0, NULL); }
// the body chunk of the current kOnBody callback / the buffer being executed: its length, and a copy into a Buffer
TSN2_FN TsnV __tsn2_hp_body_len(TsnV h) { TsnHttpParser2 *p = tsn2_hp_get(h); return tsn2_num(p ? (double)p->body_len : 0); }
TSN2_FN TsnV __tsn2_hp_current_len(TsnV h) { TsnHttpParser2 *p = tsn2_hp_get(h); return tsn2_num(p ? (double)p->cur_len : 0); }
TSN2_FN TsnV tsn2_hp_copy(TsnV v, const char *src, size_t n) {
  if (!tsn2_is_bytes(v)) return tsn2_ta_need(v);
  TsnTA2 *t = tsn2_ta(v); if (n > tsn2_ta_bytes(t)) n = tsn2_ta_bytes(t);
  if (n) memcpy(tsn2_ta_ptr(t), src, n);
  return tsn2_num((double)n);
}
TSN2_FN TsnV __tsn2_hp_body_into(TsnV h, TsnV v) { TsnHttpParser2 *p = tsn2_hp_get(h); return p ? tsn2_hp_copy(v, p->body_at, p->body_len) : tsn2_num(0); }
TSN2_FN TsnV __tsn2_hp_current_into(TsnV h, TsnV v) { TsnHttpParser2 *p = tsn2_hp_get(h); return p ? tsn2_hp_copy(v, p->cur_data, p->cur_len) : tsn2_num(0); }
// [code, reason] of the last parse error: HPE_USER carries "CODE:reason" in the reason (as node_http_parser.cc splits it)
TSN2_FN TsnV __tsn2_hp_error(TsnV h) {
  TsnHttpParser2 *p = tsn2_hp_get(h); if (!p) return tsn2_new_arr(0, NULL);
  llhttp_errno_t err = p->last_err;
  const char *reason = llhttp_get_error_reason(&p->parser); if (!reason) reason = "";
  TsnV a[2]; TSN2_NODE_ROOT_ARR(a, 2); a[0] = a[1] = TSN2_UNDEF;
  if (err == HPE_USER) {
    const char *colon = strchr(reason, ':');
    a[0] = tsn2_hp_str(reason, colon ? (size_t)(colon - reason) : strlen(reason));
    a[1] = colon ? tsn2_hp_str(colon + 1, strlen(colon + 1)) : tsn2_hp_str("", 0);
  } else {
    const char *name = llhttp_errno_name(err);
    a[0] = tsn2_hp_str(name, strlen(name));
    a[1] = tsn2_hp_str(reason, strlen(reason));
  }
  return tsn2_new_arr(2, a);
}
// the headers of the current kOnHeaders callback, or (kOnHeadersComplete, fast case) the accumulated ones
TSN2_FN TsnV __tsn2_hp_headers(TsnV h) {
  TsnHttpParser2 *p = tsn2_hp_get(h); if (!p) return tsn2_new_arr(0, NULL);
  if (p->flushed != TSN2_UNDEF) return p->flushed;
  return tsn2_hp_create_headers(p);
}
TSN2_FN TsnV __tsn2_hp_have_flushed(TsnV h) { TsnHttpParser2 *p = tsn2_hp_get(h); return tsn2_bool(p && p->have_flushed); }
TSN2_FN TsnV __tsn2_hp_url(TsnV h) { TsnHttpParser2 *p = tsn2_hp_get(h); return p ? tsn2_hp_str(p->url.p, p->url.n) : tsn2_hp_str("", 0); }
TSN2_FN TsnV __tsn2_hp_status_message(TsnV h) { TsnHttpParser2 *p = tsn2_hp_get(h); return p ? tsn2_hp_str(p->status_message.p, p->status_message.n) : tsn2_hp_str("", 0); }
// [versionMajor, versionMinor, method, statusCode, upgrade, shouldKeepAlive] for kOnHeadersComplete
TSN2_FN TsnV __tsn2_hp_info(TsnV h) {
  TsnHttpParser2 *p = tsn2_hp_get(h); if (!p) return tsn2_new_arr(0, NULL);
  TsnV a[6] = { tsn2_num(p->parser.http_major), tsn2_num(p->parser.http_minor), tsn2_num(p->parser.method), tsn2_num(p->parser.status_code),
                tsn2_num(p->parser.upgrade ? 1 : 0), tsn2_num(llhttp_should_keep_alive(&p->parser) ? 1 : 0) };
  return tsn2_new_arr(6, a);
}
TSN2_FN TsnV __tsn2_hp_set_result(TsnV h, TsnV r) { TsnHttpParser2 *p = tsn2_hp_get(h); if (p) p->result = tsn2_node_int(r); return TSN2_UNDEF; }
TSN2_FN TsnV __tsn2_hp_pause(TsnV h, TsnV on) {
  TsnHttpParser2 *p = tsn2_hp_get(h); if (!p) return TSN2_UNDEF;
  if (tsn2_truthy(on)) llhttp_pause(&p->parser); else llhttp_resume(&p->parser);
  return TSN2_UNDEF;
}
// the method names (index = llhttp's method number: http.METHODS / allMethods in node_http_parser.cc)
TSN2_FN TsnV __tsn2_hp_method_name(TsnV m) { const char *s = llhttp_method_name((llhttp_method_t)tsn2_node_int(m)); return tsn2_hp_str(s, strlen(s)); }

// ---- single-syscall HTTP response send (header + optional chunk framing + body + optional chunk trailer) ----
TSN2_VAR uint8_t *tsn2_hp_unsent;
TSN2_VAR size_t tsn2_hp_unsent_n;
TSN2_FN TsnV __tsn2_hp_unsent_len(void) { return tsn2_num((double)tsn2_hp_unsent_n); }
TSN2_FN TsnV __tsn2_hp_take_unsent(TsnV v) {
  if (!tsn2_is_bytes(v)) return tsn2_ta_need(v);
  TsnTA2 *t = tsn2_ta(v);
  size_t n = tsn2_hp_unsent_n;
  if (n > tsn2_ta_bytes(t)) n = tsn2_ta_bytes(t);
  if (n && tsn2_hp_unsent) memcpy(tsn2_ta_ptr(t), tsn2_hp_unsent, n);
  tsn2_hp_unsent_n = 0;
  return tsn2_num((double)n);
}
TSN2_FN void tsn2_hp_put_latin1(uint8_t *dst, TsnStr2 *s) {
  if (s->kind == TSN2_S1) memcpy(dst, tsn2_s1p(s), s->len);
  else { const uint16_t *u = tsn2_s2p(s); for (uint32_t i = 0; i < s->len; i++) dst[i] = (uint8_t)u[i]; }
}
// encv: 0 = utf8, 1 = latin1/ascii, 2 = base64, 3 = hex, 4 = utf16le, 5 = base64url; chunkedv: true when chunked framing
// hasBodyv: msg._hasBody; trailerv: msg._trailer string.
// Returns total bytes sent (>= 0) when synchronously sent in full, -1000000 - sent on EAGAIN (remainder stashed in
// tsn2_hp_unsent), or -errno on error.
TSN2_FN TsnV __tsn2_hp_send(TsnV fdv, TsnV headerv, TsnV bodyv, TsnV encv, TsnV chunkedv, TsnV hasbodyv, TsnV trailerv) {
  int fd = tsn2_node_int(fdv);
  bool chunked = chunkedv == TSN2_TRUE, has_body = hasbodyv == TSN2_TRUE;
  // Flatten strings up front before taking buffer pointers (flattening may allocate)
  TSN2_B_ROOTS(&headerv, &bodyv, &trailerv);
  TsnStr2 *hs = tsn2_flat(tsn2_s(headerv));
  TsnStr2 *ts = tsn2_isstr(trailerv) && tsn2_s(trailerv)->len ? tsn2_flat(tsn2_s(trailerv)) : NULL;
  bool body_str = tsn2_isstr(bodyv);
  bool body_bytes = !body_str && tsn2_is_bytes(bodyv);
  TsnStr2 *bs = body_str ? tsn2_flat(tsn2_s(bodyv)) : NULL;
  hs = tsn2_s(headerv); if (hs->kind == TSN2_SROPE) hs = tsn2_flat(hs);
  if (ts) { ts = tsn2_s(trailerv); if (ts->kind == TSN2_SROPE) ts = tsn2_flat(ts); }
  if (bs) { bs = tsn2_s(bodyv); if (bs->kind == TSN2_SROPE) bs = tsn2_flat(bs); }

  size_t hlen = hs->len, tlen = ts ? ts->len : 0;
  size_t max_body = 0;
  int enc_code = (int)tsn2_d(encv);
  int tsn_enc = enc_code == 1 ? TSN2_ENC_LATIN1 : enc_code == 0 ? TSN2_ENC_UTF8 :
                enc_code == 2 ? TSN2_ENC_BASE64 : enc_code == 3 ? TSN2_ENC_HEX :
                enc_code == 4 ? TSN2_ENC_UTF16LE : TSN2_ENC_BASE64URL;
  if (has_body) {
    if (bs) {
      if (tsn_enc == TSN2_ENC_LATIN1) max_body = bs->len;
      else if (tsn_enc == TSN2_ENC_UTF8) max_body = bs->kind == TSN2_S1 ? (size_t)bs->len * 2 : (size_t)bs->len * 3;
      else if (tsn_enc == TSN2_ENC_UTF16LE) max_body = (size_t)bs->len * 2;
      else max_body = bs->len;
    } else if (body_bytes) {
      max_body = tsn2_ta_bytes(tsn2_ta(bodyv));
    }
  }
  const size_t pad = 24;   // headroom for "<hex>\r\n" before body
  size_t need = pad + hlen + max_body + tlen + 16;
  uint8_t sbuf[8192];
  uint8_t *dyn = need > sizeof(sbuf) ? (uint8_t *)malloc(need) : NULL;
  if (need > sizeof(sbuf) && !dyn) tsn2_oom();
  uint8_t *buf = dyn ? dyn : sbuf;

  uint8_t *body_dst = buf + pad + hlen;
  size_t blen = 0;
  if (has_body) {
    if (bs && bs->len > 0) {
      if (tsn_enc == TSN2_ENC_LATIN1) {
        tsn2_hp_put_latin1(body_dst, bs);
        blen = bs->len;
      } else if (tsn_enc == TSN2_ENC_UTF8 && bs->kind == TSN2_S1 && tsn2_ascii_run(tsn2_s1p(bs), 0, bs->len) == bs->len) {
        memcpy(body_dst, tsn2_s1p(bs), bs->len);
        blen = bs->len;
      } else {
        blen = tsn2_encode(bs, tsn_enc, body_dst, max_body);
      }
    } else if (body_bytes) {
      TsnTA2 *ta = tsn2_ta(bodyv);
      blen = tsn2_ta_bytes(ta);
      if (blen) memcpy(body_dst, tsn2_ta_ptr(ta), blen);
    }
  }

  uint8_t *pkt;
  size_t total;
  if (chunked && has_body) {
    if (blen > 0) {
      char hex[24];
      static const char hd[] = "0123456789abcdef";
      int hi = 22;
      hex[23] = '\n'; hex[22] = '\r';
      size_t v = blen;
      do { hex[--hi] = hd[v & 15]; v >>= 4; } while (v);
      size_t plen = (size_t)(24 - hi);
      memcpy(body_dst - plen, hex + hi, plen);
      pkt = body_dst - plen - hlen;
      tsn2_hp_put_latin1(pkt, hs);
      uint8_t *endp = body_dst + blen;
      memcpy(endp, "\r\n0\r\n", 5); endp += 5;
      if (ts) { tsn2_hp_put_latin1(endp, ts); endp += tlen; }
      endp[0] = '\r'; endp[1] = '\n'; endp += 2;
      total = (size_t)(endp - pkt);
    } else {
      pkt = buf;
      tsn2_hp_put_latin1(pkt, hs);
      uint8_t *endp = pkt + hlen;
      memcpy(endp, "0\r\n", 3); endp += 3;
      if (ts) { tsn2_hp_put_latin1(endp, ts); endp += tlen; }
      endp[0] = '\r'; endp[1] = '\n'; endp += 2;
      total = (size_t)(endp - pkt);
    }
  } else {
    pkt = body_dst - hlen;
    tsn2_hp_put_latin1(pkt, hs);
    total = hlen + blen;
  }

  size_t off = 0;
#ifdef MSG_NOSIGNAL
  const int send_flags = MSG_NOSIGNAL;
#else
  const int send_flags = 0;
#endif
  while (off < total) {
    ssize_t r = send(fd, pkt + off, total - off, send_flags);
    if (r > 0) { off += (size_t)r; continue; }
    if (r == 0) { errno = EAGAIN; }
    else if (errno == EINTR) continue;
    else if (errno == ENOTSOCK) {
      struct sigaction ign = { 0 }, oldpipe; ign.sa_handler = SIG_IGN; sigaction(SIGPIPE, &ign, &oldpipe);
      do { r = write(fd, pkt + off, total - off); } while (r < 0 && errno == EINTR);
      int e = errno; sigaction(SIGPIPE, &oldpipe, NULL); errno = e;
      if (r > 0) { off += (size_t)r; continue; }
      if (r == 0) errno = EAGAIN;
    }
    if (errno == EAGAIN || errno == EWOULDBLOCK) {
      size_t rem = total - off;
      tsn2_hp_unsent = (uint8_t *)realloc(tsn2_hp_unsent, rem);
      if (!tsn2_hp_unsent) tsn2_oom();
      memcpy(tsn2_hp_unsent, pkt + off, rem);
      tsn2_hp_unsent_n = rem;
      if (dyn) free(dyn);
      return tsn2_num(-1000000.0 - (double)off);
    }
    int err = errno;
    if (dyn) free(dyn);
    return tsn2_num(-(double)err);
  }
  if (dyn) free(dyn);
  return tsn2_num((double)total);
}
#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC pop_options
#endif
#endif
