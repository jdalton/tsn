// Types as facts (src/types.rs, docs/design-v2-ir.md §3.6): a program built with TSN_V2_TYPES=on throws where a value does
// not have the kinds its TypeScript type says; debug and report builds check every type the
// program has, objects by their properties, and say what does not match.
#ifndef TSN2_TYPES_H
#define TSN2_TYPES_H
#include <fcntl.h>
TSN2_FN const char *tsn2_ty_kind(TsnV v) {
  return tsn2_isnum(v) ? "number" : tsn2_isstr(v) ? "string" : tsn2_isbig(v) ? "bigint" : v == TSN2_UNDEF ? "undefined" : v == TSN2_NULL ? "null"
    : v == TSN2_TRUE || v == TSN2_FALSE ? "boolean" : tsn2_issym(v) ? "symbol" : tsn2_iscallable(v) ? "function" : tsn2_isobj(v) ? "object" : "hole";
}
// ---- debug builds: does a value match a type's description (src/hir_types.rs `desc`)? Never allocates, runs no code (an
// accessor, a Proxy match whatever they would give).
typedef struct { char path[120]; TsnV v; } TsnTyErr2;   // the first property or element that does not match
static inline const char *tsn2_ty_alt_end(const char *d) {   // past one alternative
  int n = 0;
  for (; *d; d++) {
    if (*d == '[' || *d == '{') n++;
    else if (*d == ']' || *d == '}') { if (!n) return d; n--; }
    else if ((*d == ';' || *d == '|') && !n) return d;
  }
  return d;
}
static inline const char *tsn2_ty_end(const char *d) {   // past a type
  for (d = tsn2_ty_alt_end(d); *d == '|'; ) d = tsn2_ty_alt_end(d + 1);
  return d;
}
// the value of property `k`: 1 found, 0 missing (undefined), -1 not known without running code
TSN2_FN int tsn2_ty_prop(TsnV o, const char *k, size_t n, TsnV *out) {
  *out = TSN2_UNDEF;
  bool known = true;   // (a built-in kind's internal-slot getters are not keys)
  for (TsnObj2 *q = tsn2_o(o); q; q = q->hc->proto) {
    uint32_t kind = q->hc->kind;
    if (kind == TSN2_K_PROXY || kind == TSN2_K_FUNC || kind == TSN2_K_BYTES || kind == TSN2_K_MODNS) return -1;
    if (kind == TSN2_K_ARRAY && n == 6 && !memcmp(k, "length", 6)) return -1;
    if (kind != TSN2_K_PLAIN && kind != TSN2_K_ARRAY) known = false;
    for (uint32_t i = 0; i < q->hc->nkeys; i++) {
      TsnStr2 *s = q->hc->keys[i];
      if (s->len != n || s->kind != TSN2_S1 || s->pad || memcmp(s->b, k, n)) continue;
      if (tsn2_hc_attr(q->hc, i) & TSN2_A_ACC) return -1;
      *out = *tsn2_slot(q, i);
      return 1;
    }
  }
  return known ? 0 : -1;
}
TSN2_FN bool tsn2_ty_at(TsnV v, const char *d, TsnTyErr2 *e, const char *path);
TSN2_FN bool tsn2_ty_fields(TsnV v, const char *d, TsnTyErr2 *e, const char *path) {
  while (*d && *d != '}') {
    const char *k = d;
    while (*d != ':') d++;
    size_t n = (size_t)(d - k);
    TsnV x; char p[120] = "";
    int r = tsn2_ty_prop(v, k, n, &x);
    if (e) snprintf(p, sizeof p, "%s.%.*s", path, (int)n, k);
    if (r >= 0 && x != TSN2_HOLE && !tsn2_ty_at(x, d + 1, e, p)) return false;
    d = tsn2_ty_end(d + 1);
    if (*d == ';') d++;
  }
  return true;
}
TSN2_FN bool tsn2_ty_elems(TsnV v, const char *d, TsnTyErr2 *e, const char *path) {
  if (*d == '*') return true;
  TsnArr2 *a = (TsnArr2 *)tsn2_o(v);
  uint32_t step = a->len > 64 ? a->len / 64 : 1;   // a sample of a long one
  for (uint32_t i = 0; i < a->len; i += step) {
    TsnV x = tsn2_arr_get(a, i); char p[120] = "";
    if (e) snprintf(p, sizeof p, "%s[%u]", path, i);
    if (x != TSN2_HOLE && !tsn2_ty_at(x, d, e, p)) return false;
  }
  return true;
}
TSN2_FN bool tsn2_ty_at(TsnV v, const char *d, TsnTyErr2 *e, const char *path) {
  bool inner = false;   // an object alternative failed inside: the error names the place
  for (;;) {
    bool ob = tsn2_isobj(v);
    switch (*d) {
      case '*': return true;
      case 'n': if (tsn2_isnum(v)) return true; break;
      case 's': if (tsn2_isstr(v)) return true; break;
      case 'b': if (v == TSN2_TRUE || v == TSN2_FALSE) return true; break;
      case 'i': if (tsn2_isbig(v)) return true; break;
      case 'u': if (v == TSN2_UNDEF) return true; break;
      case '0': if (v == TSN2_NULL) return true; break;
      case 'y': if (tsn2_issym(v)) return true; break;
      case 'f': if (tsn2_iscallable(v)) return true; break;
      case 'o': if (ob) return true; break;
      case '[':
        if (ob && tsn2_o(v)->hc->kind == TSN2_K_PROXY) return true;
        if (tsn2_isarr(v)) { if (tsn2_ty_elems(v, d + 1, inner ? NULL : e, path)) return true; inner = true; }
        break;
      case '{':
        if (ob) { if (tsn2_ty_fields(v, d + 1, inner ? NULL : e, path)) return true; inner = true; }
        break;
      default: return true;
    }
    d = tsn2_ty_alt_end(d);
    if (*d != '|') break;
    d++;
  }
  if (e && !inner) { snprintf(e->path, sizeof e->path, "%s", path); e->v = v; }
  return false;
}
TSN2_FN bool tsn2_ty_match(TsnV v, const char *d, TsnTyErr2 *e) { return tsn2_ty_at(v, d, e, ""); }
// a value in a few words
TSN2_FN void tsn2_ty_show(char *o, size_t n, TsnV v) {
  if (tsn2_isnum(v)) snprintf(o, n, "number %.17g", tsn2_d(v));
  else if (tsn2_isstr(v)) {
    char *s = tsn2_str_cstr(tsn2_flat(tsn2_s(v)));
    size_t l = strcspn(s, "\n"); if (l > 40) for (l = 40; l && ((unsigned char)s[l] & 0xC0) == 0x80; l--) ;
    snprintf(o, n, "string \"%.*s\"%s", (int)l, s, s[l] ? "..." : "");
    free(s);
  } else if (v == TSN2_TRUE || v == TSN2_FALSE) snprintf(o, n, "boolean %s", v == TSN2_TRUE ? "true" : "false");
  else if (tsn2_isarr(v)) snprintf(o, n, "array of length %u", ((TsnArr2 *)tsn2_o(v))->len);
  else if (tsn2_isobj(v) && tsn2_o(v)->hc->kind == TSN2_K_PLAIN) {
    TsnObj2 *p = tsn2_o(v);
    const char *c = tsn2_ctor_name(p);
    size_t m = (size_t)snprintf(o, n, "%s {", c ? c : "object");
    for (uint32_t i = 0; i < p->hc->nkeys && m + 8 < n; i++) {
      TsnStr2 *k = p->hc->keys[i];
      if (k->kind != TSN2_S1 || k->pad) continue;
      if (i == 8) { m += (size_t)snprintf(o + m, n - m, ", ..."); break; }
      m += (size_t)snprintf(o + m, n - m, "%s %.*s", i ? "," : "", (int)(k->len > 24 ? 24 : k->len), k->b);
    }
    if (m + 3 < n) snprintf(o + m, n - m, " }");
  } else snprintf(o, n, "%s", tsn2_ty_kind(v));
}
// what of v does not match
TSN2_FN void tsn2_ty_got(char *o, size_t n, TsnV v, const char *desc) {
  TsnTyErr2 e = { "", v };
  tsn2_ty_match(v, desc, &e);
  char a[160]; tsn2_ty_show(a, sizeof a, v);
  if (!e.path[0]) { snprintf(o, n, "%s", a); return; }
  char b[160]; tsn2_ty_show(b, sizeof b, e.v);
  snprintf(o, n, "%s, whose %s is %s", a, e.path[0] == '.' ? e.path + 1 : e.path, b);
}
// report: the first time a point sees a value that does not match, the message on stderr; or in the file TSN2_TYPES_OUT,
// "M value -- point" (the file also gets "S point" the first time each point runs)
TSN2_VAR int tsn2_ty_fd;   // 0: not opened yet
__attribute__((cold)) TSN2_FN void tsn2_ty_record(TsnV v, bool ok, unsigned char *seen, const char *desc, const char *label, const char *msg) {
  if (!tsn2_ty_fd) {
    const char *p = getenv("TSN2_TYPES_OUT");
    tsn2_ty_fd = p && *p ? open(p, O_WRONLY | O_CREAT | O_APPEND | O_CLOEXEC, 0644) : 2;
    if (tsn2_ty_fd < 0) tsn2_ty_fd = 2;
  }
  char buf[4096], g[400]; int n = 0;
  if (!(*seen & 1) && tsn2_ty_fd != 2) n = snprintf(buf, sizeof buf, "S %s\n", label);
  if (!ok) {
    tsn2_ty_got(g, sizeof g, v, desc);
    n += tsn2_ty_fd == 2 ? snprintf(buf + n, sizeof buf - (size_t)n, "type mismatch at %s, got %s\n", msg, g) : snprintf(buf + n, sizeof buf - (size_t)n, "M %s -- %s\n", g, label);
  }
  *seen |= ok ? 1 : 3;
  if (n > 0 && write(tsn2_ty_fd, buf, (size_t)n < sizeof buf ? (size_t)n : sizeof buf - 1) < 0) return;
}
#define TSN2_TY_REPORT(v, ok, desc, label, msg) do { static unsigned char tys_; bool tyo_ = (ok); \
    if (__builtin_expect(!(tys_ & (tyo_ ? 1 : 2)), 0)) tsn2_ty_record(v, tyo_, &tys_, desc, label, msg); } while (0)
__attribute__((cold)) TSN2_FN void tsn2_ty_throw(TsnV v, const char *desc, const char *msg) {
  char g[400], m[900];
  tsn2_ty_got(g, sizeof g, v, desc);
  snprintf(m, sizeof m, "type mismatch at %s, got %s", msg, g);
  tsn2_raise(TSN2_E_TYPE, m);
}
// on: the failing side of a check (`tf`: the kinds the type has, src/predict.rs P_*); leaves the TypeError pending
__attribute__((cold)) TSN2_FN void tsn2_type_fail(TsnV v, int tf, const TsnLoc2 *loc) {
  static const char *const kinds[] = { "number", "boolean", "string", "undefined", "null", "bigint" };
  char m[160]; size_t n = 0;
  for (int i = 0; i < 6; i++) if (tf >> i & 1) n += (size_t)snprintf(m + n, sizeof m - n, "%s%s", n ? " | " : "", kinds[i]);
  char msg[256];
  snprintf(msg, sizeof msg, "TypeScript type check failed: the type is %s, the value is %s", m, tsn2_ty_kind(v));
  tsn2_raise(TSN2_E_TYPE, msg);
  if (loc) tsn2_at(loc);
}
// TSN_V2_TYPES=stat: executions of property operations by what the receiver is (src/types.rs RECV), known to the solve or not
TSN2_VAR uint64_t tsn2_ty_recvs[32][2];
TSN2_VAR int tsn2_ty_recv_on;
TSN2_FN void tsn2_ty_recv_out(void) {
  const char *f = getenv("TSN2_TYPES_OUT");
  FILE *o = f ? fopen(f, "a") : stderr;
  if (!o) return;
  for (int i = 0; i < 32; i++) if (tsn2_ty_recvs[i][0] || tsn2_ty_recvs[i][1]) fprintf(o, "R %d top %llu known %llu\n", i, (unsigned long long)tsn2_ty_recvs[i][0], (unsigned long long)tsn2_ty_recvs[i][1]);
  if (f) fclose(o);
}
static inline void tsn2_ty_recv(int cat, int known) {
  if (__builtin_expect(!tsn2_ty_recv_on, 0)) { tsn2_ty_recv_on = 1; atexit(tsn2_ty_recv_out); }
  tsn2_ty_recvs[cat][known]++;
}
#endif
