// tsn2_json.h — JSON.stringify / JSON.parse (ECMA-262 25.5). Included by tsn2_lib.h.
#ifndef TSN2_JSON_H
#define TSN2_JSON_H
#include <setjmp.h>

// From q, 16 bytes a step (one-byte text; two-byte text goes unit by unit: a two-byte scan was +170 B of pi .text, REPORT-v2str2
// §3c): the first control character, quote or backslash at or after q, or where fewer than 16 are left; the scalar loops after
// it go on from there.
TSN2_FN __attribute__((noinline)) uint32_t tsn2_json_skip1(const uint8_t *u, uint32_t q, uint32_t n) {
#ifdef TSN2_X86
  for (; q + 16 <= n; q += 16) {
    __m128i v = _mm_loadu_si128((const __m128i *)(const void *)(u + q));
    int m = _mm_movemask_epi8(_mm_or_si128(_mm_cmpeq_epi8(_mm_min_epu8(v, _mm_set1_epi8(0x1F)), v),
                                           _mm_or_si128(_mm_cmpeq_epi8(v, _mm_set1_epi8('"')), _mm_cmpeq_epi8(v, _mm_set1_epi8('\\')))));
    if (m) return q + (uint32_t)__builtin_ctz((unsigned)m);
  }
#else
  (void)u; (void)n;
#endif
  return q;
}
// QuoteJSONString (well-formed: lone surrogates become \udxxx)
TSN2_FN void tsn2_json_quote(TsnSB2 *b, TsnStr2 *s0) {
  uint32_t o, n = s0->len; TsnStr2 *f = tsn2_flat_at(s0, &o);   // (a substring node: read in place)
  bool one = f->kind == TSN2_S1; const uint8_t *u1 = tsn2_s1p(f) + o; const uint16_t *u2 = tsn2_s2p(f) + o;
  char e[8];
  tsn2_sb_grow(b, (size_t)n + 2);   // (room for the common case: nothing to escape)
  if (one && !b->wide) {   // the common case: one-byte text with nothing to escape, quotes and all at once
    uint32_t q = tsn2_json_skip1(u1, 0, n);
    while (q < n && u1[q] >= 0x20 && u1[q] != '"' && u1[q] != '\\') q++;
    if (q == n) { uint8_t *d = tsn2_sb_b(b) + b->n; d[0] = '"'; memcpy(d + 1, u1, n); d[n + 1] = '"'; b->n += (size_t)n + 2; return; }
  }
  tsn2_sb_unit(b, '"');
  for (uint32_t i = 0;;) {
    // the run of units that stand for themselves, at once
    uint32_t q = i;
    if (one) q = tsn2_json_skip1(u1, q, n);
    if (one) while (q < n && u1[q] >= 0x20 && u1[q] != '"' && u1[q] != '\\') q++;
    else while (q < n && u2[q] >= 0x20 && u2[q] != '"' && u2[q] != '\\' && (u2[q] < 0xD800 || u2[q] > 0xDFFF)) q++;
    if (q > i) {
      if (one && !b->wide) { tsn2_sb_grow(b, q - i + 1); memcpy(tsn2_sb_b(b) + b->n, u1 + i, q - i); b->n += q - i; }
      else if (one) tsn2_sb_ascii(b, (const char *)u1 + i, q - i); else tsn2_sb_u16(b, u2 + i, q - i);
    }
    if (q == n) break;
    // the run stops at a control character, a quote, a backslash or a surrogate (two-byte text)
    uint16_t c = one ? u1[q] : u2[q]; i = q + 1;
    if (c >= 0xD800 && c <= 0xDBFF && i < n && u2[i] >= 0xDC00 && u2[i] <= 0xDFFF) { tsn2_sb_units(b, u2 + q, 2); i++; continue; }   // a pair
    e[0] = '\\'; e[1] = c == '"' || c == '\\' ? (char)c : c >= 8 && c <= 13 ? "btn\0fr"[c - 8] : 0;   // \b \t \n \f \r are 8 9 10 12 13
    if (e[1]) tsn2_sb_ascii(b, e, 2);
    else { snprintf(e, sizeof e, "\\u%04x", c); tsn2_sb_ascii(b, e, 6); }   // another control character, a lone surrogate
  }
  tsn2_sb_unit(b, '"');
}

typedef struct {
  TsnV replacer;          // a function, or undefined
  TsnStr2 **plist; uint32_t nplist; bool has_plist;   // the property list of an array replacer
  TsnStr2 *gap, *indent;
  bool pretty;            // break lines (decided before V8's NUL cut of a string gap; 0 < n < 1 breaks lines with no indent)
  TsnObj2 **stack; uint32_t nstack, capstack;
  TsnStr2 **skeys;        // the key each stack entry was reached by (for the circular-structure message)
  TsnStr2 *curkey;        // the key of the value being serialized
  bool curidx;            // ... an array index: curi (curkey NULL; its string only when one is needed)
  uint32_t curi;
  bool *sidx;
  uint32_t *sidxv;        // (the index of a stack entry reached by one)
} TsnJson2;

TSN2_FN bool tsn2_json_prop(TsnJson2 *j, TsnSB2 *b, TsnStr2 *key, TsnV holder, TsnV value);
// V8's message (JsonStringifier::ConstructCircularStructureErrorMessage): the object the circle starts at, the first
// objects of the circle, `...` when it is long, the last one, then the key that closes it
TSN2_FN void tsn2_json_ckey(TsnBuf2 *m, TsnStr2 *k, bool idx, uint32_t i) {
  if (idx) { char t[16]; snprintf(t, sizeof t, "%u", i); tsn2_bputs(m, "index "); tsn2_bputs(m, t); return; }
  char *ks = tsn2_str_cstr(k);
  if (!*ks) tsn2_bputs(m, "<anonymous>");
  else { tsn2_bputs(m, "property '"); tsn2_bputs(m, ks); tsn2_bputs(m, "'"); }
  free(ks);
}
TSN2_FN void tsn2_json_cctor(TsnBuf2 *m, TsnObj2 *o) {
  const char *n = tsn2_ctor_name(o); tsn2_bputs(m, "'"); tsn2_bputs(m, n && *n ? n : "Object"); tsn2_bputs(m, "'");
}
TSN2_FN void tsn2_json_cline(TsnJson2 *j, TsnBuf2 *m, uint32_t i) {
  tsn2_bputs(m, "\n    |     "); tsn2_json_ckey(m, j->skeys[i], j->sidx[i], j->sidxv[i]); tsn2_bputs(m, " -> object with constructor "); tsn2_json_cctor(m, j->stack[i]);
}
TSN2_FN void tsn2_json_circular(TsnJson2 *j, uint32_t start) {
  TsnBuf2 m = {0};
  tsn2_bputs(&m, "Converting circular structure to JSON\n    --> starting at object with constructor "); tsn2_json_cctor(&m, j->stack[start]);
  uint32_t n = j->nstack, prefix_end = start + 3 < n ? start + 3 : n;
  for (uint32_t i = start + 1; i < prefix_end; i++) tsn2_json_cline(j, &m, i);
  if (n > prefix_end + 1) tsn2_bputs(&m, "\n    |     ...");
  for (uint32_t i = n - 1 > prefix_end ? n - 1 : prefix_end; i < n; i++) tsn2_json_cline(j, &m, i);
  tsn2_bputs(&m, "\n    --- "); tsn2_json_ckey(&m, j->curkey, j->curidx, j->curi); tsn2_bputs(&m, " closes the circle");
  tsn2_bput(&m, "", 1);
  tsn2_raise(1 /* TSN2_E_TYPE */, m.p); free(m.p);
}
TSN2_FN bool tsn2_json_push(TsnJson2 *j, TsnObj2 *o) {   // false: circular (TypeError raised)
  for (uint32_t i = 0; i < j->nstack; i++) if (j->stack[i] == o) { tsn2_json_circular(j, i); return false; }
  if (j->nstack == j->capstack) {
    j->capstack = j->capstack ? j->capstack * 2 : 8;
    j->stack = (TsnObj2 **)realloc(j->stack, sizeof(TsnObj2 *) * j->capstack);
    j->skeys = (TsnStr2 **)realloc(j->skeys, sizeof(TsnStr2 *) * j->capstack);
    j->sidx = (bool *)realloc(j->sidx, sizeof(bool) * j->capstack);
    j->sidxv = (uint32_t *)realloc(j->sidxv, sizeof(uint32_t) * j->capstack);
  }
  j->skeys[j->nstack] = j->curkey; j->sidx[j->nstack] = j->curidx; j->sidxv[j->nstack] = j->curi;
  j->stack[j->nstack++] = o;
  return true;
}
TSN2_FN void tsn2_json_nl(TsnJson2 *j, TsnSB2 *b) { tsn2_sb_unit(b, '\n'); tsn2_sb_str(b, j->indent); }
TSN2_FN void tsn2_json_ser_obj(TsnJson2 *j, TsnSB2 *b, TsnV v) {
  TsnObj2 *o = tsn2_o(v);
  if (!tsn2_json_push(j, o)) return;
  TsnStr2 *stepback = j->indent; if (j->pretty) j->indent = tsn2_str_cat(j->indent, j->gap);
  TsnStr2 **keys; uint32_t nk;
  // A plain object in its class's key order (tsn2_plain_order): the keys are its class's, the values its slots while it keeps
  // that class (a toJSON / replacer / getter run in between may change it: then [[Get]]). No key list, no lookups by name.
  // Only classes whose keys are all enumerable data properties (no attribute array): the key list is the class's string keys.
  const TsnHC2 *fh = !j->has_plist && tsn2_plain_order(o) && !o->hc->attr ? o->hc : NULL;
  if (j->has_plist) { keys = j->plist; nk = j->nplist; }
  else if (fh) { keys = fh->keys; nk = fh->nkeys; }   // (key arrays are never moved or rewritten: tsn2_hckeys.h)
  else {
    TsnV kv = tsn2_enum_own(v, 0);
    if (tsn2_pend) { j->indent = stepback; j->nstack--; return; }
    TsnArr2 *ka = tsn2_arr(kv); nk = ka->len;
    keys = (TsnStr2 **)malloc(sizeof(TsnStr2 *) * (nk + 1));
    for (uint32_t i = 0; i < nk; i++) keys[i] = tsn2_s(tsn2_arr_get(ka, i));
  }
  tsn2_sb_ch(b, '{');
  bool any = false;
  for (uint32_t i = 0; i < nk; i++) {
    if (fh && (tsn2_key_symbol(keys[i]) || tsn2_key_private(keys[i]))) continue;
    size_t mark = b->n;
    if (any) tsn2_sb_ch(b, ',');
    if (j->pretty) tsn2_json_nl(j, b);
    tsn2_json_quote(b, keys[i]);
    tsn2_sb_ch(b, ':');
    if (j->pretty) tsn2_sb_unit(b, ' ');
    TsnV pv = fh && o->hc == fh ? *tsn2_slot(o, i) : tsn2_getk(v, fh ? keys[i] : tsn2_intern_str(keys[i]));
    if (tsn2_pend) break;
    j->curkey = keys[i]; j->curidx = false;
    if (!tsn2_json_prop(j, b, keys[i], v, pv)) { b->n = mark; if (tsn2_pend) break; continue; }
    any = true;
  }
  if (any && j->pretty) { j->indent = stepback; tsn2_json_nl(j, b); }
  tsn2_sb_ch(b, '}');
  if (!j->has_plist && !fh) free(keys);
  j->indent = stepback; j->nstack--;
}
TSN2_FN bool tsn2_isarray_spec(TsnV v);   // tsn2_proxy.h
TSN2_FN void tsn2_json_ser_arr(TsnJson2 *j, TsnSB2 *b, TsnV v) {
  if (!tsn2_json_push(j, tsn2_o(v))) return;
  TsnStr2 *stepback = j->indent; if (j->pretty) j->indent = tsn2_str_cat(j->indent, j->gap);
  tsn2_sb_ch(b, '[');
  // (IsArray is true of a Proxy of an array too: its length and elements are read from it)
  bool isa = tsn2_isarr(v);
  double dl = isa ? tsn2_arr(v)->len : tsn2_toint_d(tsn2_tonum(tsn2_getk(v, tsn2_k_length)));
  uint32_t len = tsn2_pend || !(dl > 0) ? 0 : dl > 4294967295.0 ? 4294967295u : (uint32_t)dl;
  for (uint32_t i = 0; i < len; i++) {
    if (i) tsn2_sb_ch(b, ',');
    if (j->pretty) tsn2_json_nl(j, b);
    TsnArr2 *a = tsn2_arr(v);
    TsnV el = isa ? (i < a->len ? tsn2_el(a, i) : TSN2_UNDEF) : tsn2_get_elem(v, tsn2_num(i));
    if (tsn2_pend) break;
    j->curkey = NULL; j->curidx = true; j->curi = i;
    if (!tsn2_json_prop(j, b, NULL, v, el)) { if (tsn2_pend) break; tsn2_sb_cs(b, "null"); }
  }
  if (len && j->pretty) { j->indent = stepback; tsn2_json_nl(j, b); }
  tsn2_sb_ch(b, ']');
  j->indent = stepback; j->nstack--;
}
// SerializeJSONProperty with the value already read; false: undefined (nothing written)
TSN2_FNS bool tsn2_json_prop(TsnJson2 *j, TsnSB2 *b, TsnStr2 *key, TsnV holder, TsnV value) {
  static TsnStr2 *k_toJSON;
  if (!k_toJSON) k_toJSON = tsn2_iname("toJSON");
  if (tsn2_isobj(value) || tsn2_isbig(value)) {   // (BigInt.prototype.toJSON when there is one)
    TsnV tj = tsn2_getk(value, k_toJSON);
    if (tsn2_pend) return false;
    if (tsn2_iscallable(tj)) {
      if (!key) key = tsn2_tostr_s(tsn2_num(j->curi));   // (an array element: its index as the key)
      TsnV a = tsn2_sv(key); value = tsn2_call(tj, value, 1, &a); if (tsn2_pend) return false;
    }
  }
no_tj:
  if (j->replacer != TSN2_UNDEF) { if (!key) key = tsn2_tostr_s(tsn2_num(j->curi)); TsnV args[2] = { tsn2_sv(key), value }; value = tsn2_call(j->replacer, holder, 2, args); if (tsn2_pend) return false; }
  // Number / String / Boolean / BigInt wrapper objects serialize as their primitive (SerializeJSONProperty step 4)
  if (tsn2_is_primw(value) && !tsn2_issym(tsn2_primw_unwrap(value))) {
    TsnV p = tsn2_primw_unwrap(value);
    value = tsn2_isnum(p) ? tsn2_num(tsn2_tonum(value)) : tsn2_isstr(p) ? tsn2_tostr(value) : p;
    if (tsn2_pend) return false;
  }
  if (tsn2_isbig(value)) { tsn2_raise(1 /* TSN2_E_TYPE */, "Do not know how to serialize a BigInt"); return false; }
  if (value == TSN2_NULL) { tsn2_sb_cs(b, "null"); return true; }
  if (value == TSN2_TRUE) { tsn2_sb_cs(b, "true"); return true; }
  if (value == TSN2_FALSE) { tsn2_sb_cs(b, "false"); return true; }
  if (tsn2_isstr(value)) { tsn2_json_quote(b, tsn2_s(value)); return true; }
  if (tsn2_isnum(value)) {
    double d = tsn2_d(value);
    if (d > -1e15 && d < 1e15 && d == (double)(int64_t)d) {   // an integer (-0 too: "0"): its digits, no string in between
      char t[24], *e = t + sizeof t, *p = e; int64_t x = (int64_t)d; uint64_t u = x < 0 ? -(uint64_t)x : (uint64_t)x;
      do *--p = (char)('0' + u % 10); while (u /= 10);
      if (x < 0) *--p = '-';
      tsn2_sb_ascii(b, p, (size_t)(e - p)); return true;
    }
    if (isfinite(d)) { char t[40]; size_t n = tsn2_numfmt(d, t); tsn2_sb_ascii(b, t, n); } else tsn2_sb_cs(b, "null");
    return true;
  }
  if (tsn2_isobj(value) && !tsn2_isfn(value)) {
    if (tsn2_isarr(value) || tsn2_isarray_spec(value)) tsn2_json_ser_arr(j, b, value); else tsn2_json_ser_obj(j, b, value);
    return true;
  }
  return false;
}
TSN2_NATIVE(tsn2_json_stringify) {
  TSN2_UNUSED; TsnV v = TSN2_ARG(0), rep = TSN2_ARG(1), sp = TSN2_ARG(2);
  TsnJson2 j = {0}; j.replacer = TSN2_UNDEF;
  if (tsn2_isfn(rep)) j.replacer = rep;
  else if (tsn2_isarr(rep)) {
    TsnArr2 *a = tsn2_arr(rep); j.has_plist = true;
    j.plist = (TsnStr2 **)malloc(sizeof(TsnStr2 *) * (a->len + 1));
    for (uint32_t i = 0; i < a->len; i++) {
      TsnV x = tsn2_el(a, i); TsnStr2 *item;
      if (tsn2_isstr(x)) item = tsn2_s(x); else if (tsn2_isnum(x)) item = tsn2_tostr_s(x); else continue;
      item = tsn2_intern_str(item);
      bool dup = false; for (uint32_t q = 0; q < j.nplist; q++) if (j.plist[q] == item) dup = true;
      if (!dup) j.plist[j.nplist++] = item;
    }
  }
  if (tsn2_isnum(sp)) {
    double d = tsn2_toint_d(tsn2_d(sp)); int n = d > 10 ? 10 : d < 1 ? 0 : (int)d;
    j.gap = tsn2_str1("          ", (size_t)n); j.pretty = tsn2_d(sp) > 0;
  } else if (tsn2_isstr(sp)) {
    // at most 10 units; V8 reads the gap through String::Utf8Value, so it ends at the first NUL (lines still break)
    TsnStr2 *s = tsn2_flat(tsn2_s(sp)); uint32_t n = s->len > 10 ? 10 : s->len, z = 0;
    while (z < n && tsn2_cu(s, z)) z++;
    j.gap = tsn2_str_sub(s, 0, z); j.pretty = s->len > 0;
  }
  else { j.gap = tsn2_iname(""); j.pretty = false; }
  j.indent = tsn2_iname("");
  TsnObj2 *wrapper = tsn2_new_plain(1);
  TsnStr2 *empty = tsn2_iname("");
  tsn2_obj_addkey_p(wrapper, empty, v);
  TsnSB2 b = {0};
  j.curkey = empty; j.curidx = false;
  bool ok = tsn2_json_prop(&j, &b, empty, tsn2_ov(wrapper), v);
  free(j.stack); free(j.skeys); free(j.sidx); free(j.sidxv); free(j.plist);
  if (!ok || tsn2_pend) { free(b.u); return TSN2_UNDEF; }
  return tsn2_sv(tsn2_sb_done(&b));
}

// ---- JSON.parse ----
// The parser runs no JS code, so a syntax error leaves it with a longjmp back to JSON.parse (internal control flow
// only: JSON.parse then raises the SyntaxError through the pending-exception flag, tsn2_exc.h). The messages are V8's
// (ported from v1's rt/tsn_json.h): the error kind, then the position / line / column in UTF-16 units.
// s: the flat string that holds the source's units, read from p->i (its offset there: a substring node is parsed in place) to n
typedef struct { TsnStr2 *s; uint32_t i; jmp_buf *jb; uint32_t n, o; TsnStr2 *src; } TsnJP2;
TSN2_VAR char tsn2_jp_msg[400]; TSN2_VAR int tsn2_jp_kind;   // the error, set before the longjmp
enum { TSN2_JE_TOKEN = 1, TSN2_JE_AFTER, TSN2_JE_PROP_OR_RBRACE, TSN2_JE_COMMA_OR_RBRACK, TSN2_JE_COMMA_OR_RBRACE, TSN2_JE_COLON,
       TSN2_JE_DQ_PROP, TSN2_JE_CTRL, TSN2_JE_ESC, TSN2_JE_UNI, TSN2_JE_MINUS, TSN2_JE_UNTERM_STR, TSN2_JE_EXP, TSN2_JE_FRAC };
TSN2_FN void tsn2_jp_units(TsnSB2 *b, TsnStr2 *s, uint32_t lo, uint32_t hi) { for (uint32_t q = lo; q < hi && q < s->len; q++) tsn2_sb_unit(b, tsn2_cu(s, q)); }
TSN2_FN bool tsn2_jp_is(TsnStr2 *s, const char *w) {
  size_t n = strlen(w); if (s->len != n) return false;
  for (size_t k = 0; k < n; k++) if (tsn2_cu(s, (uint32_t)k) != (uint8_t)w[k]) return false;
  return true;
}
TSN2_FNS _Noreturn void tsn2_jp_fail(TsnJP2 *p, int kind) {
  static const char *const fixed[] = { "", "", "Unexpected non-whitespace character after JSON", "Expected property name or '}'",
    "Expected ',' or ']' after array element", "Expected ',' or '}' after property value", "Expected ':' after property name",
    "Expected double-quoted property name", "Bad control character in string literal", "Bad escaped character", "Bad Unicode escape",
    "No number after minus sign", "Unterminated string", "Exponent part is missing a number", "Unterminated fractional number" };
  TsnStr2 *s = p->s; uint32_t pos = p->i, total = s->len;
  if (p->o || p->n != s->len) { s = tsn2_flat(p->src); pos -= p->o; total = s->len; }   // (a substring node: positions in it)
  TsnSB2 b = {0};
  const char *what = fixed[kind];
  if (kind == TSN2_JE_TOKEN) {
    uint16_t c = pos < total ? tsn2_cu(s, pos) : 0;
    if (pos >= total) { what = NULL; tsn2_sb_cs(&b, "Unexpected end of JSON input"); }
    else if (c == '-' || (c >= '0' && c <= '9')) what = "Unexpected number";
    else if (c == '"') what = "Unexpected string";
    else {
      what = NULL;
      if (tsn2_jp_is(s, "NaN") || tsn2_jp_is(s, "Infinity") || tsn2_jp_is(s, "undefined") || tsn2_jp_is(s, "[object Object]")) {
        tsn2_sb_unit(&b, '"'); tsn2_jp_units(&b, s, 0, total); tsn2_sb_cs(&b, "\" is not valid JSON");
      } else {   // the token and up to 10 units of source on each side
        tsn2_sb_cs(&b, "Unexpected token '"); tsn2_jp_units(&b, s, pos, pos + 1); tsn2_sb_cs(&b, "', ");
        if (total < 21) { tsn2_sb_unit(&b, '"'); tsn2_jp_units(&b, s, 0, total); tsn2_sb_unit(&b, '"'); }
        else if (pos < 10) { tsn2_sb_unit(&b, '"'); tsn2_jp_units(&b, s, 0, pos + 10); tsn2_sb_cs(&b, "\"..."); }
        else if (pos < total - 10) { tsn2_sb_cs(&b, "...\""); tsn2_jp_units(&b, s, pos - 10, pos + 10); tsn2_sb_cs(&b, "\"..."); }
        else { tsn2_sb_cs(&b, "...\""); tsn2_jp_units(&b, s, pos - 10, total); tsn2_sb_unit(&b, '"'); }
        tsn2_sb_cs(&b, " is not valid JSON");
      }
    }
  }
  if (what) {   // \r\n counts as one line break
    uint32_t line = 1, last = 0;
    for (uint32_t q = 0; q < pos; q++) {
      uint16_t c = tsn2_cu(s, q);
      if (c == '\r' && q + 1 < pos && tsn2_cu(s, q + 1) == '\n') { q++; c = '\n'; }
      if (c == '\r' || c == '\n') { line++; last = q + 1; }
    }
    char num[120];
    snprintf(num, sizeof num, "%s at position %u (line %u column %u)", kind == TSN2_JE_AFTER ? "" : " in JSON", pos, line, pos - last + 1);
    tsn2_sb_cs(&b, what); tsn2_sb_cs(&b, num);
  }
  char *m = tsn2_str_cstr(tsn2_sb_done(&b));
  snprintf(tsn2_jp_msg, sizeof tsn2_jp_msg, "%s", m); free(m);
  tsn2_jp_kind = 3 /* TSN2_E_SYNTAX */;
  longjmp(*p->jb, 1);
}
TSN2_FN void tsn2_jp_ws_run(TsnJP2 *p) { while (p->i < p->n) { uint16_t c = tsn2_cu(p->s, p->i); if (c == ' ' || c == '\t' || c == '\n' || c == '\r') p->i++; else break; } }
// (inline: the common case, compact JSON, has no whitespace at all)
static inline __attribute__((always_inline)) void tsn2_jp_ws(TsnJP2 *p) { if (p->i < p->n && tsn2_cu(p->s, p->i) > ' ') return; tsn2_jp_ws_run(p); }
// true / false / null (the first letter matched): a mismatch is reported at the first mismatching character
TSN2_FN void tsn2_jp_lit(TsnJP2 *p, const char *w) {
  size_t n = strlen(w);
  p->i++;
  for (size_t k = 1; k < n; k++) { if (p->i >= p->n || tsn2_cu(p->s, p->i) != (uint8_t)w[k]) tsn2_jp_fail(p, TSN2_JE_TOKEN); p->i++; }
}
TSN2_FN int tsn2_jp_hex(uint16_t h) { return h >= '0' && h <= '9' ? h - '0' : (h | 32) >= 'a' && (h | 32) <= 'f' ? (h | 32) - 'a' + 10 : -1; }
TSN2_FN TsnStr2 *tsn2_jp_string(TsnJP2 *p) {
  p->i++;   // opening quote
  TsnSB2 b = {0}; bool esc = false;
  for (;;) {
    // the run of units up to the next quote, backslash or control character
    uint32_t st = p->i, q = st, n = p->n; bool one = p->s->kind == TSN2_S1;
    const uint8_t *u1 = (const uint8_t *)tsn2_s1p(p->s); const uint16_t *u2 = tsn2_s2p(p->s);
    if (one) q = tsn2_json_skip1(u1, q, n);
    if (one) while (q < n && u1[q] != '"' && u1[q] != '\\' && u1[q] >= 0x20) q++;
    else while (q < n && u2[q] != '"' && u2[q] != '\\' && u2[q] >= 0x20) q++;
    p->i = q;
    if (q >= n) tsn2_jp_fail(p, TSN2_JE_UNTERM_STR);
    uint16_t c = one ? u1[q] : u2[q];
    if (c == '"' && !esc) {   // the common string: no escape, its units at once (no builder)
      p->i = q + 1;
      return !one ? tsn2_str16(u2 + st, q - st) : q - st == 1 ? tsn2_str_unit(u1[st]) : tsn2_str1((const char *)u1 + st, q - st);
    }
    if (q > st) { if (one) tsn2_sb_ascii(&b, (const char *)u1 + st, q - st); else tsn2_sb_u16(&b, u2 + st, q - st); }
    if (c == '"') { p->i++; break; }
    if (c < 0x20) tsn2_jp_fail(p, TSN2_JE_CTRL);
    esc = true;
    // (c is the backslash here)
    p->i++;
    if (p->i >= p->n) tsn2_jp_fail(p, TSN2_JE_TOKEN);
    c = tsn2_cu(p->s, p->i);
    switch (c) {   // (one append for every escape: smaller code)
      case '"': case '\\': case '/': break;
      case 'b': c = '\b'; break;
      case 'f': c = '\f'; break;
      case 'n': c = '\n'; break;
      case 'r': c = '\r'; break;
      case 't': c = '\t'; break;
      case 'u': {
        uint32_t v = 0;
        for (int k = 0; k < 4; k++) {
          p->i++;
          int d = p->i < p->n ? tsn2_jp_hex(tsn2_cu(p->s, p->i)) : -1;
          if (d < 0) tsn2_jp_fail(p, TSN2_JE_UNI);
          v = v * 16 + (uint32_t)d;
        }
        c = (uint16_t)v;
        break;
      }
      default: tsn2_jp_fail(p, c > 0xFF ? TSN2_JE_TOKEN : TSN2_JE_ESC);
    }
    tsn2_sb_unit(&b, c);
    p->i++;
  }
  return tsn2_sb_done(&b);
}
// A key as the source has it (at p->i, the opening quote) that is the key of a transition of h, the object's class (the first
// 8 of them): the interned key itself, past it, and the class the transition goes to in *cls (objects of one shape, as JSON lines
// are, find their keys without a string or the intern table: REPORT-v2str2 §3c). Only a key with no unit the source would have
// escaped. NULL: none.
TSN2_FN TsnStr2 *tsn2_jp_seen_key(TsnJP2 *p, TsnHC2 *h, TsnHC2 **cls) {
  *cls = NULL;
  if (p->s->kind != TSN2_S1 || !h->ntr) return NULL;
  const char *u = (const char *)tsn2_s1p(p->s) + p->i + 1;
  uint32_t left = p->n - p->i - 1, m = !h->trcap ? 1 : h->ntr < 8 ? h->ntr : 8;
  for (uint32_t e = 0; e < m; e++) {
    TsnHC2 *c = h->trcap ? h->tr[e].c : h->tr1;
    TsnStr2 *k = h->trcap ? h->tr[e].k : c->keys[h->nkeys];
    uint32_t n = k->len, j = 0;
    if (k->kind != TSN2_S1 || n >= left || u[n] != '"') continue;
    // the same bytes, none of them one the source would have escaped (so the source's key has exactly these units)
    for (; j < n; j++) { uint8_t c = (uint8_t)u[j]; if (c != (uint8_t)k->b[j] || c < 0x20 || c == '"' || c == '\\') break; }
    if (j < n || tsn2_key_symbol(k) || tsn2_key_private(k)) continue;
    p->i += k->len + 2;
    *cls = c;
    return k;
  }
  return NULL;
}
static inline __attribute__((always_inline)) bool tsn2_jp_digit(TsnJP2 *p) { return p->i < p->n && tsn2_cu(p->s, p->i) >= '0' && tsn2_cu(p->s, p->i) <= '9'; }
TSN2_FN TsnV tsn2_jp_value(TsnJP2 *p, int depth) {
  tsn2_jp_ws(p);
  if (p->i >= p->n) tsn2_jp_fail(p, TSN2_JE_TOKEN);
  if (depth > 5000) { snprintf(tsn2_jp_msg, sizeof tsn2_jp_msg, "%s", "Maximum call stack size exceeded"); tsn2_jp_kind = 2 /* TSN2_E_RANGE */; longjmp(*p->jb, 1); }
  uint16_t c = tsn2_cu(p->s, p->i);
  if (c == '"') return tsn2_sv(tsn2_jp_string(p));
  if (c == '{') {
    p->i++;
    TsnObj2 *o = tsn2_new_plain(8);
    TSN2_ORG_MARK(o, TSN2_ORG_JSON);
    tsn2_jp_ws(p);
    if (p->i < p->n && tsn2_cu(p->s, p->i) == '}') { p->i++; return tsn2_ov(o); }
    for (bool first = true;; first = false) {
      tsn2_jp_ws(p);
      if (p->i >= p->n || tsn2_cu(p->s, p->i) != '"') tsn2_jp_fail(p, first ? TSN2_JE_PROP_OR_RBRACE : TSN2_JE_DQ_PROP);
      TsnHC2 *h0 = o->hc;
      TsnHC2 *c;
      TsnStr2 *k = tsn2_jp_seen_key(p, h0, &c);
      // the key of a transition of the class: not a key of the object yet, and the class it goes to is known (a plain data
      // property in an inline slot: no lookup, no transition search)
      if (c && (c->nkeys != h0->nkeys + 1 || c->nkeys > c->cap || c->attr || h0->oflags || c->oflags)) c = NULL;
      if (!k) k = tsn2_intern_str(tsn2_jp_string(p));
      tsn2_jp_ws(p);
      if (p->i >= p->n || tsn2_cu(p->s, p->i) != ':') tsn2_jp_fail(p, TSN2_JE_COLON);
      p->i++;
      TsnV v = tsn2_jp_value(p, depth + 1);
      if (c) { o->s[h0->nkeys] = v; tsn2_wb(&o->s[h0->nkeys]); o->hc = c; }
      else {
        int at = tsn2_hc_find(o->hc, k);
        if (at >= 0) { *tsn2_slot(o, (uint32_t)at) = v; tsn2_wb(tsn2_slot(o, (uint32_t)at)); } else tsn2_obj_addkey_p(o, k, v);
      }
      tsn2_jp_ws(p);
      if (p->i < p->n && tsn2_cu(p->s, p->i) == ',') { p->i++; continue; }
      if (p->i < p->n && tsn2_cu(p->s, p->i) == '}') { p->i++; return tsn2_ov(o); }
      tsn2_jp_fail(p, TSN2_JE_COMMA_OR_RBRACE);
    }
  }
  if (c == '[') {
    p->i++;
    TsnV a = tsn2_new_arr(0, NULL);
    tsn2_jp_ws(p);
    if (p->i < p->n && tsn2_cu(p->s, p->i) == ']') { p->i++; return a; }
    for (;;) {
      tsn2_arr_push1(a, tsn2_jp_value(p, depth + 1));
      tsn2_jp_ws(p);
      if (p->i < p->n && tsn2_cu(p->s, p->i) == ',') { p->i++; continue; }
      if (p->i < p->n && tsn2_cu(p->s, p->i) == ']') { p->i++; return a; }
      tsn2_jp_fail(p, TSN2_JE_COMMA_OR_RBRACK);
    }
  }
  if (c == 't') { tsn2_jp_lit(p, "true"); return TSN2_TRUE; }
  if (c == 'f') { tsn2_jp_lit(p, "false"); return TSN2_FALSE; }
  if (c == 'n') { tsn2_jp_lit(p, "null"); return TSN2_NULL; }
  if (c == '-' || (c >= '0' && c <= '9')) {
    uint32_t st = p->i;
    if (c == '-') { p->i++; if (!tsn2_jp_digit(p)) tsn2_jp_fail(p, TSN2_JE_MINUS); }
    if (tsn2_cu(p->s, p->i) == '0') { p->i++; if (tsn2_jp_digit(p)) tsn2_jp_fail(p, TSN2_JE_TOKEN); }
    else while (tsn2_jp_digit(p)) p->i++;
    if (p->i < p->n && tsn2_cu(p->s, p->i) == '.') {
      p->i++;
      if (!tsn2_jp_digit(p)) tsn2_jp_fail(p, TSN2_JE_FRAC);
      while (tsn2_jp_digit(p)) p->i++;
    }
    if (p->i < p->n && (tsn2_cu(p->s, p->i) | 32) == 'e') {
      p->i++;
      if (p->i < p->n && (tsn2_cu(p->s, p->i) == '+' || tsn2_cu(p->s, p->i) == '-')) p->i++;
      if (!tsn2_jp_digit(p)) tsn2_jp_fail(p, TSN2_JE_EXP);
      while (tsn2_jp_digit(p)) p->i++;
    }
    {   // Clinger's fast path: at most 15 significant digits and a power of ten up to 22 are exact doubles, so one
        // multiplication or division rounds once, as strtod does (-0 stays -0)
      uint32_t q = st; bool neg = tsn2_cu(p->s, q) == '-'; if (neg) q++;
      uint64_t m = 0; int nd = 0, fd = 0, ex = 0; bool ok = true;
      for (; q < p->i; q++) {
        uint16_t c = tsn2_cu(p->s, q);
        if (c >= '0' && c <= '9') { if (m || c != '0') { if (++nd > 15) { ok = false; break; } } m = m * 10 + (c - '0'); if (fd) fd++; }
        else if (c == '.') fd = 1;
        else break;   // the exponent
      }
      if (ok && q < p->i) {   // e / E, sign, digits
        q++; bool en = false;
        if (tsn2_cu(p->s, q) == '+' || tsn2_cu(p->s, q) == '-') { en = tsn2_cu(p->s, q) == '-'; q++; }
        for (; q < p->i; q++) { ex = ex * 10 + (tsn2_cu(p->s, q) - '0'); if (ex > 400) { ok = false; break; } }
        if (en) ex = -ex;
      }
      if (ok) {
        static const double p10[23] = { 1e0, 1e1, 1e2, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e14, 1e15, 1e16,
                                         1e17, 1e18, 1e19, 1e20, 1e21, 1e22 };
        int e = ex - (fd ? fd - 1 : 0);
        if (m == 0) return tsn2_num(neg ? -0.0 : 0.0);
        if (e >= -22 && e <= 22) { double d = e >= 0 ? (double)m * p10[e] : (double)m / p10[-e]; return tsn2_num(neg ? -d : d); }
      }
    }
    char sb[64], *b = p->i - st < sizeof sb ? sb : (char *)malloc(p->i - st + 1);   // (a numeral: rarely 64 characters)
    for (uint32_t q = st; q < p->i; q++) b[q - st] = (char)tsn2_cu(p->s, q);
    b[p->i - st] = 0;
    double d = strtod(b, NULL); if (b != sb) free(b);
    return tsn2_num(d);
  }
  tsn2_jp_fail(p, TSN2_JE_TOKEN);
}
// InternalizeJSONProperty
TSN2_FN TsnV tsn2_jp_revive(TsnV holder, TsnStr2 *name, TsnV reviver) {
  TsnV val = tsn2_getk(holder, tsn2_intern_str(name));
  if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_isarr(val)) {
    for (uint32_t i = 0; i < tsn2_arr(val)->len; i++) {
      TsnV nv = tsn2_jp_revive(val, tsn2_tostr_s(tsn2_num(i)), reviver);
      if (tsn2_pend) return TSN2_UNDEF;
      tsn2_arr_put(tsn2_arr(val), i, nv == TSN2_UNDEF ? TSN2_HOLE : nv);   // undefined deletes the element
    }
  } else if (tsn2_isobj(val)) {
    TsnArr2 *ks = tsn2_arr(tsn2_enum_own(val, 0));
    for (uint32_t i = 0; i < ks->len; i++) {
      TsnStr2 *k = tsn2_s(tsn2_arr_get(ks, i));
      TsnV nv = tsn2_jp_revive(val, k, reviver);
      if (tsn2_pend) return TSN2_UNDEF;
      if (nv == TSN2_UNDEF) tsn2_delete(val, tsn2_sv(k));   // undefined deletes the property
      else tsn2_def_own(val, tsn2_intern_str(k), nv, 0);   // CreateDataProperty
    }
  }
  TsnV args[2] = { tsn2_sv(name), val };
  return tsn2_call(reviver, holder, 2, args);
}
TSN2_NATIVE(tsn2_json_parse) {
  TSN2_UNUSED;
  TsnStr2 *src = tsn2_tostr_s(TSN2_ARG(0));
  if (tsn2_pend) return TSN2_UNDEF;
  jmp_buf jb;
  uint32_t o; TsnStr2 *f = tsn2_flat_at(src, &o);
  TsnJP2 p = { f, o, &jb, o + src->len, o, src };
  if (setjmp(jb)) { tsn2_raise(tsn2_jp_kind, tsn2_jp_msg); return TSN2_UNDEF; }
  TsnV v = tsn2_jp_value(&p, 0);
  tsn2_jp_ws(&p);
  if (p.i < p.n) tsn2_jp_fail(&p, TSN2_JE_AFTER);
  TsnV rev = TSN2_ARG(1);
  if (tsn2_isfn(rev)) {
    TsnObj2 *root = tsn2_new_plain(1); TsnStr2 *empty = tsn2_iname("");
    tsn2_obj_addkey_p(root, empty, v);
    return tsn2_jp_revive(tsn2_ov(root), empty, rev);
  }
  return v;
}
// JSON.isRawJSON (25.7.3): true only for an object made by JSON.rawJSON. tsn supports no JSON.rawJSON (a call is refused
// like v1's), so no such object exists in a compiled program and the function is (v) => false — Node 24 has the function,
// and openai's client reads it as a value to choose a code path.
TSN2_NATIVE(tsn2_json_israwjson) { TSN2_UNUSED; return TSN2_FALSE; }
TSN2_FN TsnV tsn2_json_object(void);
TSN2_FN void tsn2_json_init(void) { tsn2_defv(tsn2_global, "JSON", tsn2_json_object(), TSN2_A_NOENUM); }
TSN2_FN TsnV tsn2_json_object(void) {
  TsnObj2 *o = tsn2_new_plain(4);
  (tsn2_defn)(o, "stringify", tsn2_json_stringify);
  (tsn2_defn)(o, "parse", tsn2_json_parse);
  (tsn2_defn)(o, "isRawJSON", tsn2_json_israwjson);
  return tsn2_ov(o);
}
#endif
