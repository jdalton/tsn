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

enum { TSN2_HP_ON_MESSAGE_BEGIN = 0, TSN2_HP_ON_HEADERS = 1, TSN2_HP_ON_HEADERS_COMPLETE = 2, TSN2_HP_ON_BODY = 3, TSN2_HP_ON_MESSAGE_COMPLETE = 4 };
#define TSN2_HP_MAX_FIELDS 32

typedef struct { char *p; size_t n, cap; } TsnHpBuf2;
TSN2_FN void tsn2_hp_bclear(TsnHpBuf2 *b) { b->n = 0; }
TSN2_FN void tsn2_hp_bput(TsnHpBuf2 *b, const char *at, size_t n) {
  if (b->n + n > b->cap) { size_t c = b->cap ? b->cap * 2 : 64; while (c < b->n + n) c *= 2; b->p = (char *)realloc(b->p, c); if (!b->p) tsn2_oom(); b->cap = c; }
  memcpy(b->p + b->n, at, n); b->n += n;
}
TSN2_FN TsnV tsn2_hp_str(const char *p, size_t n) { return tsn2_sv(tsn2_str1(p, n)); }   // Latin-1 bytes → string

typedef struct {
  llhttp_t parser;
  llhttp_settings_t settings;
  TsnV cb;                         // the JS listener
  TsnHpBuf2 fields[TSN2_HP_MAX_FIELDS], values[TSN2_HP_MAX_FIELDS];
  int num_fields, num_values;
  TsnHpBuf2 url, status_message;
  TsnV flushed;                    // headers handed to the current kOnHeaders callback (undefined otherwise)
  bool have_flushed, headers_completed;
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

// [field, value, ...]; ToTrimmedString drops trailing spaces / tabs of a value
TSN2_FN TsnV tsn2_hp_create_headers(TsnHttpParser2 *p) {
  int n = p->num_values * 2;
  TsnV *a = tsn2_node_vals((size_t)n); TSN2_NODE_ROOT_ARR(a, n);
  for (int i = 0; i < p->num_values; i++) {
    a[2 * i] = tsn2_hp_str(p->fields[i].p, p->fields[i].n);
    size_t k = p->values[i].n; while (k > 0 && (p->values[i].p[k - 1] == ' ' || p->values[i].p[k - 1] == '\t')) k--;
    a[2 * i + 1] = tsn2_hp_str(p->values[i].p, k);
  }
  TsnV r = tsn2_new_arr((uint32_t)n, a); free(a);
  return r;
}
TSN2_FN int tsn2_hp_flush(TsnHttpParser2 *p) {
  p->flushed = tsn2_hp_create_headers(p);
  int rv = tsn2_hp_call(p, TSN2_HP_ON_HEADERS);
  p->flushed = TSN2_UNDEF;
  tsn2_hp_bclear(&p->url);
  p->have_flushed = true;
  return rv;
}
TSN2_FN int tsn2_hp_on_message_begin(llhttp_t *l) {
  TsnHttpParser2 *p = tsn2_hp_of(l);
  p->num_fields = p->num_values = 0; p->headers_completed = false;
  tsn2_hp_bclear(&p->url); tsn2_hp_bclear(&p->status_message);
  return tsn2_hp_call(p, TSN2_HP_ON_MESSAGE_BEGIN);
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
  p->headers_completed = true;
  p->header_nread = 0;
  if (p->have_flushed) {
    // Slow case, flush remaining headers.
    int rv = tsn2_hp_flush(p); if (rv) return -1;
  }
  p->result = 0;
  if (tsn2_hp_call(p, TSN2_HP_ON_HEADERS_COMPLETE)) return -1;
  p->num_fields = p->num_values = 0;
  p->header_pairs = 0;
  return p->result;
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
#endif
