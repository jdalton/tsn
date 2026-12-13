// tsn2_cat.h — concatenation of several values (src/lir_cat.rs): one allocation.
#ifndef TSN2_CAT_H
#define TSN2_CAT_H
#define TSN2_CAT_LONG 256   // a part this long is not copied: the result is a rope

// an operand of `+` whose other one is a string
TSN2_FN TsnV tsn2_catpart(TsnV v) {
  if (tsn2_isstr(v) || tsn2_isnum(v)) return v;
  return tsn2_tostr(TSN2_TOP(v) > TSN2_STR ? tsn2_toprim(v, 0) : v);
}
// an expression of a template
TSN2_FN TsnV tsn2_catstr(TsnV v) { return tsn2_isstr(v) || tsn2_isnum(v) ? v : tsn2_tostr(v); }

TSN2_FN TsnV tsn2_cat2(TsnV a, TsnV b) {
  if (tsn2_isstr(a) && tsn2_isstr(b)) return tsn2_sv(tsn2_str_cat(tsn2_s(a), tsn2_s(b)));
  if ((tsn2_isstr(a) && tsn2_isnum(b)) || (tsn2_isnum(a) && tsn2_isstr(b))) {
    bool sfirst = tsn2_isstr(a);
    char nb[40]; size_t nl = tsn2_numfmt(tsn2_d(sfirst ? b : a), nb);
    TsnStr2 *x = tsn2_s(sfirst ? a : b);
    if (__builtin_expect(x->kind == TSN2_S1 && x->len < TSN2_CAT_LONG, 1)) {
      TsnStr2 *r = tsn2_salloc1(x->len + nl);
      const char *p1 = sfirst ? x->b : nb, *p2 = sfirst ? nb : x->b;
      uint32_t n1 = sfirst ? x->len : (uint32_t)nl, n2 = sfirst ? (uint32_t)nl : x->len;
      tsn2_cat_cpy(r->b, p1, n1);
      tsn2_cat_cpy(r->b + n1, p2, n2);
      return tsn2_sv(r);
    }
    TsnStr2 *ns = tsn2_str1(nb, nl);
    return tsn2_sv(sfirst ? tsn2_str_cat(x, ns) : tsn2_str_cat(ns, x));
  }
  if (TSN2_TOP(a) > TSN2_STR) a = tsn2_toprim(a, 0);
  if (TSN2_TOP(b) > TSN2_STR) b = tsn2_toprim(b, 0);
  TsnStr2 *x = tsn2_s(tsn2_tostr(a)), *y = tsn2_s(tsn2_tostr(b));
  return tsn2_sv(tsn2_str_cat(x, y));
}

TSN2_FN TsnV tsn2_cat_n(uint32_t n, TsnV *v);
// some parts are long: those are joined as ropes, what lies between them is copied
TSN2_FN TsnV tsn2_cat_long(uint32_t n, TsnV *v) {
  TsnStr2 *r = tsn2_str_empty();
  for (uint32_t i = 0; i < n;) {
    uint32_t j = i;
    while (j < n && !(tsn2_isstr(v[j]) && tsn2_s(v[j])->len >= TSN2_CAT_LONG)) j++;
    if (j > i) r = tsn2_str_cat(r, tsn2_s(tsn2_cat_n(j - i, v + i)));
    if (j < n) r = tsn2_str_cat(r, tsn2_s(v[j++]));
    i = j;
  }
  return tsn2_sv(r);
}
// general path of tsn2_cat_n: handles numbers, non-strings, wide S2 strings, ropes, substrings, >24 parts, >=256 long parts
TSN2_FN __attribute__((noinline)) TsnV tsn2_cat_n_slow(uint32_t n, TsnV *v) {
  enum { MAXN = 24, NUMS = 6 };
  while (n > MAXN) { v[MAXN - 1] = tsn2_cat_n(MAXN, v); v += MAXN - 1; n -= MAXN - 1; }
  if (n == 1) return tsn2_tostr(v[0]);
  char num[NUMS][40];
  uint8_t which[MAXN], nl[NUMS];
  uint32_t k = 0;
  size_t len = 0;
  bool wide = false;
  for (uint32_t i = 0; i < n; i++) {
    which[i] = 0;
    if (tsn2_isnum(v[i]) && k < NUMS) { len += nl[k] = (uint8_t)tsn2_numfmt(tsn2_d(v[i]), num[k]); which[i] = (uint8_t)++k; continue; }
    if (!tsn2_isstr(v[i])) v[i] = tsn2_tostr(v[i]);
    TsnStr2 *s = tsn2_s(v[i]);
    if (s->len >= TSN2_CAT_LONG) return tsn2_cat_long(n, v);
    len += s->len; wide |= tsn2_str_wide(s);
  }
  if (!len) return tsn2_sv(tsn2_str_empty());
  TsnStr2 *r = wide ? tsn2_salloc2(len) : tsn2_salloc1(len);
  if (wide) {
    uint16_t *d = tsn2_s2p(r);
    for (uint32_t i = 0; i < n; i++) {
      if (which[i]) { const char *t = num[which[i] - 1]; for (uint32_t j = 0, e = nl[which[i] - 1]; j < e; j++) *d++ = (uint8_t)t[j]; }
      else { TsnStr2 *s = tsn2_s(v[i]); tsn2_str_write(s, d, true); d += s->len; }
    }
  } else {
    char *d = r->b;
    for (uint32_t i = 0; i < n; i++) {
      if (which[i]) { tsn2_cat_cpy(d, num[which[i] - 1], nl[which[i] - 1]); d += nl[which[i] - 1]; continue; }
      TsnStr2 *s = tsn2_s(v[i]);
      if (__builtin_expect(s->kind != TSN2_S1, 0)) tsn2_str_write(s, d, false);
      else tsn2_cat_cpy(d, s->b, s->len);
      d += s->len;
    }
  }
  return tsn2_sv(r);
}
// v: primitives on the caller's stack (overwritten). Fast path when all parts are short flat 1-byte strings (no 280 B stack frame).
TSN2_FN TsnV tsn2_cat_n(uint32_t n, TsnV *v) {
  if (__builtin_expect(n <= 24, 1)) {
    if (__builtin_expect(n == 1, 0)) return tsn2_isstr(v[0]) ? v[0] : tsn2_tostr(v[0]);
    size_t len = 0;
    for (uint32_t i = 0; i < n; i++) {
      TsnV x = v[i];
      if (__builtin_expect(!tsn2_isstr(x), 0)) return tsn2_cat_n_slow(n, v);
      TsnStr2 *s = tsn2_s(x);
      if (__builtin_expect(s->kind != TSN2_S1 || s->len >= TSN2_CAT_LONG, 0)) return tsn2_cat_n_slow(n, v);
      len += s->len;
    }
    if (!len) return tsn2_sv(tsn2_str_empty());
    TsnStr2 *r = tsn2_salloc1(len);
    char *d = r->b;
    for (uint32_t i = 0; i < n; i++) {
      TsnStr2 *s = tsn2_s(v[i]);
      uint32_t l = s->len;
      tsn2_cat_cpy(d, s->b, l);
      d += l;
    }
    return tsn2_sv(r);
  }
  return tsn2_cat_n_slow(n, v);
}
#endif
