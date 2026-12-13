// tsn2_inspect.h — console.log: util.format and util.inspect with Node's rules (v24 lib/internal/util/inspect.js:
// formatValue / formatRaw / formatError / reduceToSingleString / groupArrayElements). Text is built as UTF-16 code units
// because Node's layout decisions use JS string lengths. Included by tsn2.h last.
#ifndef TSN2_INSPECT_H
#define TSN2_INSPECT_H
#include <ctype.h>

typedef struct { TsnSB2 *e; uint32_t n, cap; } TsnEnts2;
TSN2_FN TsnSB2 *tsn2_ent_new(TsnEnts2 *l) {
  if (l->n == l->cap) { l->cap = l->cap ? l->cap * 2 : 8; l->e = (TsnSB2 *)realloc(l->e, sizeof(TsnSB2) * l->cap); }
  TsnSB2 *b = &l->e[l->n++]; memset(b, 0, sizeof *b); return b;
}
TSN2_FN void tsn2_ents_free(TsnEnts2 *l) { for (uint32_t i = 0; i < l->n; i++) free(l->e[i].u); free(l->e); }

typedef struct {
  int depth;               // ctx.depth (1000000: unlimited; negative: [Object] from the top)
  int indent;              // ctx.indentationLvl
  int cur_depth;           // ctx.currentDepth
  bool show_hidden;
  int brk;                 // ctx.breakLength (0: the default 80)
  int compact;             // ctx.compact as a number (0: the default 3, -1: false; true is refused)
  TsnObj2 **seen; uint32_t nseen, capseen;
  TsnObj2 **circ; uint32_t ncirc, capcirc;   // ctx.circular: index = position + 1
  bool colors;             // ctx.colors: stylize through util.inspect.styles / .colors (stylizeWithColor)
  bool no_custom;          // !ctx.customInspect
  bool show_proxy;         // ctx.showProxy (only %o sets it: inspecting a Proxy then is refused)
  bool has_depth_v; TsnV depth_v;
  bool has_compact_v; TsnV compact_v;   // ctx.compact as given (a number below 1 behaves as false)   // ctx.depth as given (null / Infinity) when it is not the int above
  bool user_stylize;       // opts.stylize is a function of the program's
  TsnV user_opts;          // ctx.userOptions (the options object of util.inspect, spread into a custom inspector's options), 0: none
} TsnICtx2;

TSN2_FN void tsn2_fmt_value(TsnICtx2 *c, TsnSB2 *out, TsnV v, int rt);
TSN2_FN TsnV tsn2_cstr(const char *s);
TSN2_FN void tsn2_put(TsnObj2 *o, const char *k, TsnV v);
TSN2_NATIVE(tsn2_symbol_for);
static inline int tsn2_brk(const TsnICtx2 *c) { return c->brk > 0 ? c->brk : 80; }
static inline int tsn2_compact(const TsnICtx2 *c) { return c->compact == 0 ? 3 : c->compact; }
TSN2_FN void tsn2_sb_spaces(TsnSB2 *b, int n) { for (int i = 0; i < n; i++) tsn2_sb_unit(b, ' '); }
TSN2_FN bool tsn2_sb_has(const TsnSB2 *b, uint16_t c) { for (size_t i = 0; i < b->n; i++) if (tsn2_sb_at(b, i) == c) return true; return false; }
TSN2_FN void tsn2_sb_sb(TsnSB2 *b, const TsnSB2 *x) { tsn2_sb_part(b, x, 0, x->n); }
TSN2_FN void tsn2_sb_utf8(TsnSB2 *b, const char *p) { TsnStr2 *s = tsn2_str_utf8(p, strlen(p)); tsn2_sb_str(b, s); }

// ---- colors: util.inspect.styles (style type → color name) and util.inspect.colors (name → [open, close]), the same
// objects util.inspect exposes (user-mutable as in Node); built on first use ----
TSN2_VAR TsnV tsn2_insp_styles; TSN2_VAR TsnV tsn2_insp_colors;
TSN2_FNS void tsn2_insp_tables(void) {
  if (tsn2_insp_styles) return;
  tsn2_gc_root(&tsn2_insp_styles); tsn2_gc_root(&tsn2_insp_colors);
  static const char *cn[] = { "reset", "bold", "dim", "italic", "underline", "blink", "inverse", "hidden", "strikethrough", "doubleunderline",
    "black", "red", "green", "yellow", "blue", "magenta", "cyan", "white", "bgBlack", "bgRed", "bgGreen", "bgYellow", "bgBlue", "bgMagenta",
    "bgCyan", "bgWhite", "framed", "overlined", "gray", "redBright", "greenBright", "yellowBright", "blueBright", "magentaBright", "cyanBright",
    "whiteBright", "bgGray", "bgRedBright", "bgGreenBright", "bgYellowBright", "bgBlueBright", "bgMagentaBright", "bgCyanBright", "bgWhiteBright" };
  static const int cc[][2] = { {0,0}, {1,22}, {2,22}, {3,23}, {4,24}, {5,25}, {7,27}, {8,28}, {9,29}, {21,24},
    {30,39}, {31,39}, {32,39}, {33,39}, {34,39}, {35,39}, {36,39}, {37,39}, {40,49}, {41,49}, {42,49}, {43,49}, {44,49}, {45,49},
    {46,49}, {47,49}, {51,54}, {53,55}, {90,39}, {91,39}, {92,39}, {93,39}, {94,39}, {95,39}, {96,39},
    {97,39}, {100,49}, {101,49}, {102,49}, {103,49}, {104,49}, {105,49}, {106,49}, {107,49} };
  static const char *an[][2] = { {"grey","gray"}, {"blackBright","gray"}, {"bgGrey","bgGray"}, {"bgBlackBright","bgGray"}, {"faint","dim"},
    {"crossedout","strikethrough"}, {"strikeThrough","strikethrough"}, {"crossedOut","strikethrough"}, {"conceal","hidden"},
    {"swapColors","inverse"}, {"swapcolors","inverse"}, {"doubleUnderline","doubleunderline"} };
  static const char *sn[][2] = { {"special","cyan"}, {"number","yellow"}, {"bigint","yellow"}, {"boolean","yellow"}, {"undefined","grey"},
    {"null","bold"}, {"string","green"}, {"symbol","green"}, {"date","magenta"}, {"regexp","red"}, {"module","underline"} };
  TsnObj2 *co = tsn2_obj_alloc(tsn2_hc_newroot(64, TSN2_K_PLAIN, NULL));   // { __proto__: null, ... }
  tsn2_insp_colors = tsn2_ov(co);
  for (size_t i = 0; i < sizeof cn / sizeof cn[0]; i++) {
    TsnV a[2] = { tsn2_num(cc[i][0]), tsn2_num(cc[i][1]) };
    tsn2_defv(co, cn[i], tsn2_new_arr(2, a), 0);
  }
  for (size_t i = 0; i < sizeof an / sizeof an[0]; i++) tsn2_defv(co, an[i][0], tsn2_getc(tsn2_insp_colors, an[i][1]), TSN2_A_NOENUM);
  TsnObj2 *so = tsn2_obj_alloc(tsn2_hc_newroot(16, TSN2_K_PLAIN, NULL));
  tsn2_insp_styles = tsn2_ov(so);
  for (size_t i = 0; i < sizeof sn / sizeof sn[0]; i++) tsn2_defv(so, sn[i][0], tsn2_cstr(sn[i][1]), 0);
}
// stylizeWithColor(text, style): `\x1b[<open>m` text `\x1b[<close>m` when styles[style] names an entry of colors; else
// the text as it is (also when ctx.colors is off)
TSN2_FN void tsn2_styl(TsnICtx2 *c, TsnSB2 *out, const char *style, const TsnSB2 *text) {
  if (c->colors) {
    tsn2_insp_tables();
    TsnV st = tsn2_getc(tsn2_insp_styles, style);
    if (st != TSN2_UNDEF && !tsn2_pend) {
      TsnV col = tsn2_get_elem(tsn2_insp_colors, st);
      if (col != TSN2_UNDEF && !tsn2_pend) {
        TsnV o = tsn2_get_elem(col, tsn2_num(0)), e = tsn2_get_elem(col, tsn2_num(1));
        tsn2_sb_cs(out, "\x1b["); tsn2_sb_str(out, tsn2_tostr_s(o)); tsn2_sb_unit(out, 'm');
        tsn2_sb_sb(out, text);
        tsn2_sb_cs(out, "\x1b["); tsn2_sb_str(out, tsn2_tostr_s(e)); tsn2_sb_unit(out, 'm');
        return;
      }
    }
    tsn2_pend = false;
  }
  tsn2_sb_sb(out, text);
}
TSN2_FN void tsn2_styl_cs(TsnICtx2 *c, TsnSB2 *out, const char *style, const char *text) {
  if (!c->colors) { tsn2_sb_cs(out, text); return; }
  TsnSB2 t = {0}; tsn2_sb_cs(&t, text); tsn2_styl(c, out, style, &t); free(t.u);
}
// the text's length without ANSI escape sequences (Node's removeColors / stripVTControlCharacters for ctx.colors)
TSN2_FN bool tsn2_ansi_at(const TsnSB2 *b, size_t i, size_t *end) {
  if (tsn2_sb_at(b, i) != 0x1b || i + 1 >= b->n || tsn2_sb_at(b, i + 1) != '[') return false;
  size_t j = i + 2; while (j < b->n && !(tsn2_sb_at(b, j) >= 0x40 && tsn2_sb_at(b, j) <= 0x7e)) j++;
  if (j >= b->n) return false;
  *end = j + 1; return true;
}
TSN2_FN size_t tsn2_len_nocolor(const TsnICtx2 *c, const TsnSB2 *b) {
  if (!c->colors) return b->n;
  size_t n = 0, e;
  for (size_t i = 0; i < b->n; ) { if (tsn2_ansi_at(b, i, &e)) { i = e; continue; } n++; i++; }
  return n;
}

// ---- strEscape ----
TSN2_FN const char *tsn2_meta(uint16_t c, char *tmp) {
  switch (c) { case 8: return "\\b"; case 9: return "\\t"; case 10: return "\\n"; case 12: return "\\f"; case 13: return "\\r"; case 39: return "\\'"; case 92: return "\\\\"; }
  snprintf(tmp, 8, "\\x%02X", c); return tmp;
}
TSN2_FN void tsn2_str_escape(TsnSB2 *b, TsnStr2 *s0) {
  TsnStr2 *s = tsn2_flat(s0);
  int quote = '\'';
  if (tsn2_str_find(s, tsn2_iname("'"), 0) >= 0) {
    if (tsn2_str_find(s, tsn2_iname("\""), 0) < 0) quote = '"';
    else if (tsn2_str_find(s, tsn2_iname("`"), 0) < 0 && tsn2_str_find(s, tsn2_iname("${"), 0) < 0) quote = '`';
  }
  tsn2_sb_unit(b, (uint16_t)quote);
  char tmp[8];
  for (uint32_t i = 0; i < s->len; i++) {
    uint16_t p = tsn2_cu(s, i);
    if ((p == '\'' && quote == '\'') || p == 92 || p < 32 || (p > 126 && p < 160)) { tsn2_sb_cs(b, tsn2_meta(p, tmp)); continue; }
    if (p >= 0xD800 && p <= 0xDFFF) {
      if (p <= 0xDBFF && i + 1 < s->len && tsn2_cu(s, i + 1) >= 0xDC00 && tsn2_cu(s, i + 1) <= 0xDFFF) { tsn2_sb_unit(b, p); tsn2_sb_unit(b, tsn2_cu(s, ++i)); continue; }
      char e[12]; snprintf(e, sizeof e, "\\u%x", p); tsn2_sb_cs(b, e); continue;
    }
    tsn2_sb_unit(b, p);
  }
  tsn2_sb_unit(b, (uint16_t)quote);
}
TSN2_FN bool tsn2_key_ident(TsnStr2 *k0) {
  TsnStr2 *k = tsn2_flat(k0);
  if (!k->len) return false;
  for (uint32_t i = 0; i < k->len; i++) {
    uint16_t c = tsn2_cu(k, i);
    if (!((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '_' || (i && c >= '0' && c <= '9'))) return false;
  }
  return true;
}
// formatPrimitive
TSN2_FN void tsn2_fmt_prim(TsnICtx2 *c, TsnSB2 *b, TsnV v) {
  if (tsn2_isstr(v)) {
    TsnStr2 *s = tsn2_flat(tsn2_s(v)); uint32_t rem = 0;
    if (s->len > 10000) { rem = s->len - 10000; s = tsn2_str_sub(s, 0, 10000); }
    if (s->len > 16 && (int)s->len > tsn2_brk(c) - c->indent - 4) {
      // split after each newline into quoted pieces joined by " +\n"
      uint32_t st = 0; bool first = true;
      for (uint32_t i = 0; i <= s->len; i++) {
        if (i == s->len || tsn2_cu(s, i) == '\n') {
          uint32_t e = i < s->len ? i + 1 : i;
          if (e == st && !first) break;
          if (!first) { tsn2_sb_cs(b, " +\n"); tsn2_sb_spaces(b, c->indent + 2); }
          if (c->colors) { TsnSB2 q = {0}; tsn2_str_escape(&q, tsn2_str_sub(s, st, e)); tsn2_styl(c, b, "string", &q); free(q.u); }
          else tsn2_str_escape(b, tsn2_str_sub(s, st, e));
          first = false; st = e;
          if (i == s->len) break;
        }
      }
    } else if (c->colors) { TsnSB2 q = {0}; tsn2_str_escape(&q, s); tsn2_styl(c, b, "string", &q); free(q.u); }
    else tsn2_str_escape(b, s);
    if (rem) { char t[64]; snprintf(t, sizeof t, "... %u more character%s", rem, rem > 1 ? "s" : ""); tsn2_sb_cs(b, t); }
    return;
  }
  if (c->colors) {
    TsnSB2 t = {0}; const char *style;
    if (tsn2_isnum(v)) { style = "number"; if (tsn2_d(v) == 0 && signbit(tsn2_d(v))) tsn2_sb_cs(&t, "-0"); else tsn2_sb_str(&t, tsn2_tostr_s(v)); }
    else if (tsn2_issym(v)) { style = "symbol"; tsn2_sb_str(&t, tsn2_sym_text(tsn2_sym(v))); }
    else if (tsn2_isbig(v)) { style = "bigint"; tsn2_sb_str(&t, tsn2_tostr_s(v)); tsn2_sb_unit(&t, 'n'); }
    else { style = v == TSN2_NULL ? "null" : v == TSN2_UNDEF ? "undefined" : "boolean"; tsn2_sb_str(&t, tsn2_tostr_s(v)); }
    tsn2_styl(c, b, style, &t); free(t.u);
    return;
  }
  if (tsn2_isnum(v) && tsn2_d(v) == 0 && signbit(tsn2_d(v))) { tsn2_sb_cs(b, "-0"); return; }
  if (tsn2_issym(v)) { tsn2_sb_str(b, tsn2_sym_text(tsn2_sym(v))); return; }
  if (tsn2_isbig(v)) { tsn2_sb_str(b, tsn2_tostr_s(v)); tsn2_sb_unit(b, 'n'); return; }
  tsn2_sb_str(b, tsn2_tostr_s(v));
}

// ---- constructor name (getConstructorName): NULL = null prototype ----
TSN2_FN const char *tsn2_insp_ctor(TsnObj2 *o) {
  const char *n = tsn2_ctor_name(o);   // tsn2_class.h: getConstructorName
  return n ? n : o->hc->proto ? "Object" : NULL;
}
// getPrefix(constructor, tag, fallback, size) — no Symbol.toStringTag tags besides the built-in ones equal to the name
TSN2_FN void tsn2_prefix(TsnSB2 *b, const char *ctor, const char *fallback, const char *size) {
  if (!ctor) { tsn2_sb_unit(b, '['); tsn2_sb_cs(b, fallback); tsn2_sb_cs(b, size); tsn2_sb_cs(b, ": null prototype] "); return; }
  tsn2_sb_utf8(b, ctor); tsn2_sb_cs(b, size); tsn2_sb_unit(b, ' ');
}
// an ordinary object's tag (Node's formatRaw): a non-empty string @@toStringTag that is not an own enumerable property
// (own at all with showHidden: it would print twice) and differs from the constructor name (getPrefix); "[tag] " is
// appended to the prefix
TSN2_FNS void tsn2_prefix_tag(TsnSB2 *b, TsnICtx2 *c, TsnObj2 *o, const char *ctor) {
  static TsnStr2 *k_tag;
  if (!k_tag) k_tag = tsn2_sym(tsn2_getc(tsn2_getc(tsn2_ov(tsn2_global), "Symbol"), "toStringTag"));
  int ix = tsn2_hc_find(o->hc, k_tag);
  if (ix >= 0 && (c->show_hidden || !(tsn2_hc_attr(o->hc, ix) & TSN2_A_NOENUM))) return;
  TsnV tag = tsn2_getk(tsn2_ov(o), k_tag);
  if (tsn2_pend || !tsn2_isstr(tag) || !tsn2_s(tag)->len) return;
  char *t = tsn2_str_cstr(tsn2_s(tag)), *dot = strrchr(t, '.');
  if (ctor && dot && dot > t && !strcmp(dot + 1, ctor)) {   // "WebAssembly.Module" of a Module: the tag in place of the name just written
    b->n -= strlen(ctor) + 1;
    tsn2_sb_str(b, tsn2_s(tag)); tsn2_sb_unit(b, ' ');
  } else if (strcmp(t, ctor ? ctor : "Object")) { tsn2_sb_unit(b, '['); tsn2_sb_str(b, tsn2_s(tag)); tsn2_sb_cs(b, "] "); }
  free(t);
}

// ---- getStringWidth: Node's column widths (ICU East Asian width, zero-width marks / format / control characters, emoji
// presentation) per code point, from the generated table rt/tsn2_width.h; widths add up over the code points (Node
// normalizes the text to NFC first: the table already holds each code point's own normalization) ----
#include "tsn2_width.h"
TSN2_FN size_t tsn2_width_c(const TsnSB2 *b, bool colors) {
  size_t w = 0, e;
  for (size_t i = 0; i < b->n; i++) {
    if (colors && tsn2_ansi_at(b, i, &e)) { i = e - 1; continue; }
    uint32_t c = tsn2_sb_at(b, i);
    if (c < 0x7F) { w += c >= 0x20; continue; }
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < b->n && tsn2_sb_at(b, i + 1) >= 0xDC00 && tsn2_sb_at(b, i + 1) <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (tsn2_sb_at(b, i + 1) - 0xDC00); i++; }
    size_t lo = 0, hi = sizeof tsn2_width_ranges / sizeof tsn2_width_ranges[0];
    while (lo < hi) { size_t mid = (lo + hi) / 2; if (tsn2_width_ranges[mid][1] < c) lo = mid + 1; else hi = mid; }
    w += lo < sizeof tsn2_width_ranges / sizeof tsn2_width_ranges[0] && tsn2_width_ranges[lo][0] <= c ? tsn2_width_ranges[lo][2] : 1;
  }
  return w;
}
TSN2_FN size_t tsn2_width(const TsnSB2 *b) { return tsn2_width_c(b, false); }

// ---- reduceToSingleString / groupArrayElements ----
TSN2_FN void tsn2_group(TsnICtx2 *c, TsnEnts2 *out, TsnArr2 *value, uint32_t nvalue_checked) {
  uint32_t total = 0, maxlen = 0, olen = out->n;
  bool more = olen > 0 && value && value->len > 100 && olen == 101;   // "... n more items" is not grouped
  if (more) olen--;
  size_t *dl = (size_t *)malloc(sizeof(size_t) * (out->n + 1));
  for (uint32_t i = 0; i < olen; i++) { dl[i] = tsn2_width_c(&out->e[i], c->colors); total += (uint32_t)dl[i] + 2; if (dl[i] > maxlen) maxlen = (uint32_t)dl[i]; }
  uint32_t amax = maxlen + 2;
  if (amax * 3 + (uint32_t)c->indent < (uint32_t)tsn2_brk(c) && ((double)total / amax > 5 || maxlen <= 6)) {
    double bias = sqrt((double)amax - (double)total / out->n);
    double bmax = fmax((double)amax - 3 - bias, 1);
    double cols = fmin(fmin(round(sqrt(2.5 * bmax * olen) / bmax), floor(((double)tsn2_brk(c) - c->indent) / amax)), fmin(3 * 4, 15));
    if (cols > 1) {
      uint32_t nc = (uint32_t)cols;
      size_t *mll = (size_t *)malloc(sizeof(size_t) * nc);
      for (uint32_t i = 0; i < nc; i++) { size_t ll = 0; for (uint32_t j = i; j < olen; j += nc) if (dl[j] > ll) ll = dl[j]; mll[i] = ll + 2; }
      bool pad_start = value != NULL;
      if (value) for (uint32_t i = 0; i < nvalue_checked && i < value->len; i++) if (tsn2_arr_get(value, i) == TSN2_HOLE || !(tsn2_isnum(tsn2_arr_get(value, i)) || tsn2_isbig(tsn2_arr_get(value, i)))) { pad_start = false; break; }
      TsnEnts2 tmp = {0};
      for (uint32_t i = 0; i < olen; i += nc) {
        uint32_t mx = i + nc < olen ? i + nc : olen, j = i;
        TsnSB2 *line = tsn2_ent_new(&tmp);
        for (; j < mx - 1; j++) {
          size_t padding = mll[j - i] + out->e[j].n - dl[j], w = out->e[j].n + 2;
          if (pad_start) tsn2_sb_spaces(line, (int)(padding > w ? padding - w : 0));
          tsn2_sb_sb(line, &out->e[j]); tsn2_sb_cs(line, ", ");
          if (!pad_start) tsn2_sb_spaces(line, (int)(padding > w ? padding - w : 0));
        }
        if (pad_start) { size_t padding = mll[j - i] + out->e[j].n - dl[j] - 2; if (padding > out->e[j].n) tsn2_sb_spaces(line, (int)(padding - out->e[j].n)); }
        tsn2_sb_sb(line, &out->e[j]);
      }
      if (more) { TsnSB2 *l = tsn2_ent_new(&tmp); tsn2_sb_sb(l, &out->e[olen]); }
      tsn2_ents_free(out); *out = tmp;
      free(mll);
    }
  }
  free(dl);
}
TSN2_FN void tsn2_reduce(TsnICtx2 *c, TsnSB2 *res, TsnEnts2 *out, TsnSB2 *base, TsnSB2 *brace0, const char *brace1, bool arr_extras, int rt, TsnArr2 *value) {
  uint32_t entries = out->n;
  int cp = tsn2_compact(c);   // compact: false (-1) always puts each entry on its own line
  if (cp >= 1 && arr_extras && entries > 6) tsn2_group(c, out, value, entries);
  if (cp >= 1 && c->cur_depth - rt < cp && entries == out->n) {
    size_t start = out->n + (size_t)c->indent + brace0->n + base->n + 10;
    size_t total = out->n + start; bool ok = total + out->n <= (size_t)tsn2_brk(c);
    for (uint32_t i = 0; ok && i < out->n; i++) { total += tsn2_len_nocolor(c, &out->e[i]); if (total > (size_t)tsn2_brk(c)) ok = false; }
    if (ok && base->n && tsn2_sb_has(base, '\n')) ok = false;
    if (ok) {
      bool nl = false; for (uint32_t i = 0; i < out->n && !nl; i++) nl = tsn2_sb_has(&out->e[i], '\n');
      if (!nl) {
        if (base->n) { tsn2_sb_sb(res, base); tsn2_sb_unit(res, ' '); }
        tsn2_sb_sb(res, brace0); tsn2_sb_unit(res, ' ');
        for (uint32_t i = 0; i < out->n; i++) { if (i) tsn2_sb_cs(res, ", "); tsn2_sb_sb(res, &out->e[i]); }
        tsn2_sb_unit(res, ' '); tsn2_sb_cs(res, brace1);
        return;
      }
    }
  }
  if (base->n) { tsn2_sb_sb(res, base); tsn2_sb_unit(res, ' '); }
  tsn2_sb_sb(res, brace0);
  for (uint32_t i = 0; i < out->n; i++) {
    if (i) tsn2_sb_unit(res, ',');
    tsn2_sb_unit(res, '\n'); tsn2_sb_spaces(res, c->indent + 2);
    tsn2_sb_sb(res, &out->e[i]);
  }
  tsn2_sb_unit(res, '\n'); tsn2_sb_spaces(res, c->indent); tsn2_sb_cs(res, brace1);
}

// formatProperty for an own key (kObjectType): `name: value`, `[name]: value` when not enumerable
TSN2_FN void tsn2_fmt_prop(TsnICtx2 *c, TsnSB2 *e, TsnStr2 *k, TsnV v, bool enumerable, int rt, const char *label) {
  if (tsn2_key_symbol(k)) {   // Node 24: Symbol(a): v
    if (!enumerable) tsn2_sb_unit(e, '[');
    TsnSB2 t = {0}; tsn2_sb_str(&t, tsn2_sym_text(k)); tsn2_styl(c, e, "symbol", &t); free(t.u);
    if (!enumerable) tsn2_sb_unit(e, ']');
  }
  else if (!enumerable) { tsn2_sb_unit(e, '['); TsnSB2 q = {0}; tsn2_str_escape(&q, k); tsn2_sb_part(e, &q, 1, q.n - 2); free(q.u); tsn2_sb_unit(e, ']'); }
  else if (tsn2_str_is(k, "__proto__")) tsn2_sb_cs(e, "['__proto__']");
  else if (tsn2_key_ident(k)) { TsnSB2 t = {0}; tsn2_sb_str(&t, k); tsn2_styl(c, e, "name", &t); free(t.u); }
  else { TsnSB2 t = {0}; tsn2_str_escape(&t, k); tsn2_styl(c, e, "string", &t); free(t.u); }
  tsn2_sb_cs(e, ": ");
  if (label) { tsn2_styl_cs(c, e, "special", label); return; }   // accessors are not called: [Getter] / [Setter] / [Getter/Setter]
  c->indent += 2; tsn2_fmt_value(c, e, v, rt); c->indent -= 2;
}

// ---- formatError ----
TSN2_FN int64_t tsn2_sb_find(const TsnSB2 *b, TsnStr2 *n0, int64_t from) {
  TsnStr2 *n = tsn2_flat(n0);
  if (from < 0) from = 0;
  for (size_t i = (size_t)from; i + n->len <= b->n; i++) {
    uint32_t j = 0; while (j < n->len && tsn2_sb_at(b, i + j) == tsn2_cu(n, j)) j++;
    if (j == n->len) return (int64_t)i;
  }
  return -1;
}
TSN2_FNS void tsn2_fmt_error(TsnICtx2 *c, TsnSB2 *base, TsnObj2 *o, const char *ctor, TsnStr2 ***keys, uint32_t *nk, bool **en) {
  TsnV ov = tsn2_ov(o);
  TsnV nv = tsn2_getk(ov, tsn2_k_name);
  TsnStr2 *name = nv == TSN2_UNDEF || nv == TSN2_NULL ? tsn2_iname("Error") : tsn2_tostr_s(nv);
  TsnV sv = tsn2_getk(ov, tsn2_k_stack);
  TsnSB2 st = {0};
  if (tsn2_truthy(sv)) tsn2_sb_str(&st, tsn2_tostr_s(sv)); else tsn2_sb_str(&st, tsn2_err_tostring(ov));
  // removeDuplicateErrorKeys
  if (!c->show_hidden) {
    static const char *dn[] = { "name", "message", "stack" };
    for (int d = 0; d < 3; d++) for (uint32_t i = 0; i < *nk; i++) if (tsn2_str_is((*keys)[i], dn[d])) {
      TsnV x = tsn2_getk(ov, (*keys)[i]);
      if (!tsn2_isstr(x) || tsn2_sb_find(&st, tsn2_s(x), 0) >= 0) { memmove(*keys + i, *keys + i + 1, sizeof(TsnStr2 *) * (*nk - i - 1)); memmove(*en + i, *en + i + 1, sizeof(bool) * (*nk - i - 1)); (*nk)--; }
      break;
    }
  }
  if (tsn2_has_prop(ov, tsn2_k_cause)) {
    bool has = false; for (uint32_t i = 0; i < *nk; i++) if ((*keys)[i] == tsn2_k_cause) has = true;
    if (!has) { (*keys)[*nk] = tsn2_k_cause; int j = tsn2_hc_find(o->hc, tsn2_k_cause); (*en)[*nk] = j < 0 || !(tsn2_hc_attr(o->hc, (uint32_t)j) & TSN2_A_NOENUM); (*nk)++; }
  }
  // improveStack
  TsnStr2 *nf = tsn2_flat(name); size_t len = nf->len;
  bool ends_err = len >= 5 && tsn2_str_match_at(nf, tsn2_iname("Error"), (uint32_t)len - 5);
  bool starts = st.n >= len; for (size_t i = 0; starts && i < len; i++) if (tsn2_sb_at(&st, i) != tsn2_cu(nf, (uint32_t)i)) starts = false;
  if (!ctor) { tsn2_unsup("inspecting an Error with a null prototype"); return; }
  if (ends_err && starts && (st.n == len || tsn2_sb_at(&st, len) == ':' || tsn2_sb_at(&st, len) == '\n')) {
    TsnStr2 *prefix = tsn2_str_utf8(ctor, strlen(ctor));
    if (!tsn2_str_eq(prefix, nf)) {
      TsnSB2 ns = {0};
      if (tsn2_str_find(prefix, nf, 0) >= 0) { tsn2_sb_str(&ns, prefix); tsn2_sb_part(&ns, &st, len, st.n - len); }
      else { tsn2_sb_str(&ns, prefix); tsn2_sb_cs(&ns, " ["); tsn2_sb_str(&ns, nf); tsn2_sb_unit(&ns, ']'); tsn2_sb_part(&ns, &st, len, st.n - len); }
      free(st.u); st = ns;
    }
  }
  TsnV mv = tsn2_getk(ov, tsn2_k_message);
  int64_t pos = -1;
  if (tsn2_truthy(mv) && tsn2_isstr(mv)) { pos = tsn2_sb_find(&st, tsn2_s(mv), 0); if (pos == 0) pos = -1; }
  else if (tsn2_truthy(mv)) { tsn2_unsup("inspecting an Error whose message is not a string"); return; }
  if (pos != -1) pos += tsn2_s(mv)->len;
  // a stack with frames prints as it is; a frameless one in brackets
  bool framed = tsn2_sb_find(&st, tsn2_iname("\n    at"), pos) >= 0;
  if (!framed) tsn2_sb_unit(base, '[');
  for (size_t i = 0; i < st.n; i++) { tsn2_sb_unit(base, tsn2_sb_at(&st, i)); if (tsn2_sb_at(&st, i) == '\n' && c->indent) tsn2_sb_spaces(base, c->indent); }
  if (!framed) tsn2_sb_unit(base, ']');
  free(st.u);
}

// ---- formatRaw ----
TSN2_FN void tsn2_fn_base(TsnSB2 *b, TsnObj2 *o, const char *ctor) {
  TsnFn2 *f = (TsnFn2 *)o;
  if (f->flags & TSN2_FN_CLASS) {
    const char *nm = tsn2_fn_shown_name(o);
    tsn2_sb_cs(b, "[class "); if (nm && *nm) tsn2_sb_utf8(b, nm); else tsn2_sb_cs(b, "(anonymous)");
    TsnObj2 *sup = o->hc->proto;
    nm = sup && sup->hc->kind == TSN2_K_FUNC ? tsn2_fn_shown_name(sup) : NULL;
    if (nm && *nm) { tsn2_sb_cs(b, " extends "); tsn2_sb_utf8(b, nm); }
    tsn2_sb_unit(b, ']');
    return;
  }
  // Node's getFunctionBase: the type by the function's kind, then the constructor's name when it is another
  const char *type = f->flags & TSN2_FN_AGEN ? "AsyncGeneratorFunction" : f->flags & TSN2_FN_GEN ? "GeneratorFunction" : f->flags & TSN2_FN_ASYNC ? "AsyncFunction" : "Function";
  tsn2_sb_unit(b, '['); tsn2_sb_cs(b, type);
  if (!ctor) tsn2_sb_cs(b, " (null prototype)");
  const char *nm = tsn2_fn_shown_name(o);
  if (nm && *nm) { tsn2_sb_cs(b, ": "); tsn2_sb_utf8(b, nm); } else tsn2_sb_cs(b, " (anonymous)");
  tsn2_sb_unit(b, ']');
  if (ctor && strcmp(ctor, type)) { tsn2_sb_unit(b, ' '); tsn2_sb_utf8(b, ctor); }
}
TSN2_FN void tsn2_bytes_inspect(TsnICtx2 *c, TsnSB2 *res, TsnObj2 *o, int rt, uint32_t nk);  // tsn2_bytes.h
// k is a canonical array index below n ("0" .. "n-1")
TSN2_FN bool tsn2_key_index_below(TsnStr2 *k, uint32_t n) {
  if (tsn2_key_symbol(k)) return false;
  TsnStr2 *f = tsn2_flat(k);
  if (f->len == 0 || f->len > 10 || (f->len > 1 && tsn2_cu(f, 0) == '0')) return false;
  uint64_t x = 0;
  for (uint32_t i = 0; i < f->len; i++) { uint16_t ch = tsn2_cu(f, i); if (ch < '0' || ch > '9') return false; x = x * 10 + (ch - '0'); }
  return x < n;
}
TSN2_FN void tsn2_fmt_raw(TsnICtx2 *c, TsnSB2 *res, TsnObj2 *o, int rt) {
  uint32_t kind = o->hc->kind;
  if (kind == TSN2_K_COLLITER) { tsn2_unsup("inspecting a Map / Set iterator"); return; }
  const char *ctor = tsn2_insp_ctor(o);
  // keys: own (enumerable unless showHidden) string keys in property order; arrays: the non-index ones (+ length)
  uint32_t nk0; uint32_t *ord = kind == TSN2_K_MODNS ? tsn2_modns_order(o, &nk0) : tsn2_own_order(o, !c->show_hidden, &nk0);
  uint32_t nmax = o->hc->nkeys + (kind == TSN2_K_MODNS ? nk0 : 0) + 3;
  TsnStr2 **keys = (TsnStr2 **)malloc(sizeof(TsnStr2 *) * nmax); bool *en = (bool *)malloc(sizeof(bool) * nmax); uint32_t nk = 0;
  if (kind == TSN2_K_ARRAY && c->show_hidden) { keys[nk] = tsn2_k_length; en[nk++] = false; }
  if (kind == TSN2_K_MODNS) for (uint32_t i = 0; i < nk0; i++) { keys[nk] = tsn2_key(tsn2_arr_get(tsn2_modns_keys_arr(o), i)); en[nk++] = true; }
  else for (uint32_t i = 0; i < nk0; i++) { keys[nk] = o->hc->keys[ord[i]]; en[nk++] = !(tsn2_hc_attr(o->hc, ord[i]) & TSN2_A_NOENUM); }
  free(ord);
  // then the symbol keys (enumerable ones unless showHidden), in insertion order
  for (uint32_t i = 0; i < o->hc->nkeys; i++) {
    if (!tsn2_key_symbol(o->hc->keys[i])) continue;
    bool e1 = !(tsn2_hc_attr(o->hc, i) & TSN2_A_NOENUM);
    if (!e1 && !c->show_hidden) continue;
    keys[nk] = o->hc->keys[i]; en[nk++] = e1;
  }
  if (c->show_hidden && (kind == TSN2_K_FUNC || kind == TSN2_K_ERROR)) { tsn2_unsup("util.format %o of functions / errors (hidden properties)"); return; }
  if (c->show_hidden && ctor && kind == TSN2_K_PLAIN && strcmp(ctor, "Object")) { tsn2_unsup("util.format %o of class instances (prototype properties)"); return; }
  TsnSB2 base = {0}, brace0 = {0}; const char *brace1 = "}"; bool arr_extras = false;
  char size[24] = "";
  TsnArr2 *arr = kind == TSN2_K_ARRAY ? (TsnArr2 *)o : NULL;
  int which = 0;   // 1 array, 2 set, 3 map
  if (kind == TSN2_K_ABUF || kind == TSN2_K_BYTES) { tsn2_bytes_inspect(c, res, o, rt, nk); goto done; }
#ifdef TSN2_HAVE_REGEX
  if (kind == 14 /* TSN2_K_REGEXP */) {   // Node: /source/flags
    if (nk) { tsn2_unsup("inspecting a RegExp with own properties"); return; }
    if (c->colors) { TsnSB2 t = {0}; tsn2_regexp_inspect(&t, o); tsn2_styl(c, res, "regexp", &t); free(t.u); }
    else tsn2_regexp_inspect(res, o);
    goto done;
  }
#endif
#ifdef TSN2_K_DATE
  if (kind == TSN2_K_DATE) {   // Node: the ISO string (or Invalid Date), no braces
    if (nk) { tsn2_unsup("inspecting a Date with own properties"); return; }
    if (c->colors) { TsnSB2 t = {0}; tsn2_date_inspect(&t, o); tsn2_styl(c, res, "date", &t); free(t.u); }
    else tsn2_date_inspect(res, o);
    goto done;
  }
#endif
  if (kind == TSN2_K_ARRAY) {
    which = 1;
    if (!ctor || strcmp(ctor, "Array")) { snprintf(size, sizeof size, "(%u)", arr->len); tsn2_prefix(&brace0, ctor, "Array", size); }
    tsn2_sb_unit(&brace0, '['); brace1 = "]"; arr_extras = true;
    if (arr->len == 0 && nk == 0) { tsn2_sb_sb(res, &brace0); tsn2_sb_unit(res, ']'); goto done; }
  } else if (kind == TSN2_K_SET || kind == TSN2_K_MAP) {
    which = kind == TSN2_K_SET ? 2 : 3;
    TsnColl2 *cl = (TsnColl2 *)o; snprintf(size, sizeof size, "(%u)", cl->live);
    tsn2_prefix(&brace0, ctor, which == 2 ? "Set" : "Map", size);
    if (cl->live == 0 && nk == 0) { tsn2_sb_sb(res, &brace0); tsn2_sb_cs(res, "{}"); goto done; }
    tsn2_sb_unit(&brace0, '{');
  } else if (kind == TSN2_K_WEAKREF) {   // Node 24 (showHidden off): the target is not shown
    tsn2_prefix(&brace0, ctor, "WeakRef", "");
    if (nk == 0) { tsn2_sb_sb(res, &brace0); tsn2_sb_cs(res, "{}"); goto done; }
    tsn2_sb_unit(&brace0, '{');
  } else if (kind == TSN2_K_WEAKMAP || kind == TSN2_K_WEAKSET) {
    which = 4;   // formatWeakCollection: the entries are not shown
    tsn2_prefix(&brace0, ctor, kind == TSN2_K_WEAKMAP ? "WeakMap" : "WeakSet", "");
    tsn2_sb_unit(&brace0, '{');
  } else if (kind == TSN2_K_PRIMW) {   // [Number: 3], [String: 'ab'] (a String wrapper's index keys are not listed)
    TsnV p = ((TsnPrimW2 *)o)->prim;
    if (tsn2_isstr(p)) {
      uint32_t len = tsn2_s(p)->len, w = 0;
      for (uint32_t i = 0; i < nk; i++) if (!tsn2_key_index_below(keys[i], len)) { keys[w] = keys[i]; en[w++] = en[i]; }
      nk = w;
    }
    const char *ty = tsn2_primw_type(p);
    tsn2_sb_unit(&base, '['); tsn2_sb_cs(&base, ty);
    if (!ctor) tsn2_sb_cs(&base, " (null prototype)");
    else if (strcmp(ctor, ty)) { tsn2_sb_cs(&base, " ("); tsn2_sb_utf8(&base, ctor); tsn2_sb_unit(&base, ')'); }
    { bool col = c->colors; c->colors = false; tsn2_sb_cs(&base, ": "); tsn2_fmt_value(c, &base, p, rt); tsn2_sb_unit(&base, ']'); c->colors = col; }
    if (nk == 0) {   // getBoxedBase: styled by the lower-cased type when there are no keys
      char lt[16]; size_t tl = strlen(ty); for (size_t q = 0; q <= tl && q < sizeof lt; q++) lt[q] = (char)tolower((unsigned char)ty[q]); lt[sizeof lt - 1] = 0;
      tsn2_styl(c, res, lt, &base); goto done;
    }
    tsn2_sb_unit(&brace0, '{');
  } else if (kind == TSN2_K_FUNC) {
    tsn2_fn_base(&base, o, ctor);
    if (nk == 0) { tsn2_styl(c, res, "special", &base); goto done; }
    tsn2_sb_unit(&brace0, '{');
  } else if (kind == TSN2_K_ERROR) {
    tsn2_fmt_error(c, &base, o, ctor, &keys, &nk, &en);
    if (nk == 0) { tsn2_sb_sb(res, &base); goto done; }
    tsn2_sb_unit(&brace0, '{');
  } else if (kind == 16 /* TSN2_K_ARGS */) {   // [Arguments] { '0': 1 }
    tsn2_sb_cs(&brace0, "[Arguments] ");
    if (nk == 0) { tsn2_sb_sb(res, &brace0); tsn2_sb_cs(res, "{}"); goto done; }
    tsn2_sb_unit(&brace0, '{');
  } else if (kind == TSN2_K_MODNS) {   // [Module: null prototype] { ... }
    if (c->show_hidden) { tsn2_unsup("util.format %o of a module namespace object (Symbol.toStringTag)"); return; }
    tsn2_prefix(&brace0, NULL, "Module", "");
    if (nk == 0) { tsn2_sb_sb(res, &brace0); tsn2_sb_cs(res, "{}"); goto done; }
    tsn2_sb_unit(&brace0, '{');
  } else if (ctor && !strcmp(ctor, "Object")) {
    TsnSB2 tg = {0}; tsn2_prefix_tag(&tg, c, o, NULL);   // `Object [Atomics] {}`
    if (tg.n) { tsn2_sb_cs(&brace0, "Object "); tsn2_sb_sb(&brace0, &tg); }
    free(tg.u);
    if (nk == 0) { tsn2_sb_sb(res, &brace0); tsn2_sb_cs(res, "{}"); goto done; }
    tsn2_sb_unit(&brace0, '{');
  } else {
    tsn2_prefix(&brace0, ctor, "Object", "");
    tsn2_prefix_tag(&brace0, c, o, ctor);
    if (nk == 0) { tsn2_sb_sb(res, &brace0); tsn2_sb_cs(res, "{}"); goto done; }
    tsn2_sb_unit(&brace0, '{');
  }
  if (rt > c->depth) {
    TsnSB2 t = {0};
    tsn2_sb_unit(&t, '[');
    if (which == 1) tsn2_sb_cs(&t, ctor ? ctor : "Array");
    else if (which == 2 || which == 3) { if (ctor) tsn2_sb_utf8(&t, ctor); else tsn2_sb_cs(&t, which == 2 ? "Set" : "Map"); }
    else if (!ctor) tsn2_sb_cs(&t, kind == TSN2_K_MODNS ? "Module: null prototype" : "Object: null prototype");
    else tsn2_sb_utf8(&t, ctor);
    tsn2_sb_unit(&t, ']');
    tsn2_styl(c, res, "special", &t); free(t.u);
    goto done;
  }
  rt++;
  if (c->nseen == c->capseen) { c->capseen = c->capseen ? c->capseen * 2 : 16; c->seen = (TsnObj2 **)realloc(c->seen, sizeof(TsnObj2 *) * c->capseen); }
  c->seen[c->nseen++] = o;
  c->cur_depth = rt;
  TsnEnts2 out = {0};
  if (which == 1) {
    // formatArray; at the first hole, formatSpecialArray (a run of holes is one "<n empty items>" entry)
    uint32_t n = arr->len < 100 ? arr->len : 100, i = 0;
    char t[64];
    c->indent += 2;
    while (i < n && tsn2_arr_get(arr, i) != TSN2_HOLE) { tsn2_fmt_value(c, tsn2_ent_new(&out), tsn2_arr_get(arr, i), rt); i++; }
    if (i < n) {
      uint32_t idx = i;
      while (out.n < n) {
        uint32_t j = idx; while (j < arr->len && tsn2_arr_get(arr, j) == TSN2_HOLE) j++;
        if (j >= arr->len) break;   // no more own index keys
        if (j != idx) {
          snprintf(t, sizeof t, "<%u empty item%s>", j - idx, j - idx > 1 ? "s" : ""); tsn2_styl_cs(c, tsn2_ent_new(&out), "undefined", t);
          idx = j;
          if (out.n == n) break;
        }
        tsn2_fmt_value(c, tsn2_ent_new(&out), tsn2_arr_get(arr, idx), rt);
        idx++;
      }
      uint32_t rem = arr->len - idx;
      if (out.n != n) { if (rem > 0) { snprintf(t, sizeof t, "<%u empty item%s>", rem, rem > 1 ? "s" : ""); tsn2_styl_cs(c, tsn2_ent_new(&out), "undefined", t); } }
      else if (rem > 0) { snprintf(t, sizeof t, "... %u more item%s", rem, rem > 1 ? "s" : ""); tsn2_sb_cs(tsn2_ent_new(&out), t); }
    } else if (arr->len > 100) { uint32_t r = arr->len - 100; snprintf(t, sizeof t, "... %u more item%s", r, r > 1 ? "s" : ""); tsn2_sb_cs(tsn2_ent_new(&out), t); }
    c->indent -= 2;
  } else if (which == 2 || which == 3) {
    TsnColl2 *cl = (TsnColl2 *)o; uint32_t shown = 0;
    c->indent += 2;
    for (uint32_t e = 0; e < cl->used && shown < 100; e++) {
      if (TSN2_CK(cl, e) == TSN2_DELETED) continue;
      TsnSB2 *x = tsn2_ent_new(&out);
      tsn2_fmt_value(c, x, TSN2_CK(cl, e), rt);
      if (which == 3) { tsn2_sb_cs(x, " => "); tsn2_fmt_value(c, x, TSN2_CV(cl, e), rt); }
      shown++;
    }
    c->indent -= 2;
    if (cl->live > 100) { char t[64]; uint32_t r = cl->live - 100; snprintf(t, sizeof t, "... %u more item%s", r, r > 1 ? "s" : ""); tsn2_sb_cs(tsn2_ent_new(&out), t); }
  } else if (which == 4) tsn2_styl_cs(c, tsn2_ent_new(&out), "special", "<items unknown>");
  for (uint32_t i = 0; i < nk; i++) {
    int j = tsn2_hc_find(o->hc, keys[i]);
    if (j >= 0 && (tsn2_hc_attr(o->hc, (uint32_t)j) & TSN2_A_ACC) && !tsn2_is_mapped_arg(o, *tsn2_slot(o, (uint32_t)j))) {
      TsnAcc2 *ac = tsn2_acc(*tsn2_slot(o, (uint32_t)j));
      tsn2_fmt_prop(c, tsn2_ent_new(&out), keys[i], TSN2_UNDEF, en[i], rt, ac->get != TSN2_UNDEF ? (ac->set != TSN2_UNDEF ? "[Getter/Setter]" : "[Getter]") : "[Setter]");
      continue;
    }
    TsnV v = keys[i] == tsn2_k_length && arr ? tsn2_num(arr->len) : tsn2_getk(tsn2_ov(o), keys[i]);
    tsn2_fmt_prop(c, tsn2_ent_new(&out), keys[i], v, en[i], rt, NULL);
  }
  for (uint32_t i = 0; i < c->ncirc; i++) if (c->circ[i] == o) {
    TsnSB2 nb = {0}; char t[32]; snprintf(t, sizeof t, "<ref *%u>", i + 1); tsn2_styl_cs(c, &nb, "special", t);
    if (base.n) { tsn2_sb_unit(&nb, ' '); tsn2_sb_sb(&nb, &base); }
    free(base.u); base = nb;
    break;
  }
  c->nseen--;
  tsn2_reduce(c, res, &out, &base, &brace0, brace1, arr_extras, rt, arr);
  tsn2_ents_free(&out);
done:
  free(keys); free(en); free(base.u); free(brace0.u);
}
// ---- [util.inspect.custom] (Node's formatValue): value[inspect.custom](depth, getUserOptions(ctx), inspect) called with
// this = the value (the Proxy itself for a Proxy); a result other than the value replaces it: a string is used as is (its
// newlines indented to the current level), anything else is formatted in its place ----
TSN2_VAR TsnV tsn2_insp_fns[3];   // stylizeNoColor, stylizeWithColor, the inspect function given to custom inspectors
TSN2_VAR TsnV tsn2_insp_user_fn;  // util.inspect once node:util is loaded (__tsn2_set_inspect_fn)
TSN2_FN TsnStr2 *tsn2_insp_custom_key(void) {
  static TsnStr2 *k;
  if (!k) { TsnV n = tsn2_cstr("nodejs.util.inspect.custom"); k = tsn2_sym(tsn2_symbol_for(NULL, TSN2_UNDEF, 1, &n)); }
  return k;
}
TSN2_NATIVE(tsn2_stylize_no_color) { TSN2_UNUSED; return argc > 0 ? argv[0] : TSN2_UNDEF; }
TSN2_NATIVE(tsn2_stylize_with_color) {
  TSN2_UNUSED;
  TsnStr2 *str = tsn2_tostr_s(argc > 0 ? argv[0] : TSN2_UNDEF);
  TsnV st = argc > 1 ? argv[1] : TSN2_UNDEF;
  if (!tsn2_isstr(st)) return tsn2_sv(str);
  char style[64]; TsnStr2 *ss = tsn2_s(st);
  if (ss->len >= sizeof style) return tsn2_sv(str);
  snprintf(style, sizeof style, "%s", tsn2_str_cstr(ss));
  TsnICtx2 c = {0}; c.colors = true;
  TsnSB2 tx = {0}, o = {0}; tsn2_sb_str(&tx, str); tsn2_styl(&c, &o, style, &tx); free(tx.u);
  return tsn2_sv(tsn2_sb_done(&o));
}
TSN2_NATIVE(tsn2_inspect_native);
TSN2_FN TSN2_RCOLD void tsn2_insp_fns_init(void) {
  if (tsn2_insp_fns[0]) return;
  tsn2_gc_root(&tsn2_insp_fns[0]); tsn2_gc_root(&tsn2_insp_fns[1]); tsn2_gc_root(&tsn2_insp_fns[2]); tsn2_gc_root(&tsn2_insp_user_fn);
  tsn2_insp_fns[0] = tsn2_closure(tsn2_stylize_no_color, "stylizeNoColor", 0, NULL);
  tsn2_insp_fns[1] = tsn2_closure(tsn2_stylize_with_color, "stylizeWithColor", 0, NULL);
  tsn2_insp_fns[2] = tsn2_closure(tsn2_inspect_native, "inspect", 0, NULL);
}
TSN2_FN TsnV tsn2_insp_inspect_fn(void) { tsn2_insp_fns_init(); return tsn2_insp_user_fn ? tsn2_insp_user_fn : tsn2_insp_fns[2]; }
TSN2_FN TsnV tsn2_insp_depth_v(const TsnICtx2 *c) {
  if (c->has_depth_v) return c->depth_v;
  return c->depth >= 1000000 ? tsn2_num(1.0 / 0.0) : tsn2_num(c->depth);
}
TSN2_FN TsnV tsn2_insp_user_opts(TsnICtx2 *c) {
  tsn2_insp_fns_init();
  TsnObj2 *o = tsn2_new_plain(16);
  tsn2_put(o, "stylize", tsn2_insp_fns[c->colors ? 1 : 0]);
  tsn2_put(o, "showHidden", tsn2_bool(c->show_hidden));
  tsn2_put(o, "depth", tsn2_insp_depth_v(c));
  tsn2_put(o, "colors", tsn2_bool(c->colors));
  tsn2_put(o, "customInspect", tsn2_bool(!c->no_custom));
  tsn2_put(o, "showProxy", tsn2_bool(c->show_proxy));
  tsn2_put(o, "maxArrayLength", tsn2_num(100));
  tsn2_put(o, "maxStringLength", tsn2_num(10000));
  tsn2_put(o, "breakLength", tsn2_num(c->brk > 0 ? (c->brk >= 1000000000 ? 1.0 / 0.0 : c->brk) : 80));
  tsn2_put(o, "compact", c->has_compact_v ? c->compact_v : c->compact < 0 ? TSN2_FALSE : tsn2_num(tsn2_compact(c)));
  tsn2_put(o, "sorted", TSN2_FALSE);
  tsn2_put(o, "getters", TSN2_FALSE);
  tsn2_put(o, "numericSeparator", TSN2_FALSE);
  if (c->user_opts && tsn2_isobj(c->user_opts)) {   // ...ctx.userOptions: own enumerable string keys, in order
    TsnObj2 *u = tsn2_o(c->user_opts);
    if (u->hc->kind == TSN2_K_PROXY) return tsn2_unsup("util.inspect options given as a Proxy");
    uint32_t n; uint32_t *ord = tsn2_own_order(u, true, &n);
    for (uint32_t i = 0; i < n; i++) {
      TsnStr2 *k = u->hc->keys[ord[i]];
      TsnV val = tsn2_getk(c->user_opts, k);
      if (tsn2_pend) break;
      tsn2_setk(tsn2_ov(o), k, val);
    }
    free(ord);
  }
  return tsn2_ov(o);
}
TSN2_FN bool tsn2_insp_custom(TsnICtx2 *c, TsnSB2 *out, TsnV v, TsnV context, int rt) {
  TsnV f = tsn2_getk(v, tsn2_insp_custom_key());
  if (tsn2_pend || !tsn2_isfn(f)) return tsn2_pend;
  tsn2_insp_fns_init();
  if (f == tsn2_insp_inspect_fn() || f == tsn2_insp_fns[2]) return false;
  TsnV ctor = tsn2_getc(v, "constructor");
  if (tsn2_pend) return true;
  if (tsn2_isobj(ctor) && ctor != TSN2_UNDEF) {   // a class prototype: its own inspector is not called on it
    TsnV proto = tsn2_getc(ctor, "prototype");
    if (tsn2_pend) return true;
    if (proto == v) return false;
  }
  TsnV args[3];
  if (c->has_depth_v && c->depth_v == TSN2_NULL) args[0] = TSN2_NULL;
  else { TsnV d = tsn2_insp_depth_v(c); args[0] = tsn2_num(tsn2_d(d) - rt); }
  args[1] = tsn2_insp_user_opts(c);
  if (tsn2_pend) return true;
  args[2] = tsn2_insp_inspect_fn();
  TsnV ret = tsn2_call(f, context, 3, args);
  if (tsn2_pend) return true;
  if (ret == context) return false;
  if (!tsn2_isstr(ret)) { tsn2_fmt_value(c, out, ret, rt); return true; }
  TsnStr2 *rs = tsn2_s(ret);
  for (uint32_t i = 0; i < rs->len; i++) {
    uint16_t u = tsn2_cu(tsn2_flat(rs), i);
    tsn2_sb_unit(out, u);
    if (u == '\n') tsn2_sb_spaces(out, c->indent);
  }
  return true;
}
TSN2_FN void tsn2_fmt_value(TsnICtx2 *c, TsnSB2 *out, TsnV v, int rt) {
  if (tsn2_pend) return;   // a custom inspector threw: the exception propagates, the text is dropped
  if (!tsn2_isobj(v)) { tsn2_fmt_prim(c, out, v); return; }
  TsnV context = v;
  TsnObj2 *o = tsn2_o(v);
  if (o->hc->kind == TSN2_K_PROXY) {   // showProxy: false — the target is shown, no trap runs
    TsnProxy2 *p = (TsnProxy2 *)o;
    if (p->target == TSN2_NULL) { tsn2_styl_cs(c, out, "special", "<Revoked Proxy>"); return; }
    if (c->show_proxy) { tsn2_unsup("inspecting a Proxy with showProxy (util.format %o)"); return; }
    v = p->target; o = tsn2_o(v);
    if (o->hc->kind == TSN2_K_PROXY) { tsn2_unsup("inspecting a Proxy whose target is a Proxy"); return; }
  }
  if (!c->no_custom && tsn2_insp_custom(c, out, v, context, rt)) return;
  for (uint32_t i = 0; i < c->nseen; i++) if (c->seen[i] == o) {
    uint32_t idx = 0;
    for (uint32_t j = 0; j < c->ncirc; j++) if (c->circ[j] == o) idx = j + 1;
    if (!idx) {
      if (c->ncirc == c->capcirc) { c->capcirc = c->capcirc ? c->capcirc * 2 : 4; c->circ = (TsnObj2 **)realloc(c->circ, sizeof(TsnObj2 *) * c->capcirc); }
      c->circ[c->ncirc++] = o; idx = c->ncirc;
    }
    char t[32]; snprintf(t, sizeof t, "[Circular *%u]", idx); tsn2_styl_cs(c, out, "special", t);
    return;
  }
  tsn2_fmt_raw(c, out, o, rt);
}
// util.inspect(v, { depth, showHidden, breakLength, compact }): brk 0 is the default 80, compact as in TsnICtx2
TSN2_FN void tsn2_inspect_into3(TsnSB2 *out, TsnV v, int depth, bool show_hidden, int brk, int compact, bool colors) {
  TsnICtx2 c = {0}; c.depth = depth; c.show_hidden = show_hidden; c.brk = brk; c.compact = compact; c.colors = colors;
  tsn2_fmt_value(&c, out, v, 0);
  free(c.seen); free(c.circ);
}
// Node's inspect(value, opts): the keys of inspectDefaultOptions (and stylize) set the context; any other key makes opts
// ctx.userOptions. Options this inspector does not have are refused unless they hold the default.
TSN2_FN void tsn2_insp_parse(TsnICtx2 *c, TsnV o) {
  if (!tsn2_isobj(o)) return;
  if (tsn2_o(o)->hc->kind == TSN2_K_PROXY) { tsn2_unsup("util.inspect options given as a Proxy"); return; }
  static const char *known[] = { "showHidden", "depth", "colors", "customInspect", "showProxy", "maxArrayLength", "maxStringLength",
    "breakLength", "compact", "sorted", "getters", "numericSeparator", "stylize" };
  TsnObj2 *u = tsn2_o(o);
  uint32_t n; uint32_t *ord = tsn2_own_order(u, true, &n);
  for (uint32_t i = 0; i < n; i++) {
    TsnStr2 *k = u->hc->keys[ord[i]]; const char *ks = tsn2_str_cstr(k);
    size_t j = 0; while (j < sizeof known / sizeof known[0] && strcmp(known[j], ks)) j++;
    if (j == sizeof known / sizeof known[0]) { c->user_opts = o; continue; }
    TsnV v = tsn2_getk(o, k);
    if (tsn2_pend) break;
    char m[128];
    switch (j) {
      case 0: c->show_hidden = tsn2_truthy(v); break;
      case 1: {
        if (v == TSN2_UNDEF) break;
        c->has_depth_v = true; c->depth_v = v;
        double d = v == TSN2_NULL ? 1.0 / 0.0 : tsn2_tonum(v);
        c->depth = d != d ? 0 : d >= 1e6 ? 1000000 : d <= -1e6 ? -1000000 : (int)d;
        break;
      }
      case 2: c->colors = tsn2_truthy(v); break;
      case 3: c->no_custom = !tsn2_truthy(v); break;
      case 4: c->show_proxy = tsn2_truthy(v); break;
      case 5: case 6:
        if (v != TSN2_UNDEF && !(tsn2_isnum(v) && tsn2_d(v) == (j == 5 ? 100 : 10000))) { snprintf(m, sizeof m, "util.inspect with the option %s other than its default", ks); tsn2_unsup(m); return; }
        break;
      case 7: if (v != TSN2_UNDEF) { double b = tsn2_tonum(v); c->brk = b != b ? 80 : b > 1e9 ? 1000000000 : b < 1 ? 1 : (int)b; } break;
      case 8:
        if (v != TSN2_UNDEF) { c->has_compact_v = true; c->compact_v = v; }
        if (v == TSN2_FALSE) c->compact = -1;
        else if (v == TSN2_TRUE) { tsn2_unsup("util.inspect with the option compact: true"); return; }
        else if (v != TSN2_UNDEF) { double d = tsn2_tonum(v); c->compact = !(d >= 1) ? -1 : d > 1e6 ? 1000000 : (int)d; }   // below 1: as false
        break;
      case 9: case 10: case 11:
        if (tsn2_truthy(v)) { snprintf(m, sizeof m, "util.inspect with the option %s", ks); tsn2_unsup(m); return; }
        break;
      case 12:
        tsn2_insp_fns_init();
        if (v != TSN2_UNDEF && v != tsn2_insp_fns[0] && v != tsn2_insp_fns[1]) c->user_stylize = true;
        break;
    }
  }
  free(ord);
  if (c->user_stylize && !c->colors) { tsn2_unsup("util.inspect with a stylize function of its own"); return; }
}
// inspect(value, opts, depth, colors) as Node's (the legacy positional depth / colors when given)
TSN2_FN TsnV tsn2_inspect_call(int argc, const TsnV *argv) {
  TsnV v = argc > 0 ? argv[0] : TSN2_UNDEF, o = argc > 1 ? argv[1] : TSN2_UNDEF;
  TsnICtx2 c = {0}; c.depth = 2;
  if (argc > 2 && argv[2] != TSN2_UNDEF) {
    TsnV d = argv[2]; c.has_depth_v = true; c.depth_v = d;
    double x = d == TSN2_NULL ? 1.0 / 0.0 : tsn2_tonum(d);
    c.depth = x != x ? 0 : x >= 1e6 ? 1000000 : x <= -1e6 ? -1000000 : (int)x;
  }
  if (argc > 3 && argv[3] != TSN2_UNDEF) c.colors = tsn2_truthy(argv[3]);
  if (o == TSN2_TRUE || o == TSN2_FALSE) c.show_hidden = o == TSN2_TRUE;
  else tsn2_insp_parse(&c, o);
  if (tsn2_pend) return TSN2_UNDEF;
  TsnSB2 b = {0};
  tsn2_fmt_value(&c, &b, v, 0);
  free(c.seen); free(c.circ);
  if (tsn2_pend) { free(b.u); return TSN2_UNDEF; }
  return tsn2_sv(tsn2_sb_done(&b));
}
TSN2_NATIVE(tsn2_inspect_native) { TSN2_UNUSED; return tsn2_inspect_call(argc, argv); }
TSN2_FN void tsn2_inspect_into2(TsnSB2 *out, TsnV v, int depth, bool show_hidden, int brk, int compact) {
  TsnICtx2 c = {0}; c.depth = depth; c.show_hidden = show_hidden; c.brk = brk; c.compact = compact;
  tsn2_fmt_value(&c, out, v, 0);
  free(c.seen); free(c.circ);
}
TSN2_FN void tsn2_inspect_into(TsnSB2 *out, TsnV v, int depth, bool show_hidden) {
  TsnICtx2 c = {0}; c.depth = depth; c.show_hidden = show_hidden;
  tsn2_fmt_value(&c, out, v, 0);
  free(c.seen); free(c.circ);
}

// ---- util.format ----
// hasBuiltInToString: toString not overridden by user code (own, or found on a prototype whose constructor is not built-in)
TSN2_FNS bool tsn2_builtin_ctor_name(const char *n) {
  static const char *names[] = { "Object", "Array", "Function", "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "EvalError", "URIError", "Map", "Set", "Number", "String", "Boolean", NULL };
  for (int i = 0; names[i]; i++) if (!strcmp(n, names[i])) return true;
  return false;
}
TSN2_FNS bool tsn2_has_builtin_tostring(TsnObj2 *o) {
  static TsnStr2 *k_ts;
  if (!k_ts) k_ts = tsn2_iname("toString");
  if (!tsn2_isfn(tsn2_getk(tsn2_ov(o), k_ts))) return true;
  if (tsn2_hc_find(o->hc, k_ts) >= 0) return false;
  TsnObj2 *p = o;
  do { p = p->hc->proto; } while (p && tsn2_hc_find(p->hc, k_ts) < 0);
  if (!p) return true;
  int j = tsn2_hc_find(p->hc, tsn2_k_constructor);
  if (j < 0) return false;
  TsnV f = *tsn2_slot(p, (uint32_t)j);
  return tsn2_isfn(f) && ((TsnFn2 *)tsn2_o(f))->name && tsn2_builtin_ctor_name(((TsnFn2 *)tsn2_o(f))->name);
}
TSN2_FN void tsn2_fmt_number(TsnSB2 *b, double d) {
  if (d == 0 && signbit(d)) tsn2_sb_cs(b, "-0"); else tsn2_sb_str(b, tsn2_tostr_s(tsn2_num(d)));
}
TSN2_FNS TsnStr2 *tsn2_format_opts(int n, const TsnV *a, TsnV opts);
TSN2_FN TsnStr2 *tsn2_format_c(int n, const TsnV *a, bool colors) { return tsn2_format_opts(n, a, colors ? TSN2_TRUE : TSN2_FALSE); }
TSN2_FN TsnStr2 *tsn2_format(int n, const TsnV *a) { return tsn2_format_c(n, a, false); }
// formatWithOptions(opts, ...): %O / %o and the arguments after the format are inspected with opts (or boolean colors)
TSN2_FNS TsnStr2 *tsn2_format_opts(int n, const TsnV *a, TsnV opts) {
  TsnICtx2 base = {0}; base.depth = 2;
  if (opts == TSN2_TRUE) base.colors = true;
  else if (tsn2_isobj(opts)) {
    tsn2_insp_parse(&base, opts);
    if (tsn2_pend) return tsn2_iname("");
  }
  TsnSB2 b = {0};
  int ai = 0; bool join = false;
  if (n && tsn2_isstr(a[0])) {
    TsnStr2 *f = tsn2_flat(tsn2_s(a[0]));
    if (n == 1) return f;
    uint32_t last = 0;
    for (uint32_t i = 0; f->len && i < f->len - 1; i++) {
      if (tsn2_cu(f, i) != '%') continue;
      uint16_t nc = tsn2_cu(f, ++i);
      if (ai + 1 != n) {
        TsnSB2 tmp = {0};
        switch (nc) {
          case 's': {
            TsnV x = a[++ai];
            if (tsn2_isnum(x)) tsn2_fmt_number(&tmp, tsn2_d(x));
            else if (tsn2_isbig(x)) { tsn2_sb_str(&tmp, tsn2_tostr_s(x)); tsn2_sb_unit(&tmp, 'n'); }
            else if (tsn2_issym(x)) tsn2_sb_str(&tmp, tsn2_sym_text(tsn2_sym(x)));
            else if (!tsn2_isobj(x) || !tsn2_has_builtin_tostring(tsn2_o(x))) tsn2_sb_str(&tmp, tsn2_tostr_s(x));
            else tsn2_inspect_into(&tmp, x, 0, false);
            break;
          }
          case 'j': {
            TsnV x = a[++ai], r = tsn2_json_stringify(NULL, TSN2_UNDEF, 1, &x);
            tsn2_sb_str(&tmp, r == TSN2_UNDEF ? tsn2_iname("undefined") : tsn2_s(r));
            break;
          }
          case 'd': { TsnV x = a[++ai]; tsn2_fmt_number(&tmp, tsn2_tonum(x)); break; }
          case 'O': {
            TsnICtx2 c = base; c.seen = NULL; c.circ = NULL;
            tsn2_fmt_value(&c, &tmp, a[++ai], 0); free(c.seen); free(c.circ);
            break;
          }
          case 'o': {
            TsnICtx2 oc = base; oc.seen = NULL; oc.circ = NULL;
            oc.depth = 4; oc.has_depth_v = false; oc.show_hidden = true; oc.show_proxy = true;
            tsn2_fmt_value(&oc, &tmp, a[++ai], 0); free(oc.seen); free(oc.circ);
            break;
          }
          case 'i': { TsnV x = a[++ai]; if (tsn2_isobj(x)) tsn2_unsup("util.format %i of an object"); tsn2_fmt_number(&tmp, tsn2_d(tsn2_global_parseint(NULL, TSN2_UNDEF, 1, &x))); break; }
          case 'f': { TsnV x = a[++ai]; if (tsn2_isobj(x)) tsn2_unsup("util.format %f of an object"); tsn2_fmt_number(&tmp, tsn2_d(tsn2_global_parsefloat(NULL, TSN2_UNDEF, 1, &x))); break; }
          case 'c': ++ai; break;
          case '%': tsn2_sb_str(&b, tsn2_str_sub(f, last, i)); last = i + 1; continue;
          default: continue;
        }
        if (tsn2_pend) { free(tmp.u); free(b.u); return tsn2_iname(""); }
        if (last != i - 1) tsn2_sb_str(&b, tsn2_str_sub(f, last, i - 1));
        tsn2_sb_sb(&b, &tmp); free(tmp.u);
        last = i + 1;
      } else if (nc == '%') { tsn2_sb_str(&b, tsn2_str_sub(f, last, i)); last = i + 1; }
    }
    if (last != 0) { ai++; join = true; if (last < f->len) tsn2_sb_str(&b, tsn2_str_sub(f, last, f->len)); }
  }
  for (; ai < n; ai++) {
    if (join) tsn2_sb_unit(&b, ' ');
    if (tsn2_isstr(a[ai])) tsn2_sb_str(&b, tsn2_s(a[ai]));
    else {
      TsnICtx2 c = base; c.seen = NULL; c.circ = NULL;
      tsn2_fmt_value(&c, &b, a[ai], 0); free(c.seen); free(c.circ);
      if (tsn2_pend) { free(b.u); return tsn2_iname(""); }
    }
    join = true;
  }
  return tsn2_sb_done(&b);
}
// Node's console colorMode 'auto' (shouldColorize): with FORCE_COLOR set, getColorDepth() > 2; else the stream is a terminal
// and getColorDepth() > 2 (lib/internal/tty.js rules on the environment). Decided once per descriptor.
TSN2_FNS bool tsn2_env_has(const char *k) { return getenv(k) != NULL; }
TSN2_FNS int tsn2_color_depth(void) {
  const char *fc = getenv("FORCE_COLOR");
  if (fc) return !strcmp(fc, "") || !strcmp(fc, "1") || !strcmp(fc, "true") ? 4 : !strcmp(fc, "2") ? 8 : !strcmp(fc, "3") ? 24 : 1;
  const char *term = getenv("TERM"), *ct = getenv("COLORTERM"), *tp = getenv("TERM_PROGRAM");
  if (tsn2_env_has("NODE_DISABLE_COLORS") || tsn2_env_has("NO_COLOR") || (term && !strcmp(term, "dumb"))) return 1;
  if (getenv("TMUX") && *getenv("TMUX")) return 24;
  if (tsn2_env_has("TF_BUILD") && tsn2_env_has("AGENT_NAME")) return 4;
  if (tsn2_env_has("CI")) {
    static const char *ci[] = { "APPVEYOR", "BUILDKITE", "CIRCLECI", "DRONE", "GITEA_ACTIONS", "GITHUB_ACTIONS", "GITLAB_CI", "TRAVIS" };
    static const int cd[] = { 8, 8, 24, 8, 24, 24, 8, 8 };
    for (int i = 0; i < 8; i++) if (tsn2_env_has(ci[i])) return cd[i];
    const char *cn = getenv("CI_NAME"); if (cn && !strcmp(cn, "codeship")) return 8;
    return 1;
  }
  const char *tc = getenv("TEAMCITY_VERSION");
  if (tc) {   // /^(9\.(0*[1-9]\d*)\.|\d{2,}\.)/
    const char *p = tc; int nd = 0; while (isdigit((unsigned char)p[nd])) nd++;
    if (nd >= 2 && p[nd] == '.') return 4;
    if (nd == 1 && p[0] == '9' && p[1] == '.') { const char *q = p + 2; while (*q == '0') q++; if (*q >= '1' && *q <= '9') { while (isdigit((unsigned char)*q)) q++; if (*q == '.') return 4; } }
    return 1;
  }
  if (tp) {
    if (!strcmp(tp, "iTerm.app")) { const char *v = getenv("TERM_PROGRAM_VERSION"); return !v || !*v || (v[0] >= '0' && v[0] <= '2' && v[1] == '.') ? 8 : 24; }
    if (!strcmp(tp, "HyperTerm") || !strcmp(tp, "MacTerm")) return 24;
    if (!strcmp(tp, "Apple_Terminal")) return 8;
  }
  if (ct && (!strcmp(ct, "truecolor") || !strcmp(ct, "24bit"))) return 24;
  if (term && *term) {
    if (strstr(term, "truecolor")) return 24;
    if (!strncmp(term, "xterm-256", 9)) return 8;
    char lt[64]; size_t i = 0; for (; term[i] && i < sizeof lt - 1; i++) lt[i] = (char)tolower((unsigned char)term[i]); lt[i] = 0;
    static const char *t16[] = { "eterm", "cons25", "console", "cygwin", "dtterm", "gnome", "hurd", "jfbterm", "konsole", "kterm", "mlterm", "putty", "st" };
    for (int k = 0; k < 13; k++) if (!strcmp(lt, t16[k])) return 4;
    if (!strcmp(lt, "mosh") || !strcmp(lt, "rxvt-unicode-24bit") || !strcmp(lt, "terminator") || !strcmp(lt, "xterm-kitty")) return 24;
    if (strstr(lt, "ansi") || strstr(lt, "color") || strstr(lt, "linux") || strstr(lt, "direct") || !strncmp(lt, "rxvt", 4) ||
        !strncmp(lt, "screen", 6) || !strncmp(lt, "xterm", 5) || !strncmp(lt, "vt100", 5) || !strncmp(lt, "vt220", 5)) return 4;
    if (!strncmp(lt, "con", 3)) { const char *q = lt + 3; while (isdigit((unsigned char)*q)) q++; if (*q == 'x' && isdigit((unsigned char)q[1])) return 4; }
  }
  if (ct && *ct) return 4;
  return 1;
}
TSN2_VAR signed char tsn2_console_col[3] TSN2_I(= { -1, -1, -1 });
// The decision below is kept per descriptor (it asks the terminal), but not for good: the process environment can change
// under it (process.env.FORCE_COLOR = "1", delete process.env.NO_COLOR: rt/tsn2_node.h's __tsn2_setenv / __tsn2_unsetenv
// call this), and FORCE_COLOR / NO_COLOR / NODE_DISABLE_COLORS must be honored from the next write on.
TSN2_FN void tsn2_colorize_reset(void) { tsn2_console_col[0] = -1; tsn2_console_col[1] = -1; tsn2_console_col[2] = -1; }
TSN2_FN bool tsn2_should_colorize(int fd) {
  if (fd < 0 || fd > 2) return false;
  if (tsn2_console_col[fd] < 0) tsn2_console_col[fd] = getenv("FORCE_COLOR") ? tsn2_color_depth() > 2 : isatty(fd) == 1 && tsn2_color_depth() > 2;
  return tsn2_console_col[fd];
}
TSN2_FN void tsn2_console_write(int fd, int n, const TsnV *a) {
  TsnStr2 *s = tsn2_format_c(n, a, tsn2_should_colorize(fd));
  if (tsn2_pend) return;   // a custom inspector threw: nothing is written, the exception propagates
  TsnBuf2 b = {0};
  tsn2_str_utf8out(&b, s); tsn2_bput(&b, "\n", 1);
  if (fd == 1) tsn2_out(b.p, b.n);
  else { tsn2_flush(); fwrite(b.p, 1, b.n, stderr); fflush(stderr); }
  free(b.p);
}
TSN2_FN void tsn2_console_log(int n, const TsnV *a) { tsn2_console_write(1, n, a); }
TSN2_NATIVE(tsn2_con_log) { TSN2_UNUSED; tsn2_console_write(1, argc, argv); return TSN2_UNDEF; }
TSN2_NATIVE(tsn2_con_err) { TSN2_UNUSED; tsn2_console_write(2, argc, argv); return TSN2_UNDEF; }
// console.dir(obj, options): Node's inspect(obj, { customInspect: false, ...{ colors } (colorMode auto), ...options }) on stdout
TSN2_NATIVE(tsn2_con_dir) {
  TSN2_UNUSED;
  TsnV v = argc > 0 ? argv[0] : TSN2_UNDEF, o = argc > 1 ? argv[1] : TSN2_UNDEF;
  TsnObj2 *m = tsn2_new_plain(8);
  tsn2_put(m, "customInspect", TSN2_FALSE);
  if (tsn2_should_colorize(1)) tsn2_put(m, "colors", TSN2_TRUE);
  if (tsn2_isobj(o)) {
    TsnObj2 *u = tsn2_o(o);
    if (u->hc->kind == TSN2_K_PROXY) return tsn2_unsup("console.dir options given as a Proxy");
    uint32_t n; uint32_t *ord = tsn2_own_order(u, true, &n);
    for (uint32_t i = 0; i < n && !tsn2_pend; i++) { TsnStr2 *k = u->hc->keys[ord[i]]; TsnV x = tsn2_getk(o, k); if (!tsn2_pend) tsn2_setk(tsn2_ov(m), k, x); }
    free(ord);
    if (tsn2_pend) return TSN2_UNDEF;
  }
  TsnV args[2] = { v, tsn2_ov(m) };
  TsnV r = tsn2_inspect_call(2, args);
  if (tsn2_pend) return TSN2_UNDEF;
  TsnBuf2 b = {0};
  tsn2_str_utf8out(&b, tsn2_s(r)); tsn2_bput(&b, "\n", 1);
  tsn2_out(b.p, b.n); free(b.p);
  return TSN2_UNDEF;
}
TSN2_FN TsnV tsn2_console_object(void) {
  TsnObj2 *o = tsn2_new_plain(8);
  tsn2_defv(o, "log", tsn2_closure(tsn2_con_log, "log", 0, NULL), 0);
  tsn2_defv(o, "info", tsn2_closure(tsn2_con_log, "info", 0, NULL), 0);
  tsn2_defv(o, "debug", tsn2_closure(tsn2_con_log, "debug", 0, NULL), 0);
  tsn2_defv(o, "error", tsn2_closure(tsn2_con_err, "error", 0, NULL), 0);
  tsn2_defv(o, "warn", tsn2_closure(tsn2_con_err, "warn", 0, NULL), 0);
  tsn2_defv(o, "dir", tsn2_closure(tsn2_con_dir, "dir", 0, NULL), 0);
  return tsn2_ov(o);
}
#endif
