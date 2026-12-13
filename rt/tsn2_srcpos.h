// tsn2_srcpos.h — source text and source positions as compact static data (src/emit_c_srcpos.rs; REPORT-v2pi §22).
//
// - Compressed blobs (TsnLz2: raw DEFLATE, tsn2_pack.h): each module's source text once (Function.prototype.toString slices it, and a
//   location's line text is its line) and one chunk of the line texts that are not their module's line. A blob is
//   decompressed on first use and kept (malloc, for the process's lifetime).
// - Position tables (TsnPT2, section tsn2_ptab, one per generated function that has source locations, no pointers): the
//   function's locations, varint-encoded, and the map from the C lines of its TSN2_POS points to them. A location is named
//   by an opaque `const TsnLoc2 *`: the address of byte k of its function's table data for location k. Nothing is decoded
//   until an error report or a stack needs it.
#ifndef TSN2_SRCPOS_H
#define TSN2_SRCPOS_H
#include "tsn2_site.h"

typedef struct TsnLz2 { uint32_t n, nz; uint8_t z[]; } TsnLz2;
typedef struct TsnSrcMap2 { uint32_t url, off, len; const TsnLz2 *blob; } TsnSrcMap2;
typedef struct TsnLineOv2 { uint32_t url, line, off, len; } TsnLineOv2;
typedef struct TsnPT2 {
  uint32_t magic, nb; uint64_t id; uint32_t cline, nloc, pmoff, ncl;
#ifdef TSN2_SITELOC
  const void *sites;   // the function's inline caches that stand for a location (tsn2_site.h)
#endif
  uint8_t d[];
} TsnPT2;
enum { TSN2_PT_MAGIC = 0x32545054 };
typedef struct TsnLoc2 TsnLoc2;   // opaque: a byte of a TsnPT2's data
#define TSN2_LOC(h, k) ((const TsnLoc2 *)(P_##h.d + (k)))

extern const TsnPT2 __start_tsn2_ptab[] __attribute__((weak)), __stop_tsn2_ptab[] __attribute__((weak));
extern const char __start_tsn2_fnstr[] __attribute__((weak)), __stop_tsn2_fnstr[] __attribute__((weak));
extern const char tsn2_fnstr_pool[] __attribute__((weak));
extern const TsnSrcMap2 tsn2_srcmap_tab[] __attribute__((weak));
extern const uint32_t tsn2_srcmap_n __attribute__((weak));
extern const TsnLineOv2 tsn2_lineov_tab[] __attribute__((weak));
extern const uint32_t tsn2_lineov_n __attribute__((weak));
extern const TsnLz2 tsn2_lineovz __attribute__((weak));

// ---- blob decoding (raw LZMA1 or DEFLATE: tsn2_pack.h) ----
// out: z->n bytes (+ a terminating NUL); NULL when the blob is malformed
TSN2_FN char *tsn2_lz_dec(const TsnLz2 *z) {
  char *o = (char *)malloc((size_t)z->n + 1);
  if (!o) tsn2_oom();
  bool lzma = (z->nz & TSN2_LZ_LZMA) != 0;
  size_t zn = (size_t)(z->nz & ~TSN2_LZ_LZMA);
  if (!tsn2_decompress((uint8_t *)o, z->n, z->z, zn, lzma)) { free(o); return NULL; }
  o[z->n] = 0;
  return o;
}

// decompressed blobs, by address (a small open-addressing table; blobs are few and each is decoded once)
TSN2_VAR struct { const TsnLz2 **k; char **v; size_t cap, n; } tsn2_zc;
TSN2_FN const char *tsn2_unz(const TsnLz2 *z) {
  if (!z) return NULL;
  if (tsn2_zc.n * 2 >= tsn2_zc.cap) {
    size_t nc = tsn2_zc.cap ? tsn2_zc.cap * 2 : 64;
    const TsnLz2 **k = (const TsnLz2 **)calloc(nc, sizeof *k); char **v = (char **)calloc(nc, sizeof *v);
    if (!k || !v) tsn2_oom();
    for (size_t i = 0; i < tsn2_zc.cap; i++) if (tsn2_zc.k[i]) {
      size_t j = ((uintptr_t)tsn2_zc.k[i] >> 3) & (nc - 1);
      while (k[j]) j = (j + 1) & (nc - 1);
      k[j] = tsn2_zc.k[i]; v[j] = tsn2_zc.v[i];
    }
    free(tsn2_zc.k); free(tsn2_zc.v);
    tsn2_zc.k = k; tsn2_zc.v = v; tsn2_zc.cap = nc;
  }
  size_t j = ((uintptr_t)z >> 3) & (tsn2_zc.cap - 1);
  while (tsn2_zc.k[j]) { if (tsn2_zc.k[j] == z) return tsn2_zc.v[j]; j = (j + 1) & (tsn2_zc.cap - 1); }
  char *s = tsn2_lz_dec(z);
  if (!s) return NULL;
  tsn2_zc.k[j] = z; tsn2_zc.v[j] = s; tsn2_zc.n++;
  return s;
}

// ---- line texts ----
// line `line` (1-based) of url's source as Node shows it in an uncaught-error report (NULL: unknown)
TSN2_FN const char *tsn2_line_text(const char *url, uint32_t line, size_t *len) {
  if (!url) return NULL;
  tsn2_unpack(__start_tsn2_fnstr);   // tsn2_pack.h
  const char *sp = tsn2_fnstr_pool ? tsn2_fnstr_pool : "";
  if (&tsn2_lineov_n && tsn2_lineov_n) {
    size_t lo = 0, hi = tsn2_lineov_n;
    while (lo < hi) {
      size_t m = (lo + hi) / 2; int c = strcmp(sp + tsn2_lineov_tab[m].url, url);
      if (c < 0 || (c == 0 && tsn2_lineov_tab[m].line < line)) lo = m + 1; else hi = m;
    }
    if (lo < tsn2_lineov_n && !strcmp(sp + tsn2_lineov_tab[lo].url, url) && tsn2_lineov_tab[lo].line == line) {
      const char *t = tsn2_unz(&tsn2_lineovz);
      if (!t) return NULL;
      *len = tsn2_lineov_tab[lo].len;
      return t + tsn2_lineov_tab[lo].off;
    }
  }
  if (!&tsn2_srcmap_n || !tsn2_srcmap_n) return NULL;
  size_t lo = 0, hi = tsn2_srcmap_n;
  while (lo < hi) { size_t m = (lo + hi) / 2; if (strcmp(sp + tsn2_srcmap_tab[m].url, url) < 0) lo = m + 1; else hi = m; }
  if (lo >= tsn2_srcmap_n || strcmp(sp + tsn2_srcmap_tab[lo].url, url)) return NULL;
  const TsnLz2 *z = tsn2_srcmap_tab[lo].blob;
  const char *t = tsn2_unz(z);
  if (!t || !line || (size_t)tsn2_srcmap_tab[lo].off + tsn2_srcmap_tab[lo].len > z->n) return NULL;
  const char *p = t + tsn2_srcmap_tab[lo].off, *e = p + tsn2_srcmap_tab[lo].len;
  for (uint32_t i = 1; i < line; i++) { p = (const char *)memchr(p, '\n', (size_t)(e - p)); if (!p) return NULL; p++; }
  const char *q = (const char *)memchr(p, '\n', (size_t)(e - p));
  if (!q) q = e;
  while (q > p && q[-1] == '\r') q--;
  *len = (size_t)(q - p);
  return p;
}

// ---- position tables ----
TSN2_VAR struct { bool loaded; const TsnPT2 **byaddr, **byid; size_t n; } tsn2_pt;
TSN2_FN int tsn2_pt_idcmp(const void *a, const void *b) {
  const TsnPT2 *x = *(const TsnPT2 *const *)a, *y = *(const TsnPT2 *const *)b;
  return x->id < y->id ? -1 : x->id > y->id;
}
// the tables of the section, in address order (the linker may pad between them: zero words are skipped)
TSN2_FN void tsn2_pt_load(void) {
  tsn2_pt.loaded = true;
  tsn2_unpack(__start_tsn2_ptab);   // tsn2_pack.h
  if (!__start_tsn2_ptab || __stop_tsn2_ptab <= __start_tsn2_ptab) return;
  const uint8_t *p = (const uint8_t *)__start_tsn2_ptab, *e = (const uint8_t *)__stop_tsn2_ptab;
  size_t cap = 1024, n = 0;
  const TsnPT2 **v = (const TsnPT2 **)malloc(cap * sizeof *v);
  if (!v) tsn2_oom();
  while (p < e && (size_t)(e - p) >= sizeof(TsnPT2)) {
    const TsnPT2 *t = (const TsnPT2 *)p;
    if (t->magic != TSN2_PT_MAGIC) { p += 8; continue; }
    if (n == cap) { cap *= 2; v = (const TsnPT2 **)realloc(v, cap * sizeof *v); if (!v) tsn2_oom(); }
    v[n++] = t;
    p += (sizeof(TsnPT2) + t->nb + 7) & ~(size_t)7;
  }
  tsn2_pt.byaddr = v; tsn2_pt.n = n;
  tsn2_pt.byid = (const TsnPT2 **)malloc((n ? n : 1) * sizeof *v);
  if (!tsn2_pt.byid) tsn2_oom();
  memcpy(tsn2_pt.byid, v, n * sizeof *v);
  qsort(tsn2_pt.byid, n, sizeof *v, tsn2_pt_idcmp);
}
// the table a location handle points into
TSN2_FN const TsnPT2 *tsn2_pt_of(const void *h) {
  if (!tsn2_pt.loaded) tsn2_pt_load();
  size_t lo = 0, hi = tsn2_pt.n;
  while (lo < hi) { size_t m = (lo + hi) / 2; if ((const void *)tsn2_pt.byaddr[m] <= h) lo = m + 1; else hi = m; }
  if (!lo) return NULL;
  const TsnPT2 *t = tsn2_pt.byaddr[lo - 1];
  return (const uint8_t *)h >= t->d && (const uint8_t *)h < t->d + t->nloc ? t : NULL;
}
TSN2_FN const TsnPT2 *tsn2_pt_byid(uint64_t id) {
  if (!tsn2_pt.loaded) tsn2_pt_load();
  size_t lo = 0, hi = tsn2_pt.n;
  while (lo < hi) { size_t m = (lo + hi) / 2; if (tsn2_pt.byid[m]->id < id) lo = m + 1; else hi = m; }
  return lo < tsn2_pt.n && tsn2_pt.byid[lo]->id == id ? tsn2_pt.byid[lo] : NULL;
}
static inline uint64_t tsn2_pt_uv(const uint8_t **p) {
  uint64_t v = 0; int s = 0;
  for (;;) { uint8_t b = *(*p)++; if (s < 64) v |= (uint64_t)(b & 0x7f) << s; s += 7; if (!(b & 0x80)) return v; }
}
static inline int64_t tsn2_pt_sv(const uint8_t **p) { uint64_t u = tsn2_pt_uv(p); return (int64_t)(u >> 1) ^ -(int64_t)(u & 1); }

// a decoded location; frames: the JS frames of inlined code (innermost first, the last is the table's function), else 0
enum { TSN2_LOC_MAXF = 16 };
typedef struct TsnLocD2 {
  const char *url;      // NULL: the function's own (its TsnFnSym2's url)
  uint32_t line, col;
  const char *callee;   // of ncallee bytes (0: the location is not a call); NULL: at byte `at` of the source line
  uint32_t ncallee; int64_t at;
  uint32_t nf;
  struct { uint64_t id; uint32_t line, col; } f[TSN2_LOC_MAXF];
} TsnLocD2;
// location k of table t
TSN2_FN bool tsn2_pt_entry(const TsnPT2 *t, uint32_t k, TsnLocD2 *o) {
  if (k >= t->nloc) return false;
  const uint8_t *p = t->d;
  uint64_t nurl = tsn2_pt_uv(&p);
  const uint8_t *urls = p;
  for (uint64_t i = 0; i < nurl; i++) p += strlen((const char *)p) + 1;
  int64_t line = 0;
  for (uint32_t i = 0; i <= k; i++) {
    uint64_t fl = tsn2_pt_uv(&p);
    o->callee = NULL; o->ncallee = (uint32_t)(fl >> 3);
    if (fl & 4) o->at = tsn2_pt_sv(&p);
    else { o->callee = (const char *)p; p += fl >> 3; }
    uint64_t ui = (fl & 1) ? tsn2_pt_uv(&p) : 0;
    line += tsn2_pt_sv(&p);
    o->line = (uint32_t)line; o->col = (uint32_t)tsn2_pt_uv(&p);
    if (fl & 4) o->at += o->col;
    o->url = NULL;
    if (ui) { const uint8_t *u = urls; for (uint64_t j = 1; j < ui; j++) u += strlen((const char *)u) + 1; o->url = (const char *)u; }
    o->nf = 0;
    if (fl & 2) {
      uint64_t n = tsn2_pt_uv(&p);
      for (uint64_t d = 0; d < n; d++) {
        uint64_t id = t->id;
        if (d + 1 < n) { memcpy(&id, p, 8); p += 8; }
        uint32_t l = (uint32_t)tsn2_pt_uv(&p), c = (uint32_t)tsn2_pt_uv(&p);
        if (d < TSN2_LOC_MAXF) { o->f[d].id = id; o->f[d].line = l; o->f[d].col = c; o->nf = (uint32_t)d + 1; }
      }
      if (n > TSN2_LOC_MAXF) o->nf = 0;   // (deeper than the stack printer keeps: unknown)
    }
  }
  return true;
}
// the location a C line of table t's TSN2_POS points stands for (-1: none)
TSN2_FN int64_t tsn2_pt_cline(const TsnPT2 *t, uint32_t cline) {
  if (cline <= t->cline) return -1;
  const uint8_t *p = t->d + t->pmoff;
  uint32_t c = t->cline; int64_t k = 0;
  for (uint32_t i = 0; i < t->ncl; i++) {
    c += (uint32_t)tsn2_pt_uv(&p); k += tsn2_pt_sv(&p);
    if (c == cline) return k;
    if (c > cline) return -1;
  }
  return -1;
}
TSN2_FN const char *tsn2_fn_url(uint64_t id);
TSN2_FN const char *tsn2_fn_name(uint64_t id);
// the table and index of a location handle (NULL: none)
TSN2_FN const TsnPT2 *tsn2_loc_find(const TsnLoc2 *h, uint32_t *k) {
  if (!h) return NULL;
#ifdef TSN2_SITELOC
  if (tsn2_is_site(h)) {
    if (!tsn2_pt.loaded) tsn2_pt_load();
    const TsnPT2 *t = NULL;   // the last array that starts at or before the cache
    for (size_t i = 0; i < tsn2_pt.n; i++) {
      const TsnPT2 *q = tsn2_pt.byaddr[i];
      if (q->sites && (const char *)q->sites <= (const char *)h && (!t || (const char *)q->sites > (const char *)t->sites)) t = q;
    }
    if (!t) return NULL;
    size_t j = (size_t)((const char *)h - (const char *)t->sites) / sizeof(void *);
    const uint8_t *p = t->d + t->pmoff;
    for (uint32_t i = 0; i < t->ncl; i++) { tsn2_pt_uv(&p); tsn2_pt_sv(&p); }
    if (j >= tsn2_pt_uv(&p)) return NULL;
    int64_t at = 0;
    for (size_t i = 0; i <= j; i++) at += tsn2_pt_sv(&p);
    *k = (uint32_t)at;
    return t;
  }
#endif
  const TsnPT2 *t = tsn2_pt_of(h);
  if (t) *k = (uint32_t)((const uint8_t *)h - t->d);
  return t;
}
// a location handle's fields (generated code's TSN2_LOC); fn: the enclosing function's name ("" for module bodies)
typedef struct { const char *url; uint32_t line, col; const char *fn; } TsnLocInfo2;
TSN2_FN bool tsn2_loc_info(const TsnLoc2 *h, TsnLocInfo2 *o) {
  uint32_t k;
  const TsnPT2 *t = tsn2_loc_find(h, &k);
  TsnLocD2 d;
  if (!t || !tsn2_pt_entry(t, k, &d)) { *o = (TsnLocInfo2){ "", 0, 0, "" }; return false; }
  const char *fu = tsn2_fn_url(t->id), *fn = tsn2_fn_name(t->id);
  *o = (TsnLocInfo2){ d.url ? d.url : fu ? fu : "", d.line, d.col, fn ? fn : "" };
  return true;
}
// the callee's text at a location (NULL: not a call)
TSN2_FN const char *tsn2_loc_callee(const TsnLoc2 *h, size_t *len) {
  uint32_t k;
  const TsnPT2 *t = tsn2_loc_find(h, &k);
  TsnLocD2 d;
  if (!t || !tsn2_pt_entry(t, k, &d) || !d.ncallee) return NULL;
  *len = d.ncallee;
  if (d.callee) return d.callee;
  size_t n;
  const char *l = tsn2_line_text(d.url ? d.url : tsn2_fn_url(t->id), d.line, &n);
  return l && d.at >= 0 && (size_t)d.at + d.ncallee <= n ? l + d.at : NULL;
}
#endif
