// tsn2_sqlite.h — the natives of node:sqlite (lib/node/sqlite.ts) over SQLite, which net/'s libtsn_net.a carries (an
// archive member of its own: only a program that refers to it links it). Included by tsn2_node.h only for programs whose
// link set has "sqlite". Connections and statements are addresses as numbers; the TypeScript side never uses one after
// closing / finalizing it. Connections still open at exit are closed then, as Node does when its environment ends (a WAL
// database gets its checkpoint).
#ifndef TSN2_SQLITE_H
#define TSN2_SQLITE_H
#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC push_options
#pragma GCC optimize("O2")
#endif
typedef struct sqlite3 sqlite3;
typedef struct sqlite3_stmt sqlite3_stmt;
typedef struct sqlite3_value sqlite3_value;
int sqlite3_open_v2(const char *, sqlite3 **, int, const char *);
int sqlite3_close_v2(sqlite3 *);
int sqlite3_busy_timeout(sqlite3 *, int);
int sqlite3_db_config(sqlite3 *, int, ...);
int sqlite3_exec(sqlite3 *, const char *, int (*)(void *, int, char **, char **), void *, char **);
int sqlite3_prepare_v2(sqlite3 *, const char *, int, sqlite3_stmt **, const char **);
int sqlite3_finalize(sqlite3_stmt *);
sqlite3_stmt *sqlite3_next_stmt(sqlite3 *, sqlite3_stmt *);
sqlite3 *sqlite3_db_handle(sqlite3_stmt *);
int sqlite3_step(sqlite3_stmt *);
int sqlite3_reset(sqlite3_stmt *);
int sqlite3_clear_bindings(sqlite3_stmt *);
int sqlite3_bind_parameter_count(sqlite3_stmt *);
const char *sqlite3_bind_parameter_name(sqlite3_stmt *, int);
int sqlite3_bind_null(sqlite3_stmt *, int);
int sqlite3_bind_int(sqlite3_stmt *, int, int);
int sqlite3_bind_int64(sqlite3_stmt *, int, long long);
int sqlite3_bind_double(sqlite3_stmt *, int, double);
int sqlite3_bind_text(sqlite3_stmt *, int, const char *, int, void (*)(void *));
int sqlite3_bind_blob64(sqlite3_stmt *, int, const void *, unsigned long long, void (*)(void *));
int sqlite3_column_count(sqlite3_stmt *);
sqlite3_value *sqlite3_column_value(sqlite3_stmt *, int);
int sqlite3_value_type(sqlite3_value *);
long long sqlite3_value_int64(sqlite3_value *);
double sqlite3_value_double(sqlite3_value *);
const unsigned char *sqlite3_value_text(sqlite3_value *);
const void *sqlite3_value_blob(sqlite3_value *);
int sqlite3_value_bytes(sqlite3_value *);
int sqlite3_column_type(sqlite3_stmt *, int);
long long sqlite3_column_int64(sqlite3_stmt *, int);
double sqlite3_column_double(sqlite3_stmt *, int);
const unsigned char *sqlite3_column_text(sqlite3_stmt *, int);
const void *sqlite3_column_blob(sqlite3_stmt *, int);
int sqlite3_column_bytes(sqlite3_stmt *, int);
const char *sqlite3_column_name(sqlite3_stmt *, int);
const char *sqlite3_column_origin_name(sqlite3_stmt *, int);
const char *sqlite3_column_database_name(sqlite3_stmt *, int);
const char *sqlite3_column_table_name(sqlite3_stmt *, int);
const char *sqlite3_column_decltype(sqlite3_stmt *, int);
long long sqlite3_changes64(sqlite3 *);
long long sqlite3_last_insert_rowid(sqlite3 *);
int sqlite3_get_autocommit(sqlite3 *);
const char *sqlite3_db_filename(sqlite3 *, const char *);
const char *sqlite3_sql(sqlite3_stmt *);
char *sqlite3_expanded_sql(sqlite3_stmt *);
void sqlite3_free(void *);
int sqlite3_extended_errcode(sqlite3 *);
const char *sqlite3_errmsg(sqlite3 *);
const char *sqlite3_errstr(int);
#define TSN2_SQL_TRANSIENT ((void (*)(void *))-1)
#define TSN2_SQL_OPEN_NOMUTEX 0x00008000
enum { TSN2_SQL_FKEY = 1002, TSN2_SQL_DQS_DML = 1013, TSN2_SQL_DQS_DDL = 1014, TSN2_SQL_DEFENSIVE = 1010 };

typedef struct TsnSqlStmt2 {
  sqlite3_stmt *s;
  struct TsnSqlDb *owner;
  TsnHC2 *row_hc;
  int hc_cols;        // -1: duplicate/unusable for fast row_hc; 0: uninitialized; >0: cached column count
  int nparams;
  uint8_t bkind[8];   // 0: uncached, 1: non-NaN double, 2: null, 3: bool (0/1), 4: ASCII text <= 31 bytes
  uint8_t blen[8];
  uint64_t bbits[8];
  char btxt[8][32];
  struct TsnSqlStmt2 *next;
} TsnSqlStmt2;
typedef struct TsnSqlDb { sqlite3 *db; TsnSqlStmt2 *stmts; struct TsnSqlDb *next; } TsnSqlDb;
TSN2_VAR TsnSqlDb *tsn2_sql_dbs;   // the open connections
static inline void *tsn2_sql_h(TsnV v) { return (void *)(uintptr_t)tsn2_d(v); }
static inline TsnSqlStmt2 *tsn2_sql_st(TsnV v) { return (TsnSqlStmt2 *)(uintptr_t)tsn2_d(v); }
static inline TsnV tsn2_sql_s(const char *s) { return s ? tsn2_sv(tsn2_utf8_decode((const uint8_t *)s, strlen(s), false)) : TSN2_NULL; }
// the error of the last call on db, pending: Node's { code: 'ERR_SQLITE_ERROR', errcode, errstr }
TSN2_FN TsnV tsn2_sql_err(sqlite3 *db) {
  int rc = sqlite3_extended_errcode(db);
  TsnV e = tsn2_mk_error(TSN2_E_ERROR, tsn2_sql_s(sqlite3_errmsg(db)), TSN2_UNDEF, NULL);
  tsn2_put(tsn2_o(e), "code", tsn2_cstr("ERR_SQLITE_ERROR"));
  tsn2_put(tsn2_o(e), "errcode", tsn2_num(rc));
  tsn2_put(tsn2_o(e), "errstr", tsn2_sql_s(sqlite3_errstr(rc)));
  tsn2_rethrow(e);
  return TSN2_UNDEF;
}
TSN2_FN void tsn2_sql_shut(TsnSqlDb *d) {
  for (TsnSqlStmt2 *st = d->stmts, *nx; st; st = nx) { nx = st->next; free(st); }
  d->stmts = NULL;
  sqlite3_stmt *s;
  while ((s = sqlite3_next_stmt(d->db, NULL))) sqlite3_finalize(s);
  sqlite3_close_v2(d->db);
}
TSN2_FN void tsn2_sql_atexit(void) {
  for (TsnSqlDb *d = tsn2_sql_dbs, *nx; d; d = nx) { nx = d->next; tsn2_sql_shut(d); free(d); }
  tsn2_sql_dbs = NULL;
}
TSN2_FNS TsnV __tsn2_sqlite_open(TsnV path, TsnV flags, TsnV fkey, TsnV dqs, TsnV timeout) {
  static bool hooked;
  if (!hooked) { hooked = true; atexit(tsn2_sql_atexit); }
  char *p = tsn2_node_cstr(path); sqlite3 *db = NULL;
  int rc = sqlite3_open_v2(p, &db, (int)tsn2_d(flags) | TSN2_SQL_OPEN_NOMUTEX, NULL);
  free(p);
  if (!db) tsn2_oom();
  if (rc || sqlite3_db_config(db, TSN2_SQL_DQS_DML, (int)(dqs == TSN2_TRUE), NULL) || sqlite3_db_config(db, TSN2_SQL_DQS_DDL, (int)(dqs == TSN2_TRUE), NULL)
      || sqlite3_db_config(db, TSN2_SQL_FKEY, (int)(fkey == TSN2_TRUE), NULL) || sqlite3_busy_timeout(db, (int)tsn2_d(timeout))) {
    tsn2_sql_err(db); sqlite3_close_v2(db);
    return TSN2_UNDEF;
  }
  TsnSqlDb *d = (TsnSqlDb *)calloc(1, sizeof *d); if (!d) tsn2_oom();
  d->db = db; d->next = tsn2_sql_dbs; tsn2_sql_dbs = d;
  return tsn2_num((double)(uintptr_t)db);
}
// closes the connection and finalizes its statements
TSN2_FN TsnV __tsn2_sqlite_close(TsnV h) {
  sqlite3 *db = (sqlite3 *)tsn2_sql_h(h);
  for (TsnSqlDb **d = &tsn2_sql_dbs; *d; d = &(*d)->next) {
    if ((*d)->db == db) { TsnSqlDb *x = *d; *d = x->next; tsn2_sql_shut(x); free(x); return TSN2_UNDEF; }
  }
  return TSN2_UNDEF;
}
TSN2_FN TsnV __tsn2_sqlite_exec(TsnV h, TsnV sql) {
  sqlite3 *db = (sqlite3 *)tsn2_sql_h(h); char *q = tsn2_node_cstr(sql);
  int rc = sqlite3_exec(db, q, NULL, NULL, NULL);
  free(q);
  return rc ? tsn2_sql_err(db) : TSN2_UNDEF;
}
// the statement; 0: the text has none
TSN2_FN TsnV __tsn2_sqlite_prepare(TsnV h, TsnV sql) {
  sqlite3 *db = (sqlite3 *)tsn2_sql_h(h); char *q = tsn2_node_cstr(sql); sqlite3_stmt *s = NULL;
  int rc = sqlite3_prepare_v2(db, q, -1, &s, NULL);
  free(q);
  if (rc) return tsn2_sql_err(db);
  if (!s) return tsn2_num(0);
  TsnSqlStmt2 *st = (TsnSqlStmt2 *)calloc(1, sizeof *st); if (!st) tsn2_oom();
  st->s = s;
  st->nparams = sqlite3_bind_parameter_count(s);
  for (TsnSqlDb *d = tsn2_sql_dbs; d; d = d->next) if (d->db == db) { st->owner = d; st->next = d->stmts; d->stmts = st; break; }
  return tsn2_num((double)(uintptr_t)st);
}
TSN2_FN TsnV __tsn2_sqlite_finalize(TsnV h) {
  TsnSqlStmt2 *st = tsn2_sql_st(h); if (!st) return TSN2_UNDEF;
  if (st->owner) {
    for (TsnSqlStmt2 **p = &st->owner->stmts; *p; p = &(*p)->next) if (*p == st) { *p = st->next; break; }
  }
  sqlite3_finalize(st->s);
  free(st);
  return TSN2_UNDEF;
}
// the names of the parameters (null: one without a name)
TSN2_FN TsnV __tsn2_sqlite_params(TsnV h) {
  sqlite3_stmt *s = tsn2_sql_st(h)->s; int n = sqlite3_bind_parameter_count(s);
  TsnV r = tsn2_new_arr(0, NULL);
  for (int i = 1; i <= n; i++) tsn2_arr_push1(r, tsn2_sql_s(sqlite3_bind_parameter_name(s, i)));
  return r;
}
// forgets the last run; bindings: and the bound values
TSN2_FN TsnV __tsn2_sqlite_reset(TsnV h, TsnV bindings) {
  TsnSqlStmt2 *st = tsn2_sql_st(h);
  sqlite3_reset(st->s);
  if (bindings == TSN2_TRUE) {
    memset(st->bkind, 0, sizeof st->bkind);
    sqlite3_clear_bindings(st->s);
  }
  return TSN2_UNDEF;
}
// binds parameter i (from 1): 0 done, 1 a value that cannot be bound, 2 a BigInt of more than 64 bits
TSN2_FN TsnV __tsn2_sqlite_bind(TsnV h, TsnV iv, TsnV v) {
  TsnSqlStmt2 *st = tsn2_sql_st(h);
  sqlite3_stmt *s = st->s; int i = (int)tsn2_d(iv), rc;
  bool cacheable = (i >= 1 && i <= 8 && i <= st->nparams);
  int ci = i - 1;
  if (tsn2_isnum(v)) {
    double d = tsn2_d(v);
    if (cacheable && !isnan(d)) {
      uint64_t bits; memcpy(&bits, &d, 8);
      if (st->bkind[ci] == 1 && st->bbits[ci] == bits) return tsn2_num(0);
      rc = sqlite3_bind_double(s, i, d);
      if (!rc) { st->bkind[ci] = 1; st->bbits[ci] = bits; return tsn2_num(0); }
    } else {
      if (cacheable) st->bkind[ci] = 0;
      rc = sqlite3_bind_double(s, i, d);
    }
  } else if (tsn2_isstr(v)) {
    TsnStr2 *str = tsn2_flat(tsn2_s(v));
    if (str->kind == TSN2_S1 && tsn2_ascii_run(tsn2_s1p(str), 0, str->len) == str->len) {
      const uint8_t *p = tsn2_s1p(str);
      uint32_t len = str->len;
      if (cacheable && len <= 31) {
        if (st->bkind[ci] == 4 && st->blen[ci] == len && (len == 0 || memcmp(st->btxt[ci], p, len) == 0)) return tsn2_num(0);
        rc = sqlite3_bind_text(s, i, (const char *)p, (int)len, TSN2_SQL_TRANSIENT);
        if (!rc) { st->bkind[ci] = 4; st->blen[ci] = (uint8_t)len; if (len) memcpy(st->btxt[ci], p, len); return tsn2_num(0); }
      } else {
        if (cacheable) st->bkind[ci] = 0;
        rc = sqlite3_bind_text(s, i, (const char *)p, (int)len, TSN2_SQL_TRANSIENT);
      }
    } else {
      if (cacheable) st->bkind[ci] = 0;
      size_t n; char *t = tsn2_node_utf8(v, &n);
      rc = sqlite3_bind_text(s, i, t, (int)n, TSN2_SQL_TRANSIENT);
      free(t);
    }
  } else if (v == TSN2_NULL) {
    if (cacheable && st->bkind[ci] == 2) return tsn2_num(0);
    rc = sqlite3_bind_null(s, i);
    if (!rc && cacheable) { st->bkind[ci] = 2; return tsn2_num(0); }
  } else if (v == TSN2_TRUE || v == TSN2_FALSE) {
    uint64_t bv = (uint64_t)(v == TSN2_TRUE);
    if (cacheable && st->bkind[ci] == 3 && st->bbits[ci] == bv) return tsn2_num(0);
    rc = sqlite3_bind_int(s, i, (int)bv);
    if (!rc && cacheable) { st->bkind[ci] = 3; st->bbits[ci] = bv; return tsn2_num(0); }
  } else if (tsn2_isbig(v)) {
    if (cacheable) st->bkind[ci] = 0;
    uint64_t x; tsn2_to_big64(v, &x);
    TsnBig2 *b = tsn2_b(v);
    uint64_t mag = (b->n > 0 ? b->l[0] : 0) | (b->n > 1 ? (uint64_t)b->l[1] << 32 : 0);
    if (b->n > 2 || mag > (uint64_t)INT64_MAX + (b->neg ? 1 : 0)) return tsn2_num(2);
    rc = sqlite3_bind_int64(s, i, (long long)x);
  } else if (tsn2_is_bytes(v)) {
    if (cacheable) st->bkind[ci] = 0;
    TsnTA2 *t = tsn2_ta(v); size_t n = tsn2_ta_bytes(t); rc = sqlite3_bind_blob64(s, i, n ? (const void *)tsn2_ta_ptr(t) : "", n, TSN2_SQL_TRANSIENT);
  } else return tsn2_num(1);
  if (rc) {
    memset(st->bkind, 0, sizeof st->bkind);
    return tsn2_sql_err(sqlite3_db_handle(s));
  }
  return tsn2_num(0);
}
// the next row: true, or false at the end
TSN2_FN TsnV __tsn2_sqlite_step(TsnV h) {
  sqlite3_stmt *s = tsn2_sql_st(h)->s;
  switch (sqlite3_step(s)) {
  case 100: return TSN2_TRUE;
  case 101: return TSN2_FALSE;
  default: tsn2_sql_err(sqlite3_db_handle(s)); return TSN2_UNDEF;
  }
}
TSN2_FN TsnV tsn2_sql_col(sqlite3_stmt *s, int i, bool big, TsnHC2 *u8_hc) {
  sqlite3_value *val = sqlite3_column_value(s, i);
  switch (sqlite3_value_type(val)) {
  case 1: {
    long long x = sqlite3_value_int64(val);
    if (big) return tsn2_big_of64((uint64_t)x, true);
    if (__builtin_expect(x > 9007199254740991ll || x < -9007199254740991ll, 0)) {
      char m[120]; snprintf(m, sizeof m, "Value is too large to be represented as a JavaScript number: %lld", x);
      return tsn2_bytes_err(TSN2_B_RANGE, "ERR_OUT_OF_RANGE", m);
    }
    return tsn2_num((double)x);
  }
  case 2: return tsn2_num(sqlite3_value_double(val));
  case 3: {
    const uint8_t *t = sqlite3_value_text(val);
    return tsn2_sv(tsn2_utf8_decode(t ? t : (const uint8_t *)"", (size_t)sqlite3_value_bytes(val), false));
  }
  case 4: {
    const void *bp = sqlite3_value_blob(val);
    size_t n = (size_t)sqlite3_value_bytes(val);
    TsnV r = tsn2_ta_alloc_u8_fill(u8_hc, n);
    if (n && bp) memcpy(tsn2_ta_ptr(tsn2_ta(r)), bp, n);
    return r;
  }
  default: return TSN2_NULL;
  }
}
TSN2_FN TsnHC2 *tsn2_sql_ensure_hc(TsnSqlStmt2 *st, int n) {
  if (st->hc_cols == n) return st->row_hc;
  if (st->hc_cols == -1) return NULL;
  if (n <= 0 || n > 64) { st->hc_cols = -1; return NULL; }
  TsnStr2 *keys[64];
  for (int i = 0; i < n; i++) {
    const char *name = sqlite3_column_name(st->s, i);
    if (!name) tsn2_oom();
    TsnStr2 *k = tsn2_intern_str(tsn2_utf8_decode((const uint8_t *)name, strlen(name), false));
    if (tsn2_key_private(k)) { st->hc_cols = -1; return NULL; }
    for (int j = 0; j < i; j++) if (keys[j] == k) { st->hc_cols = -1; return NULL; }  // duplicate column name: slow path
    keys[i] = k;
  }
  uint32_t cap = (uint32_t)(n < 4 ? 4 : n);
  st->row_hc = tsn2_hc_add_n(tsn2_hc_proot(cap, TSN2_K_PLAIN, NULL), (uint32_t)n, keys, NULL);
  st->hc_cols = n;
  return st->row_hc;
}
TSN2_FN TsnV tsn2_sql_build_row(TsnSqlStmt2 *st, bool big, bool arrays, TsnHC2 *u8_hc) {
  sqlite3_stmt *s = st->s;
  int n = st->hc_cols > 0 ? st->hc_cols : sqlite3_column_count(s);
  if (!arrays) {
    TsnHC2 *hc = st->hc_cols == n ? st->row_hc : tsn2_sql_ensure_hc(st, n);
    if (__builtin_expect(hc != NULL, 1)) {
      TsnV vals[64];
      for (int i = 0; i < n; i++) {
        vals[i] = tsn2_sql_col(s, i, big, u8_hc);
        if (__builtin_expect(tsn2_pend, 0)) return TSN2_UNDEF;
      }
      TsnObj2 *o = tsn2_obj_alloc(hc);
      memcpy(o->s, vals, sizeof(TsnV) * (size_t)n);
      return tsn2_ov(o);
    }
  }
  if (arrays && n >= 0 && n <= 64) {
    TsnV vals[64];
    for (int i = 0; i < n; i++) {
      vals[i] = tsn2_sql_col(s, i, big, u8_hc);
      if (__builtin_expect(tsn2_pend, 0)) return TSN2_UNDEF;
    }
    return tsn2_new_arr((uint32_t)n, vals);
  }
  TsnV r = arrays ? tsn2_new_arr(0, NULL) : __tsn2_null_object();
  for (int i = 0; i < n; i++) {
    TsnV v = tsn2_sql_col(s, i, big, u8_hc);
    if (tsn2_pend) return TSN2_UNDEF;
    if (arrays) { tsn2_arr_push1(r, v); continue; }
    const char *name = sqlite3_column_name(s, i);
    if (!name) tsn2_oom();
    TsnStr2 *k = tsn2_intern_str(tsn2_utf8_decode((const uint8_t *)name, strlen(name), false));
    int j = tsn2_hc_find(tsn2_o(r)->hc, k);
    if (j < 0) tsn2_obj_addkey(r, k, v); else { TsnV *sl = tsn2_slot(tsn2_o(r), (uint32_t)j); *sl = v; tsn2_wb(sl); }
  }
  return r;
}
// the current row: an object without a prototype, or an array; u8: Uint8Array
TSN2_FN TsnV __tsn2_sqlite_row(TsnV h, TsnV big, TsnV arrays, TsnV u8) {
  return tsn2_sql_build_row(tsn2_sql_st(h), big == TSN2_TRUE, arrays == TSN2_TRUE, tsn2_bytes_proto_h(u8));
}
// step all rows into a JS Array and reset the statement in one C call
TSN2_FN TsnV __tsn2_sqlite_all_fast(TsnV h, TsnV bigv, TsnV arraysv, TsnV u8) {
  TsnSqlStmt2 *st = tsn2_sql_st(h);
  sqlite3_stmt *s = st->s;
  bool big = bigv == TSN2_TRUE, arrays = arraysv == TSN2_TRUE;
  TsnHC2 *u8_hc = tsn2_bytes_proto_h(u8);
  TsnV sb[32];
  size_t len = 0, cap = 32;
  TsnV *rows = sb;
  for (;;) {
    int rc = sqlite3_step(s);
    if (rc == 101) break;
    if (rc != 100) {
      sqlite3_reset(s);
      if (rows != sb) free(rows);
      return tsn2_sql_err(sqlite3_db_handle(s));
    }
    TsnV row;
    if (rows == sb) {
      row = tsn2_sql_build_row(st, big, arrays, u8_hc);
    } else {
      TSN2_TMP_ROOTS(rows, len);
      row = tsn2_sql_build_row(st, big, arrays, u8_hc);
    }
    if (__builtin_expect(tsn2_pend, 0)) {
      sqlite3_reset(s);
      if (rows != sb) free(rows);
      return TSN2_UNDEF;
    }
    if (len == cap) {
      size_t ncap = cap * 2;
      if (rows == sb) {
        rows = (TsnV *)malloc(sizeof(TsnV) * ncap); if (!rows) tsn2_oom();
        memcpy(rows, sb, sizeof(TsnV) * len);
      } else {
        rows = (TsnV *)realloc(rows, sizeof(TsnV) * ncap); if (!rows) tsn2_oom();
      }
      cap = ncap;
    }
    rows[len++] = row;
  }
  sqlite3_reset(s);
  TsnV res;
  if (rows == sb) {
    res = tsn2_new_arr((uint32_t)len, rows);
  } else {
    TSN2_TMP_ROOTS(rows, len);
    res = tsn2_new_arr((uint32_t)len, rows);
    free(rows);
  }
  return res;
}
// step one row (or undefined) and reset the statement in one C call
TSN2_FN TsnV __tsn2_sqlite_get_fast(TsnV h, TsnV bigv, TsnV arraysv, TsnV u8) {
  TsnSqlStmt2 *st = tsn2_sql_st(h);
  sqlite3_stmt *s = st->s;
  int rc = sqlite3_step(s);
  if (rc == 101) { sqlite3_reset(s); return TSN2_UNDEF; }
  if (rc != 100) { sqlite3_reset(s); return tsn2_sql_err(sqlite3_db_handle(s)); }
  TsnV row = tsn2_sql_build_row(st, bigv == TSN2_TRUE, arraysv == TSN2_TRUE, tsn2_bytes_proto_h(u8));
  sqlite3_reset(s);
  return row;
}
// [changes, last inserted rowid]
TSN2_FN TsnV __tsn2_sqlite_changes(TsnV h, TsnV big) {
  sqlite3 *db = (sqlite3 *)tsn2_sql_h(h); long long c = sqlite3_changes64(db), r = sqlite3_last_insert_rowid(db);
  TsnV a[2];
  a[0] = big == TSN2_TRUE ? tsn2_big_of64((uint64_t)c, true) : tsn2_num((double)c);
  a[1] = big == TSN2_TRUE ? tsn2_big_of64((uint64_t)r, true) : tsn2_num((double)r);
  return tsn2_new_arr(2, a);
}
// [column, database, name, table, type] of each result column
TSN2_FN TsnV __tsn2_sqlite_columns(TsnV h) {
  sqlite3_stmt *s = tsn2_sql_st(h)->s; int n = sqlite3_bind_parameter_count(s); (void)n;
  int cn = sqlite3_column_count(s);
  TsnV r = tsn2_new_arr(0, NULL);
  for (int i = 0; i < cn; i++) {
    tsn2_arr_push1(r, tsn2_sql_s(sqlite3_column_origin_name(s, i))); tsn2_arr_push1(r, tsn2_sql_s(sqlite3_column_database_name(s, i)));
    tsn2_arr_push1(r, tsn2_sql_s(sqlite3_column_name(s, i))); tsn2_arr_push1(r, tsn2_sql_s(sqlite3_column_table_name(s, i)));
    tsn2_arr_push1(r, tsn2_sql_s(sqlite3_column_decltype(s, i)));
  }
  return r;
}
TSN2_FN TsnV __tsn2_sqlite_sql(TsnV h, TsnV expanded) {
  sqlite3_stmt *s = tsn2_sql_st(h)->s;
  if (expanded != TSN2_TRUE) return tsn2_sql_s(sqlite3_sql(s));
  char *e = sqlite3_expanded_sql(s);
  if (!e) tsn2_oom();
  TsnV r = tsn2_sql_s(e); sqlite3_free(e);
  return r;
}
TSN2_FN TsnV __tsn2_sqlite_in_tx(TsnV h) { return tsn2_bool(!sqlite3_get_autocommit((sqlite3 *)tsn2_sql_h(h))); }
// the file of the database `name` ("": in memory); null: no such database
TSN2_FN TsnV __tsn2_sqlite_file(TsnV h, TsnV name) {
  char *n = tsn2_node_cstr(name); TsnV r = tsn2_sql_s(sqlite3_db_filename((sqlite3 *)tsn2_sql_h(h), n)); free(n);
  return r;
}
#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC pop_options
#endif
#endif
