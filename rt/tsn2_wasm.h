// tsn2_wasm.h — the run time of WebAssembly modules translated to C when the program was compiled (src/wasm.rs), and the
// natives of lib/node/internal/webassembly.ts. Included by tsn2_node.h only for programs whose link set has "wasm".
//
// Every module the compiler found is a TsnWDef in a list, under the hash of its bytes. An instance (TsnWI) and the
// memories, tables and globals it uses are malloc'd and live until the program ends (JS objects hold them by address).
// Values are C values in wasm code; a funcref is a TsnWRef *. A linear memory is the storage of its current ArrayBuffer;
// every access is checked against the memory's size. A trap, and a JavaScript exception an imported function left
// pending, leave the wasm frames with longjmp to the call from JavaScript (tsn2_w_enter): between the two there are only
// wasm frames and tsn2_w_import's, which hold nothing to release.
#ifndef TSN2_WASM_H
#define TSN2_WASM_H
#include <setjmp.h>

typedef union TsnWV { uint32_t i; uint64_t j; float f; double d; struct TsnWRef *r; } TsnWV;
struct TsnWI;
// a function type: parameter and result types (characters i j f d r), the hash call_indirect compares, the call from JS
typedef struct TsnWFT { const char *p, *r; uint64_t sig; void (*call)(void *code, struct TsnWI *I, const TsnWV *a, TsnWV *r); } TsnWFT;
typedef struct TsnWRef { void *code; struct TsnWI *inst; const TsnWFT *ft; uint32_t idx; TsnV js; } TsnWRef;   // js: its function object, 0 not made yet
typedef struct TsnWMem { uint8_t *p; uint64_t size; uint32_t pages, max; uint64_t cap; TsnV ab; } TsnWMem;   // cap: bytes of the block at p
typedef struct TsnWTab { TsnWRef **e; uint32_t n, max; } TsnWTab;
typedef struct TsnWGlob { TsnWV v; char t; uint8_t mut; } TsnWGlob;
// fr: a reference per function of the module; imp / impref: an imported function (a JS function, or a wasm one)
typedef struct TsnWI { const struct TsnWDef *def; TsnWMem *m; TsnWTab **t; TsnWGlob **g; TsnWRef *fr; TsnV *imp; TsnWRef **impref; uint8_t *ddrop, *edrop; } TsnWI;

enum { TSN2_W_FUNC, TSN2_W_TABLE, TSN2_W_MEM, TSN2_W_GLOBAL };
typedef struct { uint32_t min, max; } TsnWLim;   // max UINT32_MAX: none
typedef struct { char t; uint8_t mut; } TsnWGT;
typedef struct { void *code; const TsnWFT *ft; } TsnWFn;
typedef struct { const char *m, *n; int kind; const TsnWFT *ft; char t; uint8_t mut; TsnWLim lim; } TsnWImp;
typedef struct { const char *n; int kind; uint32_t idx; } TsnWExp;
#define TSN2_WASM_SIMD ((const char *)1)      // status: uses SIMD
#define TSN2_WASM_INVALID ((const char *)2)   // status: not a valid module
typedef struct TsnWDef {
  uint64_t h1, h2, len; const char *status;   // status NULL: translated; else a code above or what it uses that is not supported
  struct TsnWDef *next;
  uint32_t nfuncs, nimpfuncs, nimps, nexps, ntabs, nglobs, nmems, nelems, ndatas; int64_t start; TsnWLim mem;
  const TsnWFn *fns; const TsnWImp *imps; const TsnWExp *exps; const TsnWLim *tabs; const TsnWGT *globs; void (*init)(TsnWI *I);
} TsnWDef;
TSN2_VAR TsnWDef *tsn2_wasm_defs;
TSN2_VAR TsnWV tsn2_w_mv[16];          // a wasm call's second .. last results
TSN2_VAR jmp_buf *tsn2_w_jb;           // the innermost call from JavaScript
TSN2_VAR TsnV tsn2_w_rterr;            // WebAssembly.RuntimeError

static inline void *tsn2_w_h(TsnV v) { return (void *)(uintptr_t)tsn2_d(v); }   // a handle: an address as a number
static inline TsnV tsn2_w_hv(void *p) { return tsn2_num((double)(uintptr_t)p); }
TSN2_FN void *tsn2_w_calloc(size_t n, size_t s) { void *p = calloc(n ? n : 1, s); if (!p) tsn2_oom(); return p; }

// ---- traps ----
enum { TSN2_WT_UNREACHABLE, TSN2_WT_MEM, TSN2_WT_DIV0, TSN2_WT_DIVOV, TSN2_WT_REM0, TSN2_WT_FLOAT, TSN2_WT_TABLE, TSN2_WT_SIG, TSN2_WT_ELEM };
TSN2_FN __attribute__((noreturn)) void tsn2_w_trapm(const char *m) {
  TsnV s = tsn2_sv(tsn2_str_utf8(m, strlen(m)));
  TsnV e = tsn2_construct(tsn2_w_rterr, 1, &s, tsn2_w_rterr, NULL);
  if (!tsn2_pend) tsn2_rethrow(e);
  longjmp(*tsn2_w_jb, 1);
}
TSN2_FN __attribute__((noreturn, cold)) void tsn2_w_trap(int k) {
  static const char *const m[] = { "unreachable", "memory access out of bounds", "divide by zero", "divide result unrepresentable", "remainder by zero",
    "float unrepresentable in integer range", "table index is out of bounds", "null function or function signature mismatch", "element segment out of bounds" };
  tsn2_w_trapm(m[k]);
}

// ---- instructions (src/wasm.rs `simple`: named after the wasmparser operator) ----
static inline float tsn2_w_f32(uint32_t b) { float f; memcpy(&f, &b, 4); return f; }
static inline double tsn2_w_f64(uint64_t b) { double d; memcpy(&d, &b, 8); return d; }
static inline uint32_t tsn2_w_I32ReinterpretF32(float f) { uint32_t b; memcpy(&b, &f, 4); return b; }
static inline uint64_t tsn2_w_I64ReinterpretF64(double d) { uint64_t b; memcpy(&b, &d, 8); return b; }
static inline float tsn2_w_F32ReinterpretI32(uint32_t b) { return tsn2_w_f32(b); }
static inline double tsn2_w_F64ReinterpretI64(uint64_t b) { return tsn2_w_f64(b); }

static inline uint8_t *tsn2_w_at(TsnWMem *M, uint32_t a, uint32_t off, uint32_t n) {
  uint64_t x = (uint64_t)a + off;
  if (__builtin_expect(x + n > M->size, 0)) tsn2_w_trap(TSN2_WT_MEM);
  return M->p + x;
}
#define TSN2_W_LOAD(name, R, T) static inline R tsn2_w_##name(TsnWMem *M, uint32_t a, uint32_t off) { T x; memcpy(&x, tsn2_w_at(M, a, off, sizeof x), sizeof x); return (R)x; }
#define TSN2_W_STORE(name, V, T) static inline void tsn2_w_##name(TsnWMem *M, uint32_t a, uint32_t off, V v) { T x = (T)v; memcpy(tsn2_w_at(M, a, off, sizeof x), &x, sizeof x); }
TSN2_W_LOAD(I32Load, uint32_t, uint32_t) TSN2_W_LOAD(I64Load, uint64_t, uint64_t) TSN2_W_LOAD(F32Load, float, float) TSN2_W_LOAD(F64Load, double, double)
TSN2_W_LOAD(I32Load8S, uint32_t, int8_t) TSN2_W_LOAD(I32Load8U, uint32_t, uint8_t) TSN2_W_LOAD(I32Load16S, uint32_t, int16_t) TSN2_W_LOAD(I32Load16U, uint32_t, uint16_t)
TSN2_W_LOAD(I64Load8S, uint64_t, int8_t) TSN2_W_LOAD(I64Load8U, uint64_t, uint8_t) TSN2_W_LOAD(I64Load16S, uint64_t, int16_t) TSN2_W_LOAD(I64Load16U, uint64_t, uint16_t)
TSN2_W_LOAD(I64Load32S, uint64_t, int32_t) TSN2_W_LOAD(I64Load32U, uint64_t, uint32_t)
TSN2_W_STORE(I32Store, uint32_t, uint32_t) TSN2_W_STORE(I64Store, uint64_t, uint64_t) TSN2_W_STORE(F32Store, float, float) TSN2_W_STORE(F64Store, double, double)
TSN2_W_STORE(I32Store8, uint32_t, uint8_t) TSN2_W_STORE(I32Store16, uint32_t, uint16_t)
TSN2_W_STORE(I64Store8, uint64_t, uint8_t) TSN2_W_STORE(I64Store16, uint64_t, uint16_t) TSN2_W_STORE(I64Store32, uint64_t, uint32_t)

#define TSN2_W_BIN(name, R, T, e) static inline R tsn2_w_##name(T a, T b) { return (R)(e); }
#define TSN2_W_UN(name, R, T, e) static inline R tsn2_w_##name(T a) { return (R)(e); }
#define TSN2_W_INT(N, U, S, B) \
  TSN2_W_UN(N##Eqz, uint32_t, U, a == 0) TSN2_W_BIN(N##Eq, uint32_t, U, a == b) TSN2_W_BIN(N##Ne, uint32_t, U, a != b) \
  TSN2_W_BIN(N##LtS, uint32_t, U, (S)a < (S)b) TSN2_W_BIN(N##LtU, uint32_t, U, a < b) TSN2_W_BIN(N##GtS, uint32_t, U, (S)a > (S)b) TSN2_W_BIN(N##GtU, uint32_t, U, a > b) \
  TSN2_W_BIN(N##LeS, uint32_t, U, (S)a <= (S)b) TSN2_W_BIN(N##LeU, uint32_t, U, a <= b) TSN2_W_BIN(N##GeS, uint32_t, U, (S)a >= (S)b) TSN2_W_BIN(N##GeU, uint32_t, U, a >= b) \
  TSN2_W_BIN(N##Add, U, U, a + b) TSN2_W_BIN(N##Sub, U, U, a - b) TSN2_W_BIN(N##Mul, U, U, a * b) \
  TSN2_W_BIN(N##And, U, U, a & b) TSN2_W_BIN(N##Or, U, U, a | b) TSN2_W_BIN(N##Xor, U, U, a ^ b) \
  TSN2_W_BIN(N##Shl, U, U, a << (b & (B - 1))) TSN2_W_BIN(N##ShrU, U, U, a >> (b & (B - 1))) TSN2_W_BIN(N##ShrS, U, U, (S)a >> (b & (B - 1))) \
  TSN2_W_BIN(N##Rotl, U, U, (a << (b & (B - 1))) | (a >> ((0 - b) & (B - 1)))) TSN2_W_BIN(N##Rotr, U, U, (a >> (b & (B - 1))) | (a << ((0 - b) & (B - 1)))) \
  static inline U tsn2_w_##N##DivU(U a, U b) { if (!b) tsn2_w_trap(TSN2_WT_DIV0); return a / b; } \
  static inline U tsn2_w_##N##RemU(U a, U b) { if (!b) tsn2_w_trap(TSN2_WT_REM0); return a % b; } \
  static inline U tsn2_w_##N##DivS(U a, U b) { if (!b) tsn2_w_trap(TSN2_WT_DIV0); if (b == (U)-1 && a == (U)1 << (B - 1)) tsn2_w_trap(TSN2_WT_DIVOV); return (U)((S)a / (S)b); } \
  static inline U tsn2_w_##N##RemS(U a, U b) { if (!b) tsn2_w_trap(TSN2_WT_REM0); return b == (U)-1 ? 0 : (U)((S)a % (S)b); } \
  TSN2_W_UN(N##Extend8S, U, U, (S)(int8_t)a) TSN2_W_UN(N##Extend16S, U, U, (S)(int16_t)a)
TSN2_W_INT(I32, uint32_t, int32_t, 32)
TSN2_W_INT(I64, uint64_t, int64_t, 64)
TSN2_W_UN(I32Clz, uint32_t, uint32_t, a ? __builtin_clz(a) : 32) TSN2_W_UN(I32Ctz, uint32_t, uint32_t, a ? __builtin_ctz(a) : 32) TSN2_W_UN(I32Popcnt, uint32_t, uint32_t, __builtin_popcount(a))
TSN2_W_UN(I64Clz, uint64_t, uint64_t, a ? __builtin_clzll(a) : 64) TSN2_W_UN(I64Ctz, uint64_t, uint64_t, a ? __builtin_ctzll(a) : 64) TSN2_W_UN(I64Popcnt, uint64_t, uint64_t, __builtin_popcountll(a))
TSN2_W_UN(I64Extend32S, uint64_t, uint64_t, (int64_t)(int32_t)a)
TSN2_W_UN(I32WrapI64, uint32_t, uint64_t, a) TSN2_W_UN(I64ExtendI32S, uint64_t, uint32_t, (int64_t)(int32_t)a) TSN2_W_UN(I64ExtendI32U, uint64_t, uint32_t, a)

#define TSN2_W_FLOAT(N, T, f) \
  TSN2_W_BIN(N##Eq, uint32_t, T, a == b) TSN2_W_BIN(N##Ne, uint32_t, T, a != b) TSN2_W_BIN(N##Lt, uint32_t, T, a < b) TSN2_W_BIN(N##Gt, uint32_t, T, a > b) TSN2_W_BIN(N##Le, uint32_t, T, a <= b) TSN2_W_BIN(N##Ge, uint32_t, T, a >= b) \
  TSN2_W_BIN(N##Add, T, T, a + b) TSN2_W_BIN(N##Sub, T, T, a - b) TSN2_W_BIN(N##Mul, T, T, a * b) TSN2_W_BIN(N##Div, T, T, a / b) \
  TSN2_W_BIN(N##Min, T, T, a != a || b != b ? a + b : a == b ? (__builtin_signbit(a) ? a : b) : a < b ? a : b) \
  TSN2_W_BIN(N##Max, T, T, a != a || b != b ? a + b : a == b ? (__builtin_signbit(a) ? b : a) : a > b ? a : b) \
  TSN2_W_BIN(N##Copysign, T, T, __builtin_copysign##f(a, b)) TSN2_W_UN(N##Abs, T, T, __builtin_fabs##f(a)) TSN2_W_UN(N##Neg, T, T, -a) \
  TSN2_W_UN(N##Ceil, T, T, __builtin_ceil##f(a)) TSN2_W_UN(N##Floor, T, T, __builtin_floor##f(a)) TSN2_W_UN(N##Trunc, T, T, __builtin_trunc##f(a)) TSN2_W_UN(N##Nearest, T, T, __builtin_rint##f(a)) TSN2_W_UN(N##Sqrt, T, T, __builtin_sqrt##f(a)) \
  TSN2_W_UN(N##ConvertI32S, T, uint32_t, (int32_t)a) TSN2_W_UN(N##ConvertI32U, T, uint32_t, a) TSN2_W_UN(N##ConvertI64S, T, uint64_t, (int64_t)a) TSN2_W_UN(N##ConvertI64U, T, uint64_t, a)
TSN2_W_FLOAT(F32, float, f)
TSN2_W_FLOAT(F64, double, )
TSN2_W_UN(F32DemoteF64, float, double, a) TSN2_W_UN(F64PromoteF32, double, float, a)
// float -> integer: lo / hi bound the values that fit (lo inclusive or exclusive as `cmp` says)
#define TSN2_W_TRUNC(name, sat, R, I, T, cmp, lo, hi, minv, maxv) \
  static inline R tsn2_w_##name(T a) { if (!(a cmp lo && a < hi)) tsn2_w_trap(TSN2_WT_FLOAT); return (R)(I)a; } \
  static inline R tsn2_w_##sat(T a) { return a != a ? 0 : !(a cmp lo) ? (R)minv : !(a < hi) ? (R)maxv : (R)(I)a; }
TSN2_W_TRUNC(I32TruncF32S, I32TruncSatF32S, uint32_t, int32_t, float, >=, -0x1p31f, 0x1p31f, INT32_MIN, INT32_MAX)
TSN2_W_TRUNC(I32TruncF32U, I32TruncSatF32U, uint32_t, uint32_t, float, >, -1.0f, 0x1p32f, 0, UINT32_MAX)
TSN2_W_TRUNC(I32TruncF64S, I32TruncSatF64S, uint32_t, int32_t, double, >, -2147483649.0, 0x1p31, INT32_MIN, INT32_MAX)
TSN2_W_TRUNC(I32TruncF64U, I32TruncSatF64U, uint32_t, uint32_t, double, >, -1.0, 0x1p32, 0, UINT32_MAX)
TSN2_W_TRUNC(I64TruncF32S, I64TruncSatF32S, uint64_t, int64_t, float, >=, -0x1p63f, 0x1p63f, INT64_MIN, INT64_MAX)
TSN2_W_TRUNC(I64TruncF32U, I64TruncSatF32U, uint64_t, uint64_t, float, >, -1.0f, 0x1p64f, 0, UINT64_MAX)
TSN2_W_TRUNC(I64TruncF64S, I64TruncSatF64S, uint64_t, int64_t, double, >=, -0x1p63, 0x1p63, INT64_MIN, INT64_MAX)
TSN2_W_TRUNC(I64TruncF64U, I64TruncSatF64U, uint64_t, uint64_t, double, >, -1.0, 0x1p64, 0, UINT64_MAX)

// ---- tables ----
// call_indirect: the function at i, of the type with hash sig
static inline TsnWRef *tsn2_w_ref(TsnWTab *t, uint32_t i, uint64_t sig) {
  if (__builtin_expect(i >= t->n, 0)) tsn2_w_trap(TSN2_WT_TABLE);
  TsnWRef *r = t->e[i];
  if (__builtin_expect(!r || r->ft->sig != sig, 0)) tsn2_w_trap(TSN2_WT_SIG);
  return r;
}
static inline TsnWRef **tsn2_w_elem(TsnWTab *t, uint32_t i) { if (i >= t->n) tsn2_w_trap(TSN2_WT_TABLE); return &t->e[i]; }
TSN2_FN uint32_t tsn2_w_table_grow(TsnWTab *t, uint32_t n, TsnWRef *v) {
  uint32_t old = t->n; uint64_t k = (uint64_t)old + n;
  if (k > t->max || k > 10000000) return UINT32_MAX;   // (V8's limit of table entries)
  TsnWRef **e = (TsnWRef **)realloc(t->e, sizeof *e * (k ? k : 1));
  if (!e) return UINT32_MAX;
  for (uint64_t i = old; i < k; i++) e[i] = v;
  t->e = e; t->n = (uint32_t)k;
  return old;
}
TSN2_FN TsnWTab *tsn2_w_table_new(uint32_t min, uint32_t max) {
  TsnWTab *t = (TsnWTab *)tsn2_w_calloc(1, sizeof *t);
  t->e = (TsnWRef **)tsn2_w_calloc(min, sizeof *t->e); t->n = min; t->max = max;
  return t;
}
TSN2_FN void tsn2_w_table_fill(TsnWTab *t, uint32_t i, TsnWRef *v, uint32_t n) {
  if ((uint64_t)i + n > t->n) tsn2_w_trap(TSN2_WT_TABLE);
  while (n--) t->e[i++] = v;
}
TSN2_FN void tsn2_w_table_copy(TsnWTab *d, TsnWTab *s, uint32_t di, uint32_t si, uint32_t n) {
  if ((uint64_t)di + n > d->n || (uint64_t)si + n > s->n) tsn2_w_trap(TSN2_WT_TABLE);
  memmove(d->e + di, s->e + si, sizeof *d->e * n);
}
TSN2_FN void tsn2_w_table_init(TsnWI *I, TsnWTab *t, const uint32_t *seg, uint32_t len, uint32_t di, uint32_t si, uint32_t n) {
  if ((uint64_t)di + n > t->n) tsn2_w_trap(TSN2_WT_TABLE);
  if ((uint64_t)si + n > len) tsn2_w_trap(TSN2_WT_ELEM);
  for (uint32_t k = 0; k < n; k++) t->e[di + k] = seg[si + k] == UINT32_MAX ? NULL : &I->fr[seg[si + k]];
}

// ---- memories ----
#define TSN2_W_PAGE 65536u
#define TSN2_W_MAXPAGES 32768u   // a memory here stays within 2 GiB (growing further fails, as the specification allows)
TSN2_FN TsnV tsn2_w_abuf(uint8_t *p, uint64_t len) {
  TsnAB2 *a = (TsnAB2 *)tsn2_bytes_obj(sizeof(TsnAB2));
  a->hc = tsn2_abuf_hc; a->s0 = TSN2_UNDEF; a->p = p; a->len = len;
  return tsn2_ov((TsnObj2 *)a);
}
TSN2_FN TsnWMem *tsn2_w_mem_new(uint32_t min, uint32_t max) {
  TsnWMem *M = (TsnWMem *)tsn2_w_calloc(1, sizeof *M);
  M->ab = TSN2_UNDEF; tsn2_gc_root(&M->ab);
  M->pages = min; M->max = max; M->size = M->cap = (uint64_t)min * TSN2_W_PAGE;
  uint8_t *p = (uint8_t *)tsn2_alloc_old(TSN2_GK_RAW, M->size ? M->size : 1, true);   // zeroed, non-moving old space (M->p cached in malloc)
  M->ab = tsn2_w_abuf(p, M->size); M->p = p;
  return M;
}
// an ArrayBuffer whose memory has grown: no bytes any more, in it or in its views (found by walking the heap, only when it
// ever had one)
TSN2_FN void tsn2_w_detach(TsnV v) {
  TsnAB2 *a = tsn2_abuf(v);
  a->p = NULL; a->len = 0; a->detached = 1;
  if (!a->viewed) return;
  tsn2_gc_collect(true);   // afterwards blocks tile [lo, hi)
  for (char *h = tsn2_gc.lo; h < tsn2_gc.hi;) {
    TsnGcHdr2 *hd = (TsnGcHdr2 *)(void *)h;
    TsnTA2 *t = (TsnTA2 *)(void *)(h + 8);
    if (hd->kind == TSN2_GK_OBJ && t->hc && t->hc->kind == TSN2_K_BYTES && t->ab == v) t->off = t->len = 0;
    h += ((size_t)hd->words + 1) * 8;
  }
  for (size_t i = 0; i < tsn2_gc.npinned; i++) {
    TsnGcHdr2 *hd = (TsnGcHdr2 *)(void *)tsn2_gc.pinned[i];
    TsnTA2 *t = (TsnTA2 *)(void *)(hd + 1);
    if (hd->kind == TSN2_GK_OBJ && t->hc && t->hc->kind == TSN2_K_BYTES && t->ab == v) t->off = t->len = 0;
  }
}
TSN2_FN uint32_t tsn2_w_mem_grow(TsnWMem *M, uint32_t n) {
  uint64_t np = (uint64_t)M->pages + n; uint32_t old = M->pages, lim = M->max < TSN2_W_MAXPAGES ? M->max : TSN2_W_MAXPAGES;
  if (np > lim) return UINT32_MAX;
  uint64_t size = np * TSN2_W_PAGE;
  uint8_t *p = M->p;
  if (size > M->cap) {   // some room, so that growing page by page stays linear
    uint64_t cp = np + (np / 4 > 16 ? np / 4 : 16); if (cp > lim) cp = lim;
    p = (uint8_t *)tsn2_alloc_old(TSN2_GK_RAW, cp * TSN2_W_PAGE, true);
    memcpy(p, M->p, M->size);
    M->cap = cp * TSN2_W_PAGE;
  }
  TsnV was = M->ab;
  M->ab = tsn2_w_abuf(p, size); M->p = p; M->pages = (uint32_t)np; M->size = size;
  tsn2_w_detach(was);
  return old;
}
TSN2_FN void tsn2_w_mem_copy(TsnWMem *M, uint32_t d, uint32_t s, uint32_t n) {
  if ((uint64_t)d + n > M->size || (uint64_t)s + n > M->size) tsn2_w_trap(TSN2_WT_MEM);
  memmove(M->p + d, M->p + s, n);
}
TSN2_FN void tsn2_w_mem_fill(TsnWMem *M, uint32_t d, uint32_t v, uint32_t n) {
  if ((uint64_t)d + n > M->size) tsn2_w_trap(TSN2_WT_MEM);
  memset(M->p + d, (int)(v & 255), n);
}
TSN2_FN void tsn2_w_mem_init(TsnWMem *M, const uint8_t *seg, uint32_t len, uint32_t d, uint32_t s, uint32_t n) {
  if ((uint64_t)d + n > M->size || (uint64_t)s + n > len) tsn2_w_trap(TSN2_WT_MEM);
  memcpy(M->p + d, seg + s, n);
}
// the active segments of an instance being made (index k, n items at off)
TSN2_FN void tsn2_w_data(TsnWI *I, uint32_t k, const uint8_t *seg, uint32_t n, uint32_t off) {
  if ((uint64_t)off + n > I->m->size) {
    char m[160]; snprintf(m, sizeof m, "data segment %u is out of bounds (offset %u, length %u, memory size %llu)", k, off, n, (unsigned long long)I->m->size);
    tsn2_w_trapm(m);
  }
  memcpy(I->m->p + off, seg, n);
  I->ddrop[k] = 1;
}
TSN2_FN void tsn2_w_elems(TsnWI *I, uint32_t t, uint32_t k, const uint32_t *seg, uint32_t n, uint32_t off) {
  tsn2_w_table_init(I, I->t[t], seg, n, off, 0, n);
  I->edrop[k] = 1;
}

// ---- values and calls ----
TSN2_FN TsnV tsn2_w_call(struct TsnFn2 *self, TsnV t, int argc, const TsnV *argv);
// a wasm function's reference; NULL: v is not one
TSN2_FN TsnWRef *tsn2_w_of(TsnV v) {
  if (!tsn2_isfn(v)) return NULL;
  TsnFn2 *f = (TsnFn2 *)tsn2_o(v);
  return f->code == tsn2_w_call ? (TsnWRef *)tsn2_w_h(f->env[0]) : NULL;
}
// its function object: one per function
TSN2_FN TsnV tsn2_w_fn(TsnWRef *r) {
  if (!r->js) {
    char nm[16]; snprintf(nm, sizeof nm, "%u", r->idx);
    TsnV h = tsn2_w_hv(r);
    r->js = tsn2_closure_v(tsn2_w_call, strdup(nm), 1, &h);
    tsn2_fn_setlen((TsnFn2 *)tsn2_o(r->js), (double)strlen(r->ft->p));
    tsn2_gc_root(&r->js);
  }
  return r->js;
}
TSN2_FN TsnV tsn2_w_to_js(char t, TsnWV v) {
  switch (t) {
  case 'i': return tsn2_num((int32_t)v.i);
  case 'j': return tsn2_big_of64(v.j, true);
  case 'f': return tsn2_num(v.f);
  case 'd': return tsn2_num(v.d);
  default: return v.r ? tsn2_w_fn(v.r) : TSN2_NULL;
  }
}
// false: an exception is pending
TSN2_FN bool tsn2_w_from_js(char t, TsnV v, TsnWV *o) {
  if (t == 'j') return tsn2_to_big64(v, &o->j);
  if (t == 'r') {
    o->r = v == TSN2_NULL ? NULL : tsn2_w_of(v);
    if (!o->r && v != TSN2_NULL) { tsn2_raise(TSN2_E_TYPE, "type incompatibility when transforming from/to JS"); return false; }
    return true;
  }
  double d = tsn2_tonum(v);
  if (tsn2_pend) return false;
  if (t == 'i') o->i = (uint32_t)tsn2_toi32(d); else if (t == 'f') o->f = (float)d; else o->d = d;
  return true;
}
TSN2_FN __attribute__((noinline)) bool tsn2_w_enter(void (*go)(void *), void *x) {
  jmp_buf jb; jmp_buf *volatile prev = tsn2_w_jb;
  tsn2_w_jb = &jb;
  bool ok = !_setjmp(jb);
  if (ok) go(x);
  tsn2_w_jb = prev;
  return !tsn2_pend;
}
typedef struct { TsnWRef *r; const TsnWV *a; TsnWV *res; } TsnWCall;
TSN2_FN void tsn2_w_go(void *x) { TsnWCall *c = (TsnWCall *)x; c->r->ft->call(c->r->code, c->r->inst, c->a, c->res); }
// JavaScript calls a wasm function
TSN2_FN TsnV tsn2_w_call(struct TsnFn2 *self, TsnV t, int argc, const TsnV *argv) {
  (void)t;
  TsnWRef *r = (TsnWRef *)tsn2_w_h(self->env[0]);
  size_t np = strlen(r->ft->p), nr = strlen(r->ft->r);
  TsnWV small[16], *a = np <= 16 ? small : (TsnWV *)malloc(sizeof *a * np), res[17];
  TsnV out = TSN2_UNDEF;
  for (size_t k = 0; k < np; k++) if (!tsn2_w_from_js(r->ft->p[k], (int)k < argc ? argv[k] : TSN2_UNDEF, &a[k])) goto done;
  TsnWCall c = { r, a, res };
  if (!tsn2_w_enter(tsn2_w_go, &c)) goto done;
  if (nr == 1) out = tsn2_w_to_js(r->ft->r[0], res[0]);
  else if (nr > 1) {
    TsnV vs[16];
    for (size_t k = 0; k < nr; k++) vs[k] = tsn2_w_to_js(r->ft->r[k], res[k]);
    out = tsn2_new_arr((uint32_t)nr, vs);
  }
done:
  if (a != small) free(a);
  return out;
}
// wasm calls the module's imported function k
TSN2_FN void tsn2_w_import(TsnWI *I, uint32_t k, const TsnWFT *ft, const TsnWV *a, TsnWV *r) {
  TsnWRef *w = I->impref[k];
  if (w) { ft->call(w->code, w->inst, a, r); return; }
  size_t np = strlen(ft->p), nr = strlen(ft->r);
  TsnV vs[np + 1];
  for (size_t j = 0; j < np; j++) vs[j] = tsn2_w_to_js(ft->p[j], a[j]);
  TsnV v = tsn2_call(I->imp[k], TSN2_UNDEF, (int)np, vs);
  if (tsn2_pend) longjmp(*tsn2_w_jb, 1);
  if (nr == 1) tsn2_w_from_js(ft->r[0], v, &r[0]);
  else if (nr > 1) {
    TsnV rec = tsn2_get_iterator(v); if (tsn2_pend) longjmp(*tsn2_w_jb, 1);
    v = tsn2_iter_rest(rec); if (tsn2_pend) longjmp(*tsn2_w_jb, 1);
    TsnArr2 *l = (TsnArr2 *)tsn2_o(v);
    if (l->len != nr) tsn2_raise(TSN2_E_TYPE, "multi-return length mismatch");
    for (size_t j = 0; j < nr && !tsn2_pend; j++) tsn2_w_from_js(ft->r[j], tsn2_arr_get(l, (uint32_t)j), &r[j]);
  }
  if (tsn2_pend) longjmp(*tsn2_w_jb, 1);
}

// ---- natives (lib/node/internal/webassembly.ts) ----
TSN2_FN TsnV __tsn2_wasm_init(TsnV rterr) { tsn2_w_rterr = rterr; return TSN2_UNDEF; }
// the module with these bytes: its handle; 0 none known; -1 one using SIMD; -2 not a valid module; a string: what it uses
// that is not supported; undefined: v is not a buffer
TSN2_FN TsnV __tsn2_wasm_find(TsnV v) {
  const uint8_t *p; size_t n;
  if (tsn2_is_abuf(v)) { p = tsn2_abuf(v)->p; n = tsn2_abuf(v)->len; }
  else if (tsn2_is_bytes(v)) { p = tsn2_ta_ptr(tsn2_ta(v)); n = tsn2_ta_bytes(tsn2_ta(v)); }
  else return TSN2_UNDEF;
  uint64_t a = 0xcbf29ce484222325ull, c = 0x9e3779b97f4a7c15ull;   // src/wasm.rs `hash`
  for (size_t i = 0; i < n; i++) {
    a = (a ^ p[i]) * 0x100000001b3ull;
    c = ((c << 5 | c >> 59) ^ p[i]) * 0xff51afd7ed558ccdull;
  }
  for (TsnWDef *d = tsn2_wasm_defs; d; d = d->next) {
    if (d->h1 != a || d->h2 != c || d->len != n) continue;
    if (!d->status) return tsn2_w_hv(d);
    if (d->status == TSN2_WASM_SIMD) return tsn2_num(-1);
    if (d->status == TSN2_WASM_INVALID) return tsn2_num(-2);
    return tsn2_sv(tsn2_str_utf8(d->status, strlen(d->status)));
  }
  return tsn2_num(0);
}
static inline TsnV tsn2_w_str(const char *s) { return tsn2_sv(tsn2_str_utf8(s, strlen(s))); }
// [module, name, kind, ...] of the imports / [name, kind, ...] of the exports
TSN2_FN TsnV __tsn2_wasm_imports(TsnV dv) {
  TsnWDef *d = (TsnWDef *)tsn2_w_h(dv);
  TsnV *vs = (TsnV *)tsn2_w_calloc(3 * d->nimps, sizeof *vs);
  TSN2_TMP_ROOTS(vs, 3 * (size_t)d->nimps);
  for (uint32_t i = 0; i < d->nimps; i++) { vs[3 * i] = tsn2_w_str(d->imps[i].m); vs[3 * i + 1] = tsn2_w_str(d->imps[i].n); vs[3 * i + 2] = tsn2_num(d->imps[i].kind); }
  TsnV r = tsn2_new_arr(3 * d->nimps, vs); free(vs);
  return r;
}
TSN2_FN TsnV __tsn2_wasm_exports(TsnV dv) {
  TsnWDef *d = (TsnWDef *)tsn2_w_h(dv);
  TsnV *vs = (TsnV *)tsn2_w_calloc(2 * d->nexps, sizeof *vs);
  TSN2_TMP_ROOTS(vs, 2 * (size_t)d->nexps);
  for (uint32_t i = 0; i < d->nexps; i++) { vs[2 * i] = tsn2_w_str(d->exps[i].n); vs[2 * i + 1] = tsn2_num(d->exps[i].kind); }
  TsnV r = tsn2_new_arr(2 * d->nexps, vs); free(vs);
  return r;
}
TSN2_FN TsnV __tsn2_wasm_new(TsnV dv) {
  TsnWDef *d = (TsnWDef *)tsn2_w_h(dv);
  TsnWI *I = (TsnWI *)tsn2_w_calloc(1, sizeof *I);
  I->def = d;
  I->t = (TsnWTab **)tsn2_w_calloc(d->ntabs, sizeof *I->t);
  I->g = (TsnWGlob **)tsn2_w_calloc(d->nglobs, sizeof *I->g);
  I->fr = (TsnWRef *)tsn2_w_calloc(d->nfuncs, sizeof *I->fr);
  I->imp = (TsnV *)tsn2_w_calloc(d->nimpfuncs, sizeof *I->imp);
  I->impref = (TsnWRef **)tsn2_w_calloc(d->nimpfuncs, sizeof *I->impref);
  I->ddrop = (uint8_t *)tsn2_w_calloc(d->ndatas, 1);
  I->edrop = (uint8_t *)tsn2_w_calloc(d->nelems, 1);
  for (uint32_t i = 0; i < d->nfuncs; i++) { I->fr[i].code = d->fns[i].code; I->fr[i].inst = I; I->fr[i].ft = d->fns[i].ft; I->fr[i].idx = i; }
  return tsn2_w_hv(I);
}
// import i is v (a JS function; the handle of a memory / table / global; a number / BigInt for a constant global): "" or
// what is wrong with it
TSN2_FN TsnV __tsn2_wasm_link(TsnV iv, TsnV kv, TsnV v, TsnV plain) {
  TsnWI *I = (TsnWI *)tsn2_w_h(iv); uint32_t k = (uint32_t)tsn2_d(kv), at = 0;
  const TsnWImp *m = &I->def->imps[k];
  for (uint32_t j = 0; j < k; j++) at += I->def->imps[j].kind == m->kind;
  char b[200]; b[0] = 0;
  switch (m->kind) {
  case TSN2_W_FUNC: {
    TsnWRef *r = tsn2_w_of(v);
    if (r && r->ft->sig != m->ft->sig) return tsn2_w_str("imported function does not match the expected type");
    if (r) { I->impref[at] = r; I->fr[at] = *r; }
    else { I->imp[at] = v; tsn2_gc_root(&I->imp[at]); }
    break;
  }
  case TSN2_W_TABLE: {
    TsnWTab *t = (TsnWTab *)tsn2_w_h(v);
    if (t->n < m->lim.min) snprintf(b, sizeof b, "table import %u is smaller than initial %u, got %u", k, m->lim.min, t->n);
    else if (m->lim.max != UINT32_MAX && t->max == UINT32_MAX) snprintf(b, sizeof b, "table import %u has no maximum length; required: %u", k, m->lim.max);
    else if (t->max > m->lim.max) snprintf(b, sizeof b, "table import %u has a larger maximum size %x than the module's declared maximum %u", k, t->max, m->lim.max);
    I->t[at] = t;
    break;
  }
  case TSN2_W_MEM: {
    TsnWMem *M = (TsnWMem *)tsn2_w_h(v);
    if (M->pages < m->lim.min) snprintf(b, sizeof b, "memory import has %u pages which is smaller than the declared initial of %u", M->pages, m->lim.min);
    else if (m->lim.max != UINT32_MAX && M->max == UINT32_MAX) snprintf(b, sizeof b, "memory import has no maximum limit, expected at most %u", UINT32_MAX);
    else if (M->max > m->lim.max) snprintf(b, sizeof b, "memory import has a larger maximum size %u than the module's declared maximum %u", M->max, m->lim.max);
    I->m = M;
    break;
  }
  default:
    if (plain == TSN2_TRUE) {
      if (m->mut) return tsn2_w_str("imported mutable global must be a WebAssembly.Global object");
      if (m->t == 'j' ? !tsn2_isbig(v) : m->t == 'r' ? v != TSN2_NULL && !tsn2_w_of(v) : !tsn2_isnum(v)) {
        return tsn2_w_str(m->t == 'j' ? "global import must be a BigInt" : m->t == 'r' ? "imported funcref global must be null or WebAssembly function (type 'funcref') object" : "global import must be a number, valid Wasm reference, or WebAssembly.Global object");
      }
      TsnWGlob *g = (TsnWGlob *)tsn2_w_calloc(1, sizeof *g);
      g->t = m->t; tsn2_w_from_js(m->t, v, &g->v);
      I->g[at] = g;
    } else {
      TsnWGlob *g = (TsnWGlob *)tsn2_w_h(v);
      if (g->mut != m->mut) return tsn2_w_str("imported global does not match the expected mutability");
      if (g->t != m->t) return tsn2_w_str("imported global does not match the expected type");
      I->g[at] = g;
    }
  }
  return tsn2_w_str(b);
}
TSN2_FN void tsn2_w_start(void *x) {
  TsnWI *I = (TsnWI *)x;
  I->def->init(I);
  if (I->def->start >= 0) { TsnWRef *r = &I->fr[I->def->start]; r->ft->call(r->code, r->inst, NULL, NULL); }
}
// makes what was not imported, runs the segments and the start function
TSN2_FN TsnV __tsn2_wasm_run(TsnV iv) {
  TsnWI *I = (TsnWI *)tsn2_w_h(iv);
  const TsnWDef *d = I->def;
  for (uint32_t i = 0; i < d->ntabs; i++) if (!I->t[i]) I->t[i] = tsn2_w_table_new(d->tabs[i].min, d->tabs[i].max);
  for (uint32_t i = 0; i < d->nglobs; i++) if (!I->g[i]) { I->g[i] = (TsnWGlob *)tsn2_w_calloc(1, sizeof(TsnWGlob)); I->g[i]->t = d->globs[i].t; I->g[i]->mut = d->globs[i].mut; }
  if (d->nmems && !I->m) {
    if (d->mem.min > TSN2_W_MAXPAGES) { tsn2_raise(TSN2_E_RANGE, "WebAssembly.Instance(): Out of memory: Cannot allocate Wasm memory for new instance"); return TSN2_UNDEF; }
    I->m = tsn2_w_mem_new(d->mem.min, d->mem.max);
  }
  tsn2_w_enter(tsn2_w_start, I);
  return TSN2_UNDEF;
}
// export k: a function, or the handle of a table / memory / global
TSN2_FN TsnV __tsn2_wasm_export(TsnV iv, TsnV kv) {
  TsnWI *I = (TsnWI *)tsn2_w_h(iv);
  const TsnWExp *x = &I->def->exps[(uint32_t)tsn2_d(kv)];
  switch (x->kind) {
  case TSN2_W_FUNC: return tsn2_w_fn(x->idx < I->def->nimpfuncs && I->impref[x->idx] ? I->impref[x->idx] : &I->fr[x->idx]);
  case TSN2_W_TABLE: return tsn2_w_hv(I->t[x->idx]);
  case TSN2_W_MEM: return tsn2_w_hv(I->m);
  default: return tsn2_w_hv(I->g[x->idx]);
  }
}
TSN2_FN TsnV __tsn2_wasm_mem_new(TsnV min, TsnV max) { return tsn2_d(min) > TSN2_W_MAXPAGES ? tsn2_num(0) : tsn2_w_hv(tsn2_w_mem_new((uint32_t)tsn2_d(min), (uint32_t)tsn2_d(max))); }
TSN2_FN TsnV __tsn2_wasm_mem_buffer(TsnV h) { return ((TsnWMem *)tsn2_w_h(h))->ab; }
TSN2_FN TsnV __tsn2_wasm_mem_max(TsnV h) { TsnWMem *M = (TsnWMem *)tsn2_w_h(h); return tsn2_num((double)M->max); }
TSN2_FN TsnV __tsn2_wasm_mem_grow(TsnV h, TsnV n) { uint32_t r = tsn2_w_mem_grow((TsnWMem *)tsn2_w_h(h), (uint32_t)tsn2_d(n)); return tsn2_num(r == UINT32_MAX ? -1 : (double)r); }
TSN2_FN TsnV __tsn2_wasm_table_new(TsnV min, TsnV max) { return tsn2_w_hv(tsn2_w_table_new((uint32_t)tsn2_d(min), (uint32_t)tsn2_d(max))); }
TSN2_FN TsnV __tsn2_wasm_table_len(TsnV h) { return tsn2_num(((TsnWTab *)tsn2_w_h(h))->n); }
TSN2_FN TsnV __tsn2_wasm_table_get(TsnV h, TsnV i) { TsnWRef *r = ((TsnWTab *)tsn2_w_h(h))->e[(uint32_t)tsn2_d(i)]; return r ? tsn2_w_fn(r) : TSN2_NULL; }
TSN2_FN TsnV __tsn2_wasm_table_set(TsnV h, TsnV i, TsnV v) { ((TsnWTab *)tsn2_w_h(h))->e[(uint32_t)tsn2_d(i)] = tsn2_w_of(v); return TSN2_UNDEF; }
TSN2_FN TsnV __tsn2_wasm_table_grow(TsnV h, TsnV n, TsnV v) { uint32_t r = tsn2_w_table_grow((TsnWTab *)tsn2_w_h(h), (uint32_t)tsn2_d(n), tsn2_w_of(v)); return tsn2_num(r == UINT32_MAX ? -1 : (double)r); }
TSN2_FN TsnV __tsn2_wasm_is_fn(TsnV v) { return tsn2_bool(tsn2_w_of(v) != NULL); }
// t: the type's character code
TSN2_FN TsnV __tsn2_wasm_global_new(TsnV t, TsnV mut, TsnV v) {
  TsnWGlob *g = (TsnWGlob *)tsn2_w_calloc(1, sizeof *g);
  g->t = (char)tsn2_d(t); g->mut = mut == TSN2_TRUE;
  if (!tsn2_w_from_js(g->t, v, &g->v)) return TSN2_UNDEF;
  return tsn2_w_hv(g);
}
TSN2_FN TsnV __tsn2_wasm_global_get(TsnV h) { TsnWGlob *g = (TsnWGlob *)tsn2_w_h(h); return tsn2_w_to_js(g->t, g->v); }
TSN2_FN TsnV __tsn2_wasm_global_mut(TsnV h) { return tsn2_bool(((TsnWGlob *)tsn2_w_h(h))->mut); }
TSN2_FN TsnV __tsn2_wasm_global_set(TsnV h, TsnV v) { TsnWGlob *g = (TsnWGlob *)tsn2_w_h(h); tsn2_w_from_js(g->t, v, &g->v); return TSN2_UNDEF; }
#endif
