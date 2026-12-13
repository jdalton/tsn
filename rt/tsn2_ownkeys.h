// tsn2_ownkeys.h — [[OwnPropertyKeys]] of functions and Errors, whose `length` / `name` / `prototype` / `stack` are not (or
// not from the start) slots. V8's order: integer keys, then these, then the other keys as they were added. Included by
// tsn2_lib.h before tsn2_proxy.h.
#ifndef TSN2_OWNKEYS_H
#define TSN2_OWNKEYS_H

// ---- V8's order of a built-in object's own string keys (the runtime defines them in its own order) ----
#include "tsn2_v8keys.h"
enum { TSN2_V8K_N = sizeof tsn2_v8keys_tab / sizeof tsn2_v8keys_tab[0] / 2 };
TSN2_VAR TsnObj2 *tsn2_v8k_obj[TSN2_V8K_N];   // the objects of the table's paths (a static: scanned, so they stay put)
TSN2_VAR TsnObj2 *tsn2_v8k_ns[8]; TSN2_VAR int tsn2_v8k_nns; TSN2_VAR bool tsn2_v8k_done;
// the table resolved from the global object, once (at the first own-keys of a built-in)
TSN2_FN void tsn2_v8k_resolve(void) {
  tsn2_v8k_done = true;
  for (int i = 0; i < TSN2_V8K_N; i++) {
    const char *p = tsn2_v8keys_tab[2 * i], *dot = strchr(p, '.');
    char nm[48]; size_t l = dot ? (size_t)(dot - p) : strlen(p); if (l >= sizeof nm) continue;
    memcpy(nm, p, l); nm[l] = 0;
    TsnV v;
    if (!strcmp(nm, "%TypedArray%")) { TsnV i8 = tsn2_getc(tsn2_ov(tsn2_global), "Int8Array"); v = tsn2_isobj(i8) && tsn2_o(i8)->hc->proto ? tsn2_ov(tsn2_o(i8)->hc->proto) : TSN2_UNDEF; }
    else v = tsn2_getc(tsn2_ov(tsn2_global), nm);
    if (dot && tsn2_isobj(v)) v = tsn2_getc(v, "prototype");
    if (tsn2_pend) return;   // (the global object's data properties: nothing runs)
    tsn2_v8k_obj[i] = tsn2_isobj(v) ? tsn2_o(v) : NULL;
    // the namespace objects (Math, JSON, Reflect, Atomics, Intl): plain objects, told apart by identity
    if (!dot && tsn2_isobj(v) && tsn2_o(v)->hc->kind != TSN2_K_FUNC && tsn2_v8k_nns < 8) tsn2_v8k_ns[tsn2_v8k_nns++] = tsn2_o(v);
  }
}
// the table's keys of o (space-separated), or NULL
TSN2_FN const char *tsn2_v8_keys_of(TsnObj2 *o) {
  if (!tsn2_v8k_done) tsn2_v8k_resolve();
  for (int i = 0; i < TSN2_V8K_N; i++) if (tsn2_v8k_obj[i] == o) return tsn2_v8keys_tab[2 * i + 1];
  return NULL;
}
// may o be in the table: a built-in function, a built-in prototype, a namespace object (cheap; tsn2_v8_keys_of decides)
static inline bool tsn2_v8k_maybe(TsnObj2 *o) {
  if ((o->hc->oflags & TSN2_HC_BUILTIN) || o == tsn2_function_proto) return true;
  if (o->hc->kind == TSN2_K_FUNC) return !(((TsnFn2 *)o)->flags & TSN2_FN_USER);
  if (!tsn2_v8k_done) return o->hc->nkeys >= 8 && !(o->hc->oflags & TSN2_HC_PROTO);   // (resolves the table on the way)
  for (int i = 0; i < tsn2_v8k_nns; i++) if (tsn2_v8k_ns[i] == o) return true;
  return false;
}
// r (o's own string keys, index keys first) in V8's order: index keys, the table's keys o has, then o's other keys as they
// were; r itself when o is not in the table
TSN2_FN TsnV tsn2_v8_order(TsnObj2 *o, TsnV r) {
  const char *ks = tsn2_v8_keys_of(o); if (!ks) return r;
  uint32_t n = tsn2_arr(r)->len, i = 0;
  TsnV out = tsn2_new_arr(0, NULL);
  bool *used = (bool *)calloc(n ? n : 1, 1);
  for (; i < n; i++) { TsnV x = tsn2_arr_get(tsn2_arr(r), i); if (!tsn2_isstr(x) || tsn2_index_key(tsn2_s(x)) < 0) break; tsn2_arr_push1(out, x); used[i] = 1; }
  for (const char *p = ks; *p; ) {
    const char *e = strchr(p, ' '); size_t l = e ? (size_t)(e - p) : strlen(p);
    TsnStr2 *k = tsn2_intern(p, l);
    for (uint32_t j = i; j < n; j++) { TsnV x = tsn2_arr_get(tsn2_arr(r), j); if (!used[j] && tsn2_isstr(x) && tsn2_s(x) == k) { tsn2_arr_push1(out, x); used[j] = 1; break; } }
    p += l; if (*p) p++;
  }
  for (uint32_t j = i; j < n; j++) if (!used[j]) tsn2_arr_push1(out, tsn2_arr_get(tsn2_arr(r), j));
  free(used);
  return out;
}

// an ordinary function of sloppy code has own `arguments` and `caller` ({ value: null }, nothing allowed)
static inline bool tsn2_fn_sloppy_key(TsnObj2 *o, TsnStr2 *k) {
  return o->hc->kind == TSN2_K_FUNC && (((TsnFn2 *)o)->flags & TSN2_FN_SLOPPY) && (k == tsn2_k_arguments || k == tsn2_k_caller);
}
TSN2_FN TsnV tsn2_special_own_keys(TsnV v) {
  TsnStr2 *first[5]; int nf = 0;
  if (tsn2_isfn(v)) {
    TsnFn2 *f = (TsnFn2 *)tsn2_o(v);
    bool user = (f->flags & (TSN2_FN_USER | TSN2_FN_BUILTIN)) == TSN2_FN_USER || f->code == tsn2_bound_call;
    // (a built-in constructor: listed in V8's order when tools/v2-v8keys.js has it; Symbol's: @vue/reactivity collects the
    // well-known symbols from them)
    if (!user && (f->construct || f->hc->nkeys) && !tsn2_v8_keys_of(tsn2_o(v))) return tsn2_unsup("the own keys of a built-in constructor"), tsn2_new_arr(0, NULL);
    if (f->flags & TSN2_FN_GEN) return tsn2_unsup("the own keys of a generator function"), tsn2_new_arr(0, NULL);
    tsn2_fn_lazy(v); f = (TsnFn2 *)tsn2_o(v);
    first[nf++] = tsn2_k_length; first[nf++] = tsn2_k_name;
    if (f->flags & TSN2_FN_SLOPPY) { first[nf++] = tsn2_k_arguments; first[nf++] = tsn2_k_caller; }
    if (tsn2_hc_find(f->hc, tsn2_k_prototype) >= 0) first[nf++] = tsn2_k_prototype;
  } else first[nf++] = tsn2_k_stack;
  TsnV r = tsn2_new_arr(0, NULL);
  uint32_t n; uint32_t *ord = tsn2_own_order(tsn2_o(v), false, &n);
  bool done = false;
  for (uint32_t j = 0; j <= n; j++) {
    TsnStr2 *k = j < n ? tsn2_o(v)->hc->keys[ord[j]] : NULL;
    if (!done && (!k || tsn2_index_key(k) < 0)) { for (int i = 0; i < nf; i++) tsn2_arr_push1(r, tsn2_sv(first[i])); done = true; }
    bool seen = !k; for (int i = 0; i < nf && !seen; i++) seen = k == first[i];
    if (!seen) tsn2_arr_push1(r, tsn2_sv(k));
  }
  free(ord);
  return tsn2_isfn(v) && !(((TsnFn2 *)tsn2_o(v))->flags & TSN2_FN_USER) ? tsn2_v8_order(tsn2_o(v), r) : r;
}
#endif
