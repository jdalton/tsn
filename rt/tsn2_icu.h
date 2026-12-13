// tsn2_icu.h — the natives of Intl and the locale-sensitive methods (lib/node/internal/intl.ts), on top of icu/'s
// static library (icu4x with compile-time CLDR data; the same library and C interface v1 uses, see rt/tsn_icu.h and the
// top of icu/src/lib.rs). Compiled only when the program's link set has icu (TSN2_ICU, src/lir_opt.rs link_set: the
// program calls a __tsn2_icu_ native); tools/v2-libs.sh then links icu/target/release/libtsn_icu.a.
#ifndef TSN2_ICU_H
#define TSN2_ICU_H

extern size_t tsn_icu_number(double x, const int32_t *opt, uint8_t *out, size_t cap);
extern ptrdiff_t tsn_icu_locale(int op, const uint8_t *s, size_t n, uint8_t *out, size_t cap);
extern int32_t tsn_icu_collate(const uint8_t *a, size_t na, const uint8_t *b, size_t nb, int32_t strength);
// icu/src/dictdata.rs reads the word dictionaries through this: none unless the program segments text (tsn2_icuseg.h
// defines it with all five; --gc-sections then drops them from the other programs)
// (external: defined once, in the runtime's unit of a multi-unit program)
#if !defined(TSN2_ICUSEG) && TSN2_RT_UNIT
const unsigned char *tsn_icu_dict_blob(size_t i, size_t *len) { (void)i; *len = 0; return NULL; }
#endif

// UTF-8 bytes of a string (with its NULs); free b->p
TSN2_FN void tsn2_icu_utf8(TsnBuf2 *b, TsnStr2 *s) { tsn2_str_utf8out(b, s); tsn2_bput(b, "", 1); b->n--; }

// whether the default language is en-US (LC_ALL / LC_MESSAGES / LANG, as tsn2_date.h decides for Date)
TSN2_FN TsnV __tsn2_icu_default_en_us(void) { return tsn2_locale_en_us() ? TSN2_TRUE : TSN2_FALSE; }

// Intl.NumberFormat's text of x (en data) for the 10 options of NOPT in icu/src/lib.rs (an array of numbers)
TSN2_FN TsnV __tsn2_icu_number(TsnV x, TsnV opt) {
  int32_t o[10] = {0};
  TsnArr2 *a = tsn2_arr(opt);
  for (uint32_t i = 0; i < 10 && i < a->len; i++) o[i] = (int32_t)tsn2_tonum(tsn2_arr_get(a, i));
  char buf[512];
  size_t n = tsn_icu_number(tsn2_tonum(x), o, (uint8_t *)buf, sizeof buf);
  if (n <= sizeof buf) return tsn2_sv(tsn2_str_utf8(buf, n));
  char *big = (char *)malloc(n);
  tsn_icu_number(tsn2_tonum(x), o, (uint8_t *)big, n);
  TsnV r = tsn2_sv(tsn2_str_utf8(big, n));
  free(big);
  return r;
}

// A language tag: op 0 canonicalize, 1 maximize, 2 minimize. "" when the tag is not well-formed, "?" where icu4x and
// ICU4C (Node) differ (the caller refuses those).
TSN2_FN TsnV __tsn2_icu_locale(TsnV op, TsnV s) {
  TsnBuf2 tb = {0}; tsn2_icu_utf8(&tb, tsn2_s(s)); const char *t = tb.p; size_t tn = tb.n;
  char buf[256];
  ptrdiff_t n = tsn_icu_locale((int)tsn2_tonum(op), (const uint8_t *)t, tn, (uint8_t *)buf, sizeof buf);
  TsnV r;
  if (n == -2) r = tsn2_sv(tsn2_str_utf8("?", 1));
  else if (n < 0) r = tsn2_sv(tsn2_str_utf8("", 0));
  else if ((size_t)n <= sizeof buf) r = tsn2_sv(tsn2_str_utf8(buf, (size_t)n));
  else {
    char *big = (char *)malloc((size_t)n);
    tsn_icu_locale((int)tsn2_tonum(op), (const uint8_t *)t, tn, (uint8_t *)big, (size_t)n);
    r = tsn2_sv(tsn2_str_utf8(big, (size_t)n));
    free(big);
  }
  free(tb.p);
  return r;
}

// Root collation (Node's en / en-US: CLDR's "en" has no tailoring): strength 1 base, 2 accent, 3 variant (tertiary);
// + 16 numeric.
// ASCII strings use tsn2_lib_str.h's table (the same order, no secondary differences in ASCII); others go to icu4x's
// collator. A lone surrogate is refused (icu4x reads it as U+FFFD, ICU4C weighs the code point itself).
TSN2_FN TsnV __tsn2_icu_collate(TsnV av, TsnV bv, TsnV strength) {
  TsnStr2 *a = tsn2_flat(tsn2_s(av)), *b = tsn2_flat(tsn2_s(bv));
  int st = (int)tsn2_tonum(strength);   // + 16: numeric ordering (digit runs by value): icu4x's collator only
  int r = st & 16 ? 2 : tsn2_coll_level(a, b, 0);
  if (r != 2) {
    if (r == 0 && st >= 3) r = tsn2_coll_level(a, b, 1);
    return tsn2_num(r);
  }
  for (int k = 0; k < 2; k++) {
    TsnStr2 *s = k ? b : a;
    for (uint32_t i = 0; i < s->len; i++) {
      uint16_t c = tsn2_cu(s, i);
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s->len && tsn2_cu(s, i + 1) >= 0xDC00 && tsn2_cu(s, i + 1) <= 0xDFFF) { i++; continue; }
      if (c >= 0xD800 && c <= 0xDFFF) { tsn2_unsup("String.prototype.localeCompare / Intl.Collator of a string with a lone surrogate"); return TSN2_UNDEF; }
    }
  }
  TsnBuf2 x = {0}, y = {0}; tsn2_icu_utf8(&x, a); tsn2_icu_utf8(&y, b);
  int32_t c = tsn_icu_collate((const uint8_t *)x.p, x.n, (const uint8_t *)y.p, y.n, st);
  free(x.p); free(y.p);
  return tsn2_num(c);
}

#endif
