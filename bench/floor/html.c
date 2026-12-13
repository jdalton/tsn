// html.c — the htmlparser2 benchmark (bench/compare/libs/htmlparser2/bench.ts + htmlparser2's Parser.ts / Tokenizer.ts
// and entities' HtmlEntityDecoder) written as "ideal static code": the floor of a C back end with static layouts.
// Same state machine, same callbacks, same Parser work as the JS on this input; Tokenizer / Parser / decoder are C structs
// with fixed fields, calls are direct, numbers and char codes unboxed ints, strings (pointer, length) views into the input
// (a new string only where JS semantics make one: a lower-cased name that changed, a concatenated attribute value),
// attribs a small array of (name, value) pairs; allocation from a bump arena that is rewound per round (everything of a
// round is dead after it, so this is a nursery that never needs tracing). Options the benchmark never passes are folded
// away as a whole-program compiler knowing the constructor's arguments could (xmlMode = false, decodeEntities = true,
// recognizeSelfClosing / recognizeCDATA = false, lowerCase* = true); paths the input never reaches end in FOLDED()
// (exit 2) instead of being mirrored: special tags (script/style/title/... bodies), CDATA, declarations, processing
// instructions, svg/math foreign content, openCounts (stack deeper than 64), duplicate <form>, `</p>` / `</br>` without
// an open tag, `__proto__` attributes, chunk-straddling slices / entities, non-ASCII code points.
// Ablations, each one layer of v2's present way swapped in (cc -DBOX etc.; -DALL: all of them):
//   BOX    values are 64-bit NaN-boxed words: Tokenizer / Parser / decoder numeric fields, char codes, numeric arguments
//          between them and the user's counters are boxed; each use checks the tag and unboxes (arithmetic on doubles),
//          indexes are converted from double
//   HC     Tokenizer / Parser / decoder / handler-object fields live in slots found through a per-site inline cache
//          (hidden class compare + slot offset load); stack / foreignContext / buffers are JS arrays (header, length,
//          bounds checks); attribs is a dictionary object (hash + compare for Object.hasOwn and the insert); the constant
//          Sets / Map (voidElements, openImpliesClose, ...) are hashed string lookups instead of a length/first-char switch
//   CALLS  every state handler, Tokenizer->Parser callback, decoder method and the decoder's emit closure is a separate
//          noinline function called through a function object (code-pointer guard, then the call); the user's
//          callbacks go through a generic call with an argument array of boxed words
//   ALLOC  every string the JS creates (each getSlice result, each changed lower-cased name, each decoded entity string,
//          each concatenation) and each attribs object is malloc'd and freed when dead: text / comment slices after the
//          user callback, tag names when popped (void ones at endOpenTag, close-tag names after onclosetag), attribute
//          names / values with their attribs object at endOpenTag; Parser / Tokenizer / arrays of a round are leaked
//   STR    strings are not views: getSlice copies into a new heap string with a header (length, cached hash 0, kind),
//          every charCodeAt (also the tokenizer's on the input) goes through a kind check (one-byte / two-byte / rope),
//          toLowerCase always allocates
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#ifdef ALL
#define BOX 1
#define HC 1
#define CALLS 1
#define ALLOC 1
#define STR 1
#endif
#define NOINL __attribute__((noinline))
#define LIKELY(x) __builtin_expect(!!(x), 1)
static NOINL void bad(const char *w) { fprintf(stderr, "bad: %s\n", w); exit(2); }
#define FOLDED(w) bad("folded path reached: " w)
#ifdef HC
#define IF_HC(...) __VA_ARGS__
#else
#define IF_HC(...)
#endif
#ifdef ALLOC
#define IF_ALLOC(...) __VA_ARGS__
#else
#define IF_ALLOC(...)
#endif

// ---------------------------------------------------------------- allocation: a bump arena, rewound per round
#define ARENA ((size_t)128 << 20)   // reserved once; a round touches ~9 MB of it (STR: ~19 MB)
static char *arena, *bp, *be;
static inline void *bump(size_t n) { n = (n + 15) & ~(size_t)15; if (__builtin_expect((size_t)(be - bp) < n, 0)) bad("arena full"); void *r = bp; bp += n; return r; }
static void bump_reset(void) { if (!arena) { arena = malloc(ARENA); be = arena + ARENA; } bp = arena; }
#ifdef ALLOC
#define SALLOC(n) malloc(n)
#else
#define SALLOC(n) bump(n)
#endif

// ---------------------------------------------------------------- values (NaN-boxing; also the generic call's words)
typedef uint64_t V;
#define TAG_PTR 0xfffc000000000000ull
#define UNDEF 0xfffa000000000000ull
#define VNULL 0xfffa000000000001ull
#define VFALSE 0xfffa000000000002ull
#define VTRUE 0xfffa000000000003ull
static inline V num(double d) { V v; memcpy(&v, &d, 8); return v; }
static inline int isnum(V v) { return v < 0xfff9000000000000ull; }
static inline double dbl(V v) { double d; memcpy(&d, &v, 8); return d; }
static inline V ptr(const void *p) { return TAG_PTR | (uint64_t)(uintptr_t)p; }
static inline void *unp(V v) { return (void *)(uintptr_t)(v & 0x0000ffffffffffffull); }
static inline double D(V v) { if (__builtin_expect(!isnum(v), 0)) bad("type error"); return dbl(v); }
#ifdef BOX
typedef V NUM; typedef double num_t;   // a field / char code, and its unboxed value
#define GN(x) D(x)
#define MN(e) num((double)(e))
#else
typedef int32_t NUM; typedef int32_t num_t;
#define GN(x) (x)
#define MN(e) ((int32_t)(e))
#endif
#define IX(e) ((uint32_t)(e))

// ---------------------------------------------------------------- strings
static inline uint32_t hstr(const char *p, uint32_t n) { uint32_t h = 2166136261u; for (uint32_t i = 0; i < n; i++) h = (h ^ (uint8_t)p[i]) * 16777619u; return h | 1; }
#if defined(STR) || defined(ALLOC)
#define SOBJ 1   // a string is a heap object: header + (STR: its own chars | ALLOC alone: a sliced string's pointer)
typedef struct SO { uint32_t len, hash; uint16_t kind, stat; const char *p; char b[]; } SO;
typedef SO *S;
#define SLEN(s) ((int32_t)(s)->len)   // `.length`: an int
#define SP(s) ((s)->p)
static S SEMPTY;
static inline void s_free(S s) { IF_ALLOC(if (!s->stat) free(s)); (void)s; }
static inline S s_new(uint32_t n) { SO *s = SALLOC(sizeof(SO) + n + 1); s->len = n; s->hash = 0; s->kind = 1; s->stat = 0; s->p = s->b; return s; }
static inline uint32_t s_hash(S s) { if (!s->hash) s->hash = hstr(s->p, s->len); return s->hash; }
#define SBOX(s) ptr(s)
#define SUNBOX(v) ((S)unp(v))
#else
typedef struct { const char *p; uint32_t len; } S;
#define SLEN(s) ((int32_t)(s).len)
#define SP(s) ((s).p)
#define SEMPTY ((S){"", 0})
#define s_free(s) ((void)0)
static inline S s_new(uint32_t n) { return (S){bump(n + 1), n}; }
static inline uint32_t s_hash(S s) { return hstr(s.p, s.len); }
#define SBOX(s) ptr(&(s))
#define SUNBOX(v) (*(S *)unp(v))
#endif
#define SW(s) ((char *)SP(s))
static S CHR[128];   // the one-character strings (V8's single-character string cache)
#ifdef STR
static NOINL int rope_ch(void) { bad("rope"); return 0; }   // (a flattened rope's chars; never here)
#endif
static inline int sch(S s, uint32_t i) {   // charCodeAt
#ifdef STR
  if (LIKELY(s->kind == 1)) return (uint8_t)s->b[i];
  if (s->kind == 2) return ((const uint16_t *)s->b)[i];
  return rope_ch();
#else
  return (uint8_t)SP(s)[i];
#endif
}
static inline S s_slice(S buf, uint32_t a, uint32_t b) {
#ifdef STR
  S s = s_new(b - a); memcpy(SW(s), SP(buf) + a, b - a); return s;
#elif defined(ALLOC)
  SO *s = malloc(sizeof(SO)); s->len = b - a; s->hash = 0; s->kind = 1; s->stat = 0; s->p = buf->p + a; return s;
#else
  return (S){buf.p + a, b - a};
#endif
}
static inline S s_lower(S s) {   // toLowerCase (ASCII input); the original dies if a new string was made
  uint32_t n = SLEN(s), i = 0; const char *p = SP(s);
#ifndef STR
  while (i < n && (uint8_t)(p[i] - 'A') >= 26) i++;
  if (i == n) return s;   // nothing changed: the same string
#endif
  S r = s_new(n); char *q = SW(r); for (i = 0; i < n; i++) q[i] = (uint8_t)(p[i] - 'A') < 26 ? p[i] | 0x20 : p[i]; s_free(s); return r;
}
static inline S s_concat(S a, S b) {   // a + b; both operands die if a new string is made
  if (!SLEN(a)) return b;
  if (!SLEN(b)) { s_free(b); return a; }
  S r = s_new(SLEN(a) + SLEN(b)); memcpy(SW(r), SP(a), SLEN(a)); memcpy(SW(r) + SLEN(a), SP(b), SLEN(b)); s_free(a); s_free(b); return r;
}
static inline S s_fromCodePoint(num_t cp) {
  if (cp < 0 || cp >= 128) FOLDED("non-ASCII code point");
#ifdef ALLOC
  S s = s_new(1); SW(s)[0] = (char)cp; return s;
#else
  return CHR[(int)cp];
#endif
}
static inline int s_eq(S a, S b) { return SLEN(a) == SLEN(b) && (SP(a) == SP(b) || !memcmp(SP(a), SP(b), SLEN(a))); }
#define S_IS(s, lit) (SLEN(s) == sizeof(lit) - 1 && !memcmp(SP(s), lit, sizeof(lit) - 1))

// ---------------------------------------------------------------- hidden classes, inline caches, JS arrays
typedef struct HCls { int id; } HCls;
static __attribute__((unused)) HCls arr_hc = {1}, dict_hc = {2}, tok_hc = {3}, par_hc = {4}, dec_hc = {5}, cbs_hc = {6};
#ifdef HC
#define HCHDR HCls *hc;
#define VCHK(a) do { if (__builtin_expect((a)->hc != &arr_hc, 0)) bad("not an array"); } while (0)
#define VGET(a, i) (*({ __typeof__(a) a_ = (a); uint32_t i_ = (i); if (__builtin_expect(a_->hc != &arr_hc || i_ >= a_->len, 0)) bad("array bounds"); &a_->e[i_]; }))
#else
#define HCHDR
#define VCHK(a) ((void)0)
#define VGET(a, i) ((a)->e[i])
#endif
typedef struct SVec { HCHDR uint32_t len, cap; S *e; } SVec;     // string[]
typedef struct NVec { HCHDR uint32_t len, cap; NUM *e; } NVec;   // number[]
#define VLEN(a) ((a)->len)
#define VPUSH(a, v) do { __typeof__(a) a_ = (a); VCHK(a_); if (a_->len == a_->cap) { a_->cap = a_->cap * 2 + 8; a_->e = realloc(a_->e, a_->cap * sizeof *a_->e); } a_->e[a_->len++] = (v); } while (0)
#define VPOP(a) ({ __typeof__(a) a_ = (a); VCHK(a_); a_->e[--a_->len]; })
static void *vec_new(void) { SVec *v = calloc(1, sizeof(SVec)); IF_HC(v->hc = &arr_hc); return v; }

// constant Sets / Map of strings. Ideal: a switch on (length, first char); HC: hashed lookup (hash + compare)
typedef struct CSet { int16_t head[512]; int n; struct { const char *s; uint32_t len, h; int val; int16_t next; } e[64]; } CSet;
static inline uint32_t ckey(const char *p, uint32_t n, uint32_t h) {
#ifdef HC
  (void)p; (void)n; return h & 511;
#else
  (void)h; return ((n & 15) << 5) | (n ? (uint8_t)p[0] & 31 : 0);
#endif
}
static void cset_add(CSet *c, const char *w, int val) {
  if (!c->n) memset(c->head, -1, sizeof c->head);
  for (; *w; w += *w == ' ') {   // space-separated words
    uint32_t n = 0; while (w[n] && w[n] != ' ') n++; uint32_t h = hstr(w, n), k = ckey(w, n, h); int i = c->n++;
    c->e[i].s = w; c->e[i].len = n; c->e[i].h = h; c->e[i].val = val; c->e[i].next = c->head[k]; c->head[k] = i; w += n;
  }
}
static inline int cset_get(const CSet *c, S s) {   // the value, 0 = not present
  uint32_t n = SLEN(s); const char *p = SP(s);
#ifdef HC
  uint32_t h = s_hash(s);
  for (int i = c->head[h & 511]; i >= 0; i = c->e[i].next) if (c->e[i].h == h && c->e[i].len == n && !memcmp(c->e[i].s, p, n)) return c->e[i].val;
#else
  for (int i = c->head[ckey(p, n, 0)]; i >= 0; i = c->e[i].next) if (c->e[i].len == n && !memcmp(c->e[i].s, p, n)) return c->e[i].val;
#endif
  return 0;
}
static CSet VOID_ELEMENTS, FOREIGN_CTX, HTML_INTEGRATION, OPEN_IMPLIES_CLOSE, IMPLIED[15];
static const char *IMPLIED_SETS[15] = {"", "p", "h1 h2 h3 h4 h5 h6 p", "thead tbody tfoot tr td th", "dd dt p", "rt rp",
  "input option optgroup select button datalist textarea", "tr th td", "th td", "thead th td", "head link script", "a",
  "li p", "option", "optgroup option"};
static const struct { const char *keys; int set; } OIC[] = {{"tr", 7}, {"th", 8}, {"td", 9}, {"body", 10}, {"a", 11},
  {"li", 12}, {"p", 1}, {"h1 h2 h3 h4 h5 h6", 2}, {"select input output button datalist textarea", 6}, {"option", 13},
  {"optgroup", 14}, {"dd dt", 4}, {"address article aside blockquote center details dialog dir div dl fieldset "
  "figcaption figure footer form header hgroup hr listing main menu nav ol plaintext pre search section summary table "
  "ul xmp", 1}, {"rt rp", 5}, {"thead tbody tfoot", 3}};

// the attribs object: room for 4 properties (V8's in-object slots of a `{}` literal; the input has at most 2).
// Ideal: a small array of (name, value) pairs; HC: a dictionary (hash index + entries in insertion order)
typedef struct Attribs { HCHDR uint32_t n; IF_HC(int8_t tab[8];) struct { S k, v; IF_HC(uint32_t h;) } e[4]; } Attribs;
static inline Attribs *attr_new(void) { Attribs *a = SALLOC(sizeof *a); a->n = 0; IF_HC(a->hc = &dict_hc; memset(a->tab, -1, sizeof a->tab)); return a; }
static inline int attr_has(Attribs *a, S k) {   // Object.hasOwn(attribs, k)
#ifdef HC
  if (__builtin_expect(a->hc != &dict_hc, 0)) bad("not a dictionary");
  uint32_t h = s_hash(k);
  for (uint32_t j = h & 7;; j = (j + 1) & 7) { int x = a->tab[j]; if (x < 0) return 0; if (a->e[x].h == h && s_eq(a->e[x].k, k)) return 1; }
#else
  for (uint32_t i = 0; i < a->n; i++) if (s_eq(a->e[i].k, k)) return 1;
  return 0;
#endif
}
static inline void attr_put(Attribs *a, S k, S v) {
  if (a->n == 4) FOLDED("more than 4 attributes");
  a->e[a->n].k = k; a->e[a->n].v = v;
  IF_HC(uint32_t h = s_hash(k), j = h & 7; while (a->tab[j] >= 0) j = (j + 1) & 7; a->e[a->n].h = h; a->tab[j] = (int8_t)a->n);
  a->n++;
}
static inline void attr_free(Attribs *a) { IF_ALLOC(for (uint32_t i = 0; i < a->n; i++) { s_free(a->e[i].k); s_free(a->e[i].v); } free(a)); (void)a; }

// ---------------------------------------------------------------- objects: Tokenizer, entity decoder, Parser, handler
#ifdef HC
typedef union Slot { NUM n; S s; void *p; int64_t i; } Slot;
typedef struct Obj { HCls *hc; Slot s[24]; } Obj;
typedef struct IC { HCls *hc; int off; } IC;
typedef Obj Tok, Dec, Par, Cbs;
static NOINL Slot *slow_slot(Obj *o, IC *ic, int off) { ic->hc = o->hc; ic->off = off; return &o->s[off]; }
#define FLD(o, ofs) (*({ static IC ic_; Obj *o_ = (o); __builtin_expect(o_->hc == ic_.hc, 1) ? &o_->s[ic_.off] : slow_slot(o_, &ic_, ofs); }))
#define FN(o, f) (FLD(o, O_##f).n)
#define FS(o, f) (FLD(o, O_##f).s)
#define FP(o, f) (FLD(o, O_##f).p)
#define FI(o, f) (FLD(o, O_##f).i)
enum { O_state, O_sectionStart, O_index, O_entityStart, O_baseState, O_offset, O_sequenceIndex, O_isSpecial, O_running, O_finished, O_buffer, O_currentSequence, O_tcbs, O_entityDecoder };
enum { O_dstate, O_consumed, O_result, O_decodeMode, O_runLength, O_tok };
enum { O_openTagStart, O_startIndex, O_endIndex, O_bufferOffset, O_writeIndex, O_ended, O_tagname, O_attribname, O_attribvalue, O_attribs, O_stack, O_foreignContext, O_buffers, O_openCounts, O_tokenizer, O_cbs };
enum { O_onopentag, O_ontext, O_onattribute, O_oncomment, O_onclosetag, O_onopentagname, O_oncommentend, O_onend, O_onreset, O_onparserinit };
static Obj *obj_new(HCls *hc) { Obj *o = calloc(1, sizeof *o); o->hc = hc; return o; }
#else
typedef struct Dec { NUM dstate, consumed, result, decodeMode, runLength; void *tok; } Dec;
typedef struct Tok { NUM state, sectionStart, index, entityStart, baseState, offset, sequenceIndex; int64_t isSpecial, running, finished; S buffer; void *currentSequence, *tcbs, *entityDecoder; } Tok;
typedef struct Par { NUM openTagStart, startIndex, endIndex, bufferOffset, writeIndex; int64_t ended; S tagname, attribname, attribvalue; void *attribs, *stack, *foreignContext, *buffers, *openCounts, *tokenizer, *cbs; } Par;
typedef struct Cbs { void *onopentag, *ontext, *onattribute, *oncomment, *onclosetag, *onopentagname, *oncommentend, *onend, *onreset, *onparserinit; } Cbs;
#define FN(o, f) ((o)->f)
#define FS(o, f) ((o)->f)
#define FP(o, f) ((o)->f)
#define FI(o, f) ((o)->f)
#define obj_new(hc) ((void)(hc), calloc(1, 512))
#endif

// ---------------------------------------------------------------- methods and calls
#ifdef CALLS
#define M static NOINL
typedef struct Fn { void *code; } Fn;
static NOINL void bad2(void) { bad("callee changed"); }
// a predicted direct call through a function object: the callee is loaded from the object (volatile: not foldable),
// compared with the expected code, then called directly (not inlined)
#define CALLM(X, ...) ({ static Fn fo_ = {(void *)X}; static Fn *volatile pf_ = &fo_; Fn *f_ = pf_; if (__builtin_expect(f_->code != (void *)X, 0)) bad2(); X(__VA_ARGS__); })
typedef V (*GenFn)(V *args, int n);
static NOINL V call_generic(Fn *f, V *args, int n) { if (__builtin_expect(!f || !f->code, 0)) bad("not a function"); return ((GenFn)f->code)(args, n); }
#else
#define M static inline
#define CALLM(X, ...) X(__VA_ARGS__)
#endif

// ---------------------------------------------------------------- the benchmark's callbacks (closures over 4 counters)
#ifdef BOX
static V opens, texts, attrs, comments;   // +0.0 is all-zero bits
#define CNT_ADD(c, x) (c = num(D(c) + (x)))
#define CNT(c) ((long long)D(c))
#else
static int64_t opens, texts, attrs, comments;
#define CNT_ADD(c, x) (c += (x))
#define CNT(c) ((long long)(c))
#endif
static inline void u_onopentag(S name, Attribs *a, int implied) { (void)name; (void)a; (void)implied; CNT_ADD(opens, 1); }
static inline void u_ontext(S t) { CNT_ADD(texts, SLEN(t)); }
static inline void u_onattribute(S n, S v) { CNT_ADD(attrs, SLEN(n) + SLEN(v)); }
static inline void u_oncomment(S c) { (void)c; CNT_ADD(comments, 1); }
#ifdef CALLS
static V g_onopentag(V *a, int n) { (void)n; u_onopentag(SUNBOX(a[0]), unp(a[1]), a[2] == VTRUE); return UNDEF; }
static V g_ontext(V *a, int n) { (void)n; u_ontext(SUNBOX(a[0])); return UNDEF; }
static V g_onattribute(V *a, int n) { (void)n; u_onattribute(SUNBOX(a[0]), SUNBOX(a[1])); return UNDEF; }
static V g_oncomment(V *a, int n) { (void)n; u_oncomment(SUNBOX(a[0])); return UNDEF; }
static Fn fo_onopentag = {(void *)g_onopentag}, fo_ontext = {(void *)g_ontext}, fo_onattribute = {(void *)g_onattribute}, fo_oncomment = {(void *)g_oncomment};
#endif
static Cbs *cbs_new(void) {   // `{ onopentag: () => ..., ontext: ..., onattribute: ..., oncomment: ... }`
  Cbs *c = obj_new(&cbs_hc);
#ifdef CALLS
  FP(c, onopentag) = &fo_onopentag; FP(c, ontext) = &fo_ontext; FP(c, onattribute) = &fo_onattribute; FP(c, oncomment) = &fo_oncomment;
#else
  FP(c, onopentag) = (void *)u_onopentag; FP(c, ontext) = (void *)u_ontext; FP(c, onattribute) = (void *)u_onattribute; FP(c, oncomment) = (void *)u_oncomment;
#endif
  return c;
}
// `this.cbs.X?.(...)`: load the handler's field; ideal: a present field is the known closure, called directly
#define CBS(p) ((Cbs *)FP(p, cbs))
enum { Q_NoValue, Q_Unquoted, Q_Single, Q_Double };
#define ABSENT(p, f) do { if (FP(CBS(p), f)) FOLDED("handler " #f); } while (0)
#ifdef CALLS   // the generic call: an argument array of boxed words
#define UCALL(p, f, direct, ...) do { void *f_ = FP(CBS(p), f); if (f_) { V a_[] = {__VA_ARGS__}; call_generic(f_, a_, sizeof a_ / sizeof a_[0]); } } while (0)
#else
#define UCALL(p, f, direct, ...) do { if (FP(CBS(p), f)) direct; } while (0)
#endif
#define QUOTE(q) ((q) == Q_Double ? SBOX(CHR['"']) : (q) == Q_Single ? SBOX(CHR['\'']) : (q) == Q_NoValue ? UNDEF : VNULL)

// ---------------------------------------------------------------- Parser: the Tokenizer's callbacks
enum { FC_None, FC_Svg, FC_MathML };
#define PG(f) GN(FN(p, f))
#define PSET(f, v) (FN(p, f) = MN(v))
#define STACK ((SVec *)FP(p, stack))
#define FCTX ((NVec *)FP(p, foreignContext))

M S p_getSlice(Par *p, NUM start, NUM end) {
  if (GN(start) == GN(end)) return SEMPTY;
  SVec *bufs = FP(p, buffers);
  if (GN(start) - PG(bufferOffset) >= SLEN(VGET(bufs, 0))) FOLDED("shiftBuffer");
  S slice = s_slice(VGET(bufs, 0), IX(GN(start) - PG(bufferOffset)), IX(GN(end) - PG(bufferOffset)));
  if (GN(end) - PG(bufferOffset) > SLEN(VGET(bufs, 0))) FOLDED("slice across chunks");
  return slice;
}
M int p_isInForeignContext(Par *p) { NVec *fc = FCTX; return GN(VGET(fc, VLEN(fc) - 1)) != FC_None; }
M int p_isVoidElement(Par *p, S name) { (void)p; return cset_get(&VOID_ELEMENTS, name) != 0; }   // htmlMode && voidElements.has
M S p_readTagName(Par *p, NUM start, NUM end) {
  S name = s_lower(CALLM(p_getSlice, p, start, end)); NVec *fc = FCTX; if (GN(VGET(fc, VLEN(fc) - 1)) == FC_Svg) FOLDED("svg tag name adjustment");
  if (VLEN(fc) > 1) FOLDED("foreign ancestor");
  if (!CALLM(p_isInForeignContext, p)) { if (S_IS(name, "image")) FOLDED("image -> img"); return name; }
  return name;
}
M void p_popElement(Par *p, int isImplied) {
  (void)isImplied; S element = VPOP(STACK); if (FP(p, openCounts)) FOLDED("openCounts");
  if (cset_get(&FOREIGN_CTX, element) || cset_get(&HTML_INTEGRATION, element)) (void)VPOP(FCTX);
  ABSENT(p, onclosetag); s_free(element);
}
M void p_emitOpenTag(Par *p, S name) {
  FN(p, openTagStart) = FN(p, startIndex); FS(p, tagname) = name;
  if (S_IS(name, "form")) { SVec *st = STACK; for (uint32_t i = 0; i < VLEN(st); i++) if (S_IS(VGET(st, i), "form")) FOLDED("second <form>"); }
  int impliesClose = cset_get(&OPEN_IMPLIES_CLOSE, name);
  if (impliesClose) while (VLEN(STACK) > 0 && cset_get(&IMPLIED[impliesClose], VGET(STACK, VLEN(STACK) - 1))) CALLM(p_popElement, p, 1);
  if (!CALLM(p_isVoidElement, p, name)) {
    VPUSH(STACK, name); if (FP(p, openCounts)) FOLDED("openCounts"); else if (VLEN(STACK) > 64) FOLDED("stack deeper than 64");
    if (S_IS(name, "svg")) VPUSH(FCTX, MN(FC_Svg)); else if (S_IS(name, "math")) VPUSH(FCTX, MN(FC_MathML));
    else if (cset_get(&HTML_INTEGRATION, name)) VPUSH(FCTX, MN(FC_None));
  }
  ABSENT(p, onopentagname); if (FP(CBS(p), onopentag)) FP(p, attribs) = attr_new();
}
M void p_endOpenTag(Par *p, int isImplied) {
  FN(p, startIndex) = FN(p, openTagStart); Attribs *a = FP(p, attribs);
  if (a) { UCALL(p, onopentag, u_onopentag(FS(p, tagname), a, isImplied), SBOX(FS(p, tagname)), ptr(a), isImplied ? VTRUE : VFALSE); attr_free(a); FP(p, attribs) = NULL; }
  ABSENT(p, onclosetag);   // `this.cbs.onclosetag && this.isVoidElement(...)`: false at the first operand
#ifdef ALLOC
  { S t = FS(p, tagname); SVec *st = STACK; if (!(VLEN(st) && SP(VGET(st, VLEN(st) - 1)) == SP(t))) s_free(t); }   // a void element's name: dead
#endif
  FS(p, tagname) = SEMPTY;
}
M void p_ontext(Par *p, NUM start, NUM end) {
  S data = CALLM(p_getSlice, p, start, end); PSET(endIndex, GN(end) - 1); UCALL(p, ontext, u_ontext(data), SBOX(data)); FN(p, startIndex) = end; s_free(data);
}
M void p_ontextentity(Par *p, NUM cp, NUM end) {
  PSET(endIndex, GN(end) - 1); S s = s_fromCodePoint(GN(cp)); UCALL(p, ontext, u_ontext(s), SBOX(s)); FN(p, startIndex) = end; s_free(s);
}
M void p_onopentagname(Par *p, NUM start, NUM end) { FN(p, endIndex) = end; CALLM(p_emitOpenTag, p, CALLM(p_readTagName, p, start, end)); }
M void p_onopentagend(Par *p, NUM end) { FN(p, endIndex) = end; CALLM(p_endOpenTag, p, 0); PSET(startIndex, GN(end) + 1); }
M void p_onclosetag(Par *p, NUM start, NUM end) {
  FN(p, endIndex) = end; S name = CALLM(p_readTagName, p, start, end);
  if (!CALLM(p_isVoidElement, p, name)) {
    if (FP(p, openCounts)) FOLDED("openCounts");
    SVec *st = STACK; int pos = -1;
    for (int i = (int)VLEN(st) - 1; i >= 0; i--) if (s_eq(VGET(st, i), name)) { pos = i; break; }   // lastIndexOf
    if (pos != -1) {
      while ((int)VLEN(STACK) > pos + 1) CALLM(p_popElement, p, 1);
      if ((int)VLEN(STACK) == pos + 1) CALLM(p_popElement, p, 0);
    } else if (S_IS(name, "p")) FOLDED("implied <p>");
  } else if (S_IS(name, "br")) FOLDED("</br>");
  PSET(startIndex, GN(end) + 1); s_free(name);
}
M void p_onselfclosingtag(Par *p, NUM end) {
  FN(p, endIndex) = end; if (CALLM(p_isInForeignContext, p)) FOLDED("self-closing in foreign context");   // recognizeSelfClosing: false
  CALLM(p_onopentagend, p, end);
}
M void p_onattribname(Par *p, NUM start, NUM end) {
  FN(p, startIndex) = start; FS(p, attribname) = s_lower(CALLM(p_getSlice, p, start, end));
}
M void p_onattribdata(Par *p, NUM start, NUM end) { FS(p, attribvalue) = s_concat(FS(p, attribvalue), CALLM(p_getSlice, p, start, end)); }
M void p_onattribentity(Par *p, NUM cp) { FS(p, attribvalue) = s_concat(FS(p, attribvalue), s_fromCodePoint(GN(cp))); }
M void p_onattribend(Par *p, NUM quote, NUM end) {
  FN(p, endIndex) = end; int q = (int)GN(quote); (void)q;
  UCALL(p, onattribute, u_onattribute(FS(p, attribname), FS(p, attribvalue)), SBOX(FS(p, attribname)), SBOX(FS(p, attribvalue)), QUOTE(q)); Attribs *a = FP(p, attribs);
  if (a && !attr_has(a, FS(p, attribname))) {
    if (S_IS(FS(p, attribname), "__proto__")) FOLDED("__proto__ attribute");
    attr_put(a, FS(p, attribname), FS(p, attribvalue));   // the attribs object now owns both
  } else { s_free(FS(p, attribname)); s_free(FS(p, attribvalue)); }
  FS(p, attribvalue) = SEMPTY;
}
M void p_oncomment(Par *p, NUM start, NUM end, NUM offset) {
  FN(p, endIndex) = end; S s = CALLM(p_getSlice, p, start, MN(GN(end) - GN(offset))); UCALL(p, oncomment, u_oncomment(s), SBOX(s)); ABSENT(p, oncommentend);
  PSET(startIndex, GN(end) + 1); s_free(s);
}
M void p_onend(Par *p) { ABSENT(p, onclosetag); ABSENT(p, onend); }

// ---------------------------------------------------------------- Tokenizer and HtmlEntityDecoder
enum { Text = 1, BeforeTagName, InTagName, InSelfClosingTag, BeforeClosingTagName, InClosingTagName, AfterClosingTagName,
  BeforeAttributeName, InAttributeName, AfterAttributeName, BeforeAttributeValue, InAttributeValueDq, InAttributeValueSq,
  InAttributeValueNq, BeforeDeclaration, InDeclaration, InProcessingInstruction, BeforeComment, CDATASequence,
  DeclarationSequence, InSpecialComment, InCommentLike, SpecialStartSequence, InSpecialTag, InPlainText, InEntity };
enum { DM_Legacy, DM_Strict, DM_Attribute };
typedef struct Seq { int32_t len, kind; const uint8_t *d; } Seq;   // a Uint8Array
#define SEQ(name, ...) static const uint8_t name##_d[] = {__VA_ARGS__}; static const Seq name = {sizeof name##_d, 1, name##_d};
static const Seq Empty = {0, 1, NULL};
SEQ(CdataEnd, 0x5d, 0x5d, 0x3e) SEQ(CommentEnd, 0x2d, 0x2d, 0x21, 0x3e)
SEQ(Doctype, 0x64, 0x6f, 0x63, 0x74, 0x79, 0x70, 0x65) SEQ(IframeEnd, 0x3c, 0x2f, 0x69, 0x66, 0x72, 0x61, 0x6d, 0x65)
SEQ(NoembedEnd, 0x3c, 0x2f, 0x6e, 0x6f, 0x65, 0x6d, 0x62, 0x65, 0x64) SEQ(NoframesEnd, 0x3c, 0x2f, 0x6e, 0x6f, 0x66, 0x72, 0x61, 0x6d, 0x65, 0x73)
SEQ(Plaintext, 0x3c, 0x2f, 0x70, 0x6c, 0x61, 0x69, 0x6e, 0x74, 0x65, 0x78, 0x74) SEQ(ScriptEnd, 0x3c, 0x2f, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74)
SEQ(StyleEnd, 0x3c, 0x2f, 0x73, 0x74, 0x79, 0x6c, 0x65) SEQ(TitleEnd, 0x3c, 0x2f, 0x74, 0x69, 0x74, 0x6c, 0x65)
SEQ(TextareaEnd, 0x3c, 0x2f, 0x74, 0x65, 0x78, 0x74, 0x61, 0x72, 0x65, 0x61) SEQ(XmpEnd, 0x3c, 0x2f, 0x78, 0x6d, 0x70)
#ifdef HC
static inline int seq_at(const Seq *s, num_t i) { if (__builtin_expect(s->kind != 1, 0)) bad("not a Uint8Array"); return i >= 0 && i < s->len ? s->d[IX(i)] : -1; }
#define SEQ_AT(s, i) seq_at(s, i)
#else
#define SEQ_AT(s, i) ((s)->d[IX(i)])
#endif
static inline const Seq *specialStart(int c) {   // specialStartSequences.get(c | 0x20) — a switch in every variant
  switch (c) { case 'i': return &IframeEnd; case 'n': return &NoembedEnd; case 'p': return &Plaintext; case 's': return &ScriptEnd;
    case 't': return &TitleEnd; case 'x': return &XmpEnd; default: return NULL; }
}
static inline int isWhitespace(num_t c) { return c == ' ' || c == '\n' || c == '\t' || c == '\f' || c == '\r'; }
static inline int isEndOfTagSection(num_t c) { return c == '/' || c == '>' || isWhitespace(c); }
static inline int isASCIIAlpha(num_t c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'); }

#define TG(f) GN(FN(t, f))
#define TSET(f, v) (FN(t, f) = MN(v))
#define CV GN(c)
#define TCBS ((Par *)FP(t, tcbs))
#define CURSEQ ((const Seq *)FP(t, currentSequence))
#define DG(f) GN(FN(d, f))
#define DSET(f, v) (FN(d, f) = MN(v))

M void t_emitCodePoint(Tok *t, NUM cp, NUM consumed) {
  if (TG(baseState) != Text && TG(baseState) != InSpecialTag) {
    if (TG(sectionStart) < TG(entityStart)) CALLM(p_onattribdata, TCBS, FN(t, sectionStart), FN(t, entityStart));
    TSET(sectionStart, TG(entityStart) + GN(consumed)); TSET(index, TG(sectionStart) - 1); CALLM(p_onattribentity, TCBS, cp);
  } else {
    if (TG(sectionStart) < TG(entityStart)) CALLM(p_ontext, TCBS, FN(t, sectionStart), FN(t, entityStart));
    TSET(sectionStart, TG(entityStart) + GN(consumed)); TSET(index, TG(sectionStart) - 1); CALLM(p_ontextentity, TCBS, cp, FN(t, sectionStart));
  }
}
M void d_emit(Dec *d, NUM cp, NUM consumed) { CALLM(t_emitCodePoint, (Tok *)FP(d, tok), cp, consumed); }   // the closure

// the named-entity data: the entities that occur, in the decoder's own scheme (per-pair length bits, exact slots)
static const struct { const char *name; uint32_t len; int legacy, value; } ENT[] = {{"amp", 3, 1, '&'}, {"AMP", 3, 1, '&'}};
static uint32_t LENGTH_BITS[128][128];   // htmlLengthBits[pairIndex(c0, c1)]
static const int C1[32] = {8364, 0, 8218, 402, 8222, 8230, 8224, 8225, 710, 8240, 352, 8249, 338, 0, 381, 0, 0, 8216, 8217,
  8220, 8221, 8226, 8211, 8212, 732, 8482, 353, 8250, 339, 0, 382, 376};
static inline num_t replaceCodePoint(num_t cp) {
  if (cp == 0 || (cp >= 0xd800 && cp <= 0xdfff) || cp > 0x10ffff) return 0xfffd;
  if (cp >= 128 && cp <= 159) return C1[(int)cp - 128] ? C1[(int)cp - 128] : cp;
  return cp;
}
static inline int numericDigit(int ch) { return ch >= '0' && ch <= '9' ? ch - '0' : (ch | 0x20) >= 'a' && (ch | 0x20) <= 'f' ? (ch | 0x20) - 'a' + 10 : 0xff; }
static inline int findSlot(S in, num_t start, int length) {   // findSlotHtml
  for (int k = 0; k < (int)(sizeof ENT / sizeof ENT[0]); k++) {
    if ((int)ENT[k].len != length) continue;
    int j = 0; while (j < length && sch(in, IX(start + j)) == (uint8_t)ENT[k].name[j]) j++;
    if (j == length) return k;
  }
  return -1;
}
static inline int findLegacySlot(S in, num_t start, int maxLength) {
  int c0 = sch(in, IX(start)), c1 = sch(in, IX(start + 1)); uint32_t legacy = c0 < 128 && c1 < 128 ? (LENGTH_BITS[c0][c1] >> 16) & 31 : 0;
  while (legacy) {
    int top = 31 - __builtin_clz(legacy); legacy ^= 1u << top;   // longest first
    if (top + 2 > maxLength) continue;
    int slot = findSlot(in, start, top + 2); if (slot >= 0 && ENT[slot].legacy) return (slot << 3) | (top + 2);
  }
  return -1;
}
static inline int isAlphaNumeric(int c) { return (unsigned)(c - '0') <= 9 || (unsigned)((c | 0x20) - 'a') <= 25; }
M void d_emitSlot(Dec *d, int slot) { CALLM(d_emit, d, MN(ENT[slot].value), FN(d, consumed)); }
M NUM d_emitNumericEntity(Dec *d, NUM lastCp, NUM expectedLength) {
  if (DG(consumed) <= GN(expectedLength)) return MN(0);   // no digits
  if (GN(lastCp) == ';') DSET(consumed, DG(consumed) + 1);
  else if (DG(decodeMode) == DM_Strict) return MN(0);
  CALLM(d_emit, d, MN(replaceCodePoint(DG(result))), FN(d, consumed)); return FN(d, consumed);
}
M NUM d_stateNumericHex(Dec *d, S input, NUM offset) {
  num_t inputLength = SLEN(input), result = DG(result), consumed = DG(consumed), index = GN(offset);
  while (index < inputLength) {
    NUM ch = MN(sch(input, IX(index))); int digit = GN(ch) < 128 ? numericDigit((int)GN(ch)) : 0xff;
    if (digit > 15) { DSET(result, result); DSET(consumed, consumed); return CALLM(d_emitNumericEntity, d, ch, MN(3)); }
    result = result * 16 + digit; consumed += 1; index += 1;
  }
  DSET(result, result); DSET(consumed, consumed); return MN(-1);
}
M NUM d_stateNumericDecimal(Dec *d, S input, NUM offset) {
  num_t inputLength = SLEN(input), result = DG(result), consumed = DG(consumed), index = GN(offset);
  while (index < inputLength) {
    num_t digit = sch(input, IX(index)) - '0';
    if ((uint32_t)(int32_t)digit > 9) { DSET(result, result); DSET(consumed, consumed); return CALLM(d_emitNumericEntity, d, MN(digit + '0'), MN(2)); }
    result = result * 10 + digit; consumed += 1; index += 1;
  }
  DSET(result, result); DSET(consumed, consumed); return MN(-1);
}
M NUM d_stateNumericStart(Dec *d, S input, NUM offset) {
  if (GN(offset) >= SLEN(input)) return MN(-1);
  if ((sch(input, IX(GN(offset))) | 0x20) == 'x') { DSET(dstate, 3); DSET(consumed, DG(consumed) + 1); return CALLM(d_stateNumericHex, d, input, MN(GN(offset) + 1)); }
  DSET(dstate, 2); return CALLM(d_stateNumericDecimal, d, input, offset);
}
M NUM d_stateNamedEntity(Dec *d, S input, NUM offset) {
  num_t inputLength = SLEN(input), off = GN(offset);
  if (!(DG(runLength) == 0 && off + 17 <= inputLength)) FOLDED("entity name near the end of the chunk");
  int c0 = sch(input, IX(off)), c1 = sch(input, IX(off + 1)); uint32_t bits = c0 < 128 && c1 < 128 ? LENGTH_BITS[c0][c1] : 0;
  if (bits & 0x8000) FOLDED("long entity class");
  for (uint32_t probed = bits & 0x7fff; probed;) {   // shortest candidate first
    uint32_t low = probed & -probed; probed ^= low; int length = 33 - __builtin_clz(low);
    if (sch(input, IX(off + length)) != ';') continue;
    int slot = findSlot(input, off, length);
    if (slot >= 0) { DSET(consumed, length + 2); CALLM(d_emitSlot, d, slot); return FN(d, consumed); }
  }
  if (DG(decodeMode) != DM_Strict) {
    int packed = findLegacySlot(input, off, 31);
    if (packed >= 0) {
      int matchLength = packed & 7, next = sch(input, IX(off + matchLength));
      if (DG(decodeMode) == DM_Attribute && (next == '=' || isAlphaNumeric(next))) return MN(0);
      DSET(consumed, matchLength + 1); CALLM(d_emitSlot, d, packed >> 3); return FN(d, consumed);
    }
  }
  return MN(0);   // no long names in this class: the probes were exhaustive
}
M void d_startEntity(Dec *d, NUM mode) { FN(d, decodeMode) = mode; DSET(dstate, 0); DSET(result, 0); DSET(consumed, 1); DSET(runLength, 0); }
M NUM d_write(Dec *d, S input, NUM offset) {
  switch ((int)DG(dstate)) {
    case 0:
      if (sch(input, IX(GN(offset))) == '#') { DSET(dstate, 1); DSET(consumed, DG(consumed) + 1); return CALLM(d_stateNumericStart, d, input, MN(GN(offset) + 1)); }
      DSET(dstate, 4); return CALLM(d_stateNamedEntity, d, input, offset);
    case 1: return CALLM(d_stateNumericStart, d, input, offset);
    case 2: return CALLM(d_stateNumericDecimal, d, input, offset);
    case 3: return CALLM(d_stateNumericHex, d, input, offset);
    default: return CALLM(d_stateNamedEntity, d, input, offset);
  }
}

// ---------------------------------------------------------------- Tokenizer states
M int t_fastForwardTo(Tok *t, NUM c) {
  while (TSET(index, TG(index) + 1), TG(index) < SLEN(FS(t, buffer)) + TG(offset)) { if (sch(FS(t, buffer), IX(TG(index) - TG(offset))) == CV) return 1; }
  TSET(index, SLEN(FS(t, buffer)) + TG(offset) - 1); return 0;
}
M void t_startEntity(Tok *t) {
  FN(t, baseState) = FN(t, state); TSET(state, InEntity); FN(t, entityStart) = FN(t, index);
  CALLM(d_startEntity, (Dec *)FP(t, entityDecoder), MN(TG(baseState) == Text || TG(baseState) == InSpecialTag ? DM_Legacy : DM_Attribute));
}
M void t_stateText(Tok *t, NUM c) {
  if (CV == '<') {
    if (TG(index) > TG(sectionStart)) CALLM(p_ontext, TCBS, FN(t, sectionStart), FN(t, index));
    TSET(state, BeforeTagName); FN(t, sectionStart) = FN(t, index);
  } else if (CV == '&') CALLM(t_startEntity, t);
  else {   // skip to the next `<` or `&`, or the end of the buffer
    S buffer = FS(t, buffer); num_t offset = TG(offset), index = TG(index) - offset + 1;
    while (index < SLEN(buffer)) { NUM next = MN(sch(buffer, IX(index))); if (GN(next) == '<' || GN(next) == '&') break; index++; }
    TSET(index, index + offset - 1);
  }
}
M void t_enterTagBody(Tok *t) {
  if (CURSEQ == &Plaintext) { FP(t, currentSequence) = (void *)&Empty; TSET(state, InPlainText); }
  else if (FI(t, isSpecial)) { TSET(state, InSpecialTag); TSET(sequenceIndex, 0); }
  else TSET(state, Text);
}
M int t_isTagStartChar(Tok *t, NUM c) { (void)t; return isASCIIAlpha(CV); }
M void t_stateBeforeAttributeName(Tok *t, NUM c) {
  if (CV == '>') { CALLM(p_onopentagend, TCBS, FN(t, index)); CALLM(t_enterTagBody, t); TSET(sectionStart, TG(index) + 1); }
  else if (CV == '/') TSET(state, InSelfClosingTag); else if (!isWhitespace(CV)) { TSET(state, InAttributeName); FN(t, sectionStart) = FN(t, index); }
}
M void t_stateInTagName(Tok *t, NUM c) {
  if (!isEndOfTagSection(CV)) return;
  CALLM(p_onopentagname, TCBS, FN(t, sectionStart), FN(t, index));
  TSET(sectionStart, -1); TSET(state, BeforeAttributeName); CALLM(t_stateBeforeAttributeName, t, c);
}
M void t_stateSpecialStartSequence(Tok *t, NUM c) {
  int lower = (int)CV | 0x20;
  if (TG(sequenceIndex) < CURSEQ->len) {
    if (lower == SEQ_AT(CURSEQ, TG(sequenceIndex))) { TSET(sequenceIndex, TG(sequenceIndex) + 1); return; }
    if (TG(sequenceIndex) == 3) {
      if (CURSEQ == &ScriptEnd && lower == StyleEnd.d[3]) { FP(t, currentSequence) = (void *)&StyleEnd; TSET(sequenceIndex, 4); return; }
      if (CURSEQ == &TitleEnd && lower == TextareaEnd.d[3]) { FP(t, currentSequence) = (void *)&TextareaEnd; TSET(sequenceIndex, 4); return; }
    } else if (TG(sequenceIndex) == 4 && CURSEQ == &NoembedEnd && lower == NoframesEnd.d[4]) {
      FP(t, currentSequence) = (void *)&NoframesEnd; TSET(sequenceIndex, 5); return;
    }
  } else if (isEndOfTagSection(CV)) { TSET(sequenceIndex, 0); TSET(state, InTagName); CALLM(t_stateInTagName, t, c); return; }
  FI(t, isSpecial) = 0; FP(t, currentSequence) = (void *)&Empty; TSET(sequenceIndex, 0); TSET(state, InTagName); CALLM(t_stateInTagName, t, c);
}
M void t_emitComment(Tok *t, NUM offset) {
  CALLM(p_oncomment, TCBS, FN(t, sectionStart), FN(t, index), offset); TSET(sequenceIndex, 0); TSET(sectionStart, TG(index) + 1); TSET(state, Text);
}
M void t_stateInCommentLike(Tok *t, NUM c) {
  if (CURSEQ == &CommentEnd && TG(sequenceIndex) <= 1 && TG(index) == TG(sectionStart) + TG(sequenceIndex) && CV == '>')
    CALLM(t_emitComment, t, FN(t, sequenceIndex));
  else if (CURSEQ == &CommentEnd && TG(sequenceIndex) == 2 && CV == '>') CALLM(t_emitComment, t, MN(2));
  else if (CURSEQ == &CommentEnd && TG(sequenceIndex) == CURSEQ->len - 1 && CV != '>') TSET(sequenceIndex, CV == '-');
  else if (CV == SEQ_AT(CURSEQ, TG(sequenceIndex))) {
    TSET(sequenceIndex, TG(sequenceIndex) + 1);
    if (TG(sequenceIndex) == CURSEQ->len) {
      if (CURSEQ == &CdataEnd) FOLDED("cdata");
      CALLM(p_oncomment, TCBS, FN(t, sectionStart), FN(t, index), MN(3)); TSET(sequenceIndex, 0); TSET(sectionStart, TG(index) + 1); TSET(state, Text);
    }
  } else if (TG(sequenceIndex) == 0) { if (CALLM(t_fastForwardTo, t, MN(SEQ_AT(CURSEQ, 0)))) TSET(sequenceIndex, 1); }
  else if (CV != SEQ_AT(CURSEQ, TG(sequenceIndex) - 1)) TSET(sequenceIndex, 0);
}
M void t_stateBeforeTagName(Tok *t, NUM c) {
  if (CV == '!') { TSET(state, BeforeDeclaration); TSET(sectionStart, TG(index) + 1); }
  else if (CV == '?') { TSET(state, InSpecialComment); FN(t, sectionStart) = FN(t, index); }
  else if (CALLM(t_isTagStartChar, t, c)) {
    FN(t, sectionStart) = FN(t, index); const Seq *special = CALLM(p_isInForeignContext, TCBS) ? NULL : specialStart((int)CV | 0x20);
    if (!special) TSET(state, InTagName);
    else { FI(t, isSpecial) = 1; FP(t, currentSequence) = (void *)special; TSET(sequenceIndex, 3); TSET(state, SpecialStartSequence); }
  } else if (CV == '/') TSET(state, BeforeClosingTagName); else { TSET(state, Text); CALLM(t_stateText, t, c); }
}
M void t_stateAfterClosingTagName(Tok *t, NUM c) {
  if (!(CV == '>' || CALLM(t_fastForwardTo, t, MN('>')))) return;
  TSET(state, Text); TSET(sectionStart, TG(index) + 1);
}
M void t_stateInClosingTagName(Tok *t, NUM c) {
  if (!isEndOfTagSection(CV)) return;
  CALLM(p_onclosetag, TCBS, FN(t, sectionStart), FN(t, index));
  TSET(sectionStart, -1); TSET(state, AfterClosingTagName); CALLM(t_stateAfterClosingTagName, t, c);
}
M void t_stateBeforeClosingTagName(Tok *t, NUM c) {
  if (isWhitespace(CV)) { TSET(state, InSpecialComment); FN(t, sectionStart) = FN(t, index); }
  else if (CV == '>') { TSET(state, Text); TSET(sectionStart, TG(index) + 1); }
  else { TSET(state, CALLM(t_isTagStartChar, t, c) ? InClosingTagName : InSpecialComment); FN(t, sectionStart) = FN(t, index); }
}
M void t_stateInSelfClosingTag(Tok *t, NUM c) {
  if (CV == '>') { CALLM(p_onselfclosingtag, TCBS, FN(t, index)); TSET(sectionStart, TG(index) + 1); CALLM(t_enterTagBody, t); }   // !recognizeSelfClosing
  else if (!isWhitespace(CV)) { TSET(state, BeforeAttributeName); CALLM(t_stateBeforeAttributeName, t, c); }
}
M void t_stateAfterAttributeName(Tok *t, NUM c) {
  if (CV == '=') TSET(state, BeforeAttributeValue);
  else if (CV == '/' || CV == '>') {
    CALLM(p_onattribend, TCBS, MN(Q_NoValue), FN(t, sectionStart)); TSET(sectionStart, -1); TSET(state, BeforeAttributeName); CALLM(t_stateBeforeAttributeName, t, c);
  } else if (!isWhitespace(CV)) { CALLM(p_onattribend, TCBS, MN(Q_NoValue), FN(t, sectionStart)); TSET(state, InAttributeName); FN(t, sectionStart) = FN(t, index); }
}
M void t_stateInAttributeName(Tok *t, NUM c) {
  if (!(CV == '=' || isEndOfTagSection(CV))) return;
  CALLM(p_onattribname, TCBS, FN(t, sectionStart), FN(t, index));
  FN(t, sectionStart) = FN(t, index); TSET(state, AfterAttributeName); CALLM(t_stateAfterAttributeName, t, c);
}
M void t_stateInAttributeValueNoQuotes(Tok *t, NUM c) {
  if (isWhitespace(CV) || CV == '>') {
    CALLM(p_onattribdata, TCBS, FN(t, sectionStart), FN(t, index)); TSET(sectionStart, -1); CALLM(p_onattribend, TCBS, MN(Q_Unquoted), FN(t, index));
    TSET(state, BeforeAttributeName); CALLM(t_stateBeforeAttributeName, t, c);
  } else if (CV == '&') CALLM(t_startEntity, t);
}
M void t_stateBeforeAttributeValue(Tok *t, NUM c) {
  if (CV == '"') { TSET(state, InAttributeValueDq); TSET(sectionStart, TG(index) + 1); }
  else if (CV == '\'') { TSET(state, InAttributeValueSq); TSET(sectionStart, TG(index) + 1); }
  else if (!isWhitespace(CV)) { FN(t, sectionStart) = FN(t, index); TSET(state, InAttributeValueNq); CALLM(t_stateInAttributeValueNoQuotes, t, c); }
}
M void t_handleInAttributeValue(Tok *t, NUM c, NUM quote) {
  if (CV == GN(quote)) {
    CALLM(p_onattribdata, TCBS, FN(t, sectionStart), FN(t, index)); TSET(sectionStart, -1);
    CALLM(p_onattribend, TCBS, MN(GN(quote) == '"' ? Q_Double : Q_Single), MN(TG(index) + 1)); TSET(state, BeforeAttributeName);
  } else if (CV == '&') CALLM(t_startEntity, t);
  else {   // skip to the next quote or `&`, or the end of the buffer
    S buffer = FS(t, buffer); num_t offset = TG(offset), index = TG(index) - offset + 1;
    while (index < SLEN(buffer)) { NUM next = MN(sch(buffer, IX(index))); if (GN(next) == GN(quote) || GN(next) == '&') break; index++; }
    TSET(index, index + offset - 1);
  }
}
M void t_stateInAttributeValueDoubleQuotes(Tok *t, NUM c) { CALLM(t_handleInAttributeValue, t, c, MN('"')); }
M void t_stateInAttributeValueSingleQuotes(Tok *t, NUM c) { CALLM(t_handleInAttributeValue, t, c, MN('\'')); }
M void t_stateBeforeDeclaration(Tok *t, NUM c) {
  if (CV == '[') { TSET(state, CDATASequence); TSET(sequenceIndex, 0); }
  else if (((int)CV | 0x20) == Doctype.d[0]) { TSET(state, DeclarationSequence); FP(t, currentSequence) = (void *)&Doctype; TSET(sequenceIndex, 1); }
  else if (CV == '>') { CALLM(p_oncomment, TCBS, FN(t, sectionStart), FN(t, index), MN(0)); TSET(state, Text); TSET(sectionStart, TG(index) + 1); }
  else if (CV == '-') TSET(state, BeforeComment); else TSET(state, InSpecialComment);
}
M void t_stateBeforeComment(Tok *t, NUM c) {
  if (CV == '-') { TSET(state, InCommentLike); FP(t, currentSequence) = (void *)&CommentEnd; TSET(sequenceIndex, 0); TSET(sectionStart, TG(index) + 1); }
  else if (CV == '>') { CALLM(p_oncomment, TCBS, FN(t, sectionStart), FN(t, index), MN(0)); TSET(state, Text); TSET(sectionStart, TG(index) + 1); }
  else TSET(state, InSpecialComment);
}
M void t_stateInSpecialComment(Tok *t, NUM c) {
  if (!(CV == '>' || CALLM(t_fastForwardTo, t, MN('>')))) return;
  CALLM(p_oncomment, TCBS, FN(t, sectionStart), FN(t, index), MN(0)); TSET(state, Text); TSET(sectionStart, TG(index) + 1);
}
M void t_stateInEntity(Tok *t) {
  S buffer = FS(t, buffer); num_t indexInBuffer = TG(index) - TG(offset);
  num_t length = GN(CALLM(d_write, (Dec *)FP(t, entityDecoder), buffer, MN(indexInBuffer)));
  if (length >= 0) { FN(t, state) = FN(t, baseState); if (length == 0) TSET(index, TG(index) - 1); }
  else if (indexInBuffer < SLEN(buffer) && sch(buffer, IX(indexInBuffer)) == '&') { FN(t, state) = FN(t, baseState); TSET(index, TG(index) - 1); }
  else TSET(index, TG(offset) + SLEN(buffer) - 1);   // mark the buffer as consumed
}
M int t_shouldContinue(Tok *t) { return TG(index) < SLEN(FS(t, buffer)) + TG(offset) && FI(t, running); }
M void t_cleanup(Tok *t) {
  if (FI(t, running) && TG(sectionStart) != TG(index)) {
    int st = (int)TG(state);
    if (st == Text || st == InPlainText || (st == InSpecialTag && TG(sequenceIndex) == 0)) { CALLM(p_ontext, TCBS, FN(t, sectionStart), FN(t, index)); FN(t, sectionStart) = FN(t, index); }
    else if (st == InAttributeValueDq || st == InAttributeValueSq || st == InAttributeValueNq) { CALLM(p_onattribdata, TCBS, FN(t, sectionStart), FN(t, index)); FN(t, sectionStart) = FN(t, index); }
  }
}
M void t_parse(Tok *t) {
  while (CALLM(t_shouldContinue, t)) {
    NUM c = MN(sch(FS(t, buffer), IX(TG(index) - TG(offset))));
    switch ((int)TG(state)) {
      case Text: CALLM(t_stateText, t, c); break; case InPlainText: TSET(index, SLEN(FS(t, buffer)) + TG(offset) - 1); break;
      case SpecialStartSequence: CALLM(t_stateSpecialStartSequence, t, c); break; case InSpecialTag: FOLDED("special tag body"); break;
      case CDATASequence: FOLDED("CDATA"); break; case DeclarationSequence: FOLDED("declaration"); break;
      case InAttributeValueDq: CALLM(t_stateInAttributeValueDoubleQuotes, t, c); break;
      case InAttributeName: CALLM(t_stateInAttributeName, t, c); break; case InCommentLike: CALLM(t_stateInCommentLike, t, c); break;
      case InSpecialComment: CALLM(t_stateInSpecialComment, t, c); break; case BeforeAttributeName: CALLM(t_stateBeforeAttributeName, t, c); break;
      case InTagName: CALLM(t_stateInTagName, t, c); break; case InClosingTagName: CALLM(t_stateInClosingTagName, t, c); break;
      case BeforeTagName: CALLM(t_stateBeforeTagName, t, c); break; case AfterAttributeName: CALLM(t_stateAfterAttributeName, t, c); break;
      case InAttributeValueSq: CALLM(t_stateInAttributeValueSingleQuotes, t, c); break;
      case BeforeAttributeValue: CALLM(t_stateBeforeAttributeValue, t, c); break;
      case BeforeClosingTagName: CALLM(t_stateBeforeClosingTagName, t, c); break;
      case AfterClosingTagName: CALLM(t_stateAfterClosingTagName, t, c); break;
      case InAttributeValueNq: CALLM(t_stateInAttributeValueNoQuotes, t, c); break;
      case InSelfClosingTag: CALLM(t_stateInSelfClosingTag, t, c); break; case InDeclaration: FOLDED("declaration"); break;
      case BeforeDeclaration: CALLM(t_stateBeforeDeclaration, t, c); break; case BeforeComment: CALLM(t_stateBeforeComment, t, c); break;
      case InProcessingInstruction: FOLDED("processing instruction"); break; case InEntity: CALLM(t_stateInEntity, t); break;
    }
    TSET(index, TG(index) + 1);
  }
  CALLM(t_cleanup, t);
}
M void t_handleTrailingData(Tok *t) {
  num_t endIndex = SLEN(FS(t, buffer)) + TG(offset); int st = (int)TG(state);
  if (st == InCommentLike) FOLDED("unterminated comment");
  if (st == BeforeDeclaration || st == InSpecialComment || st == BeforeComment) { CALLM(p_oncomment, TCBS, FN(t, sectionStart), MN(endIndex), MN(0)); return; }
  if (st == CDATASequence || st == DeclarationSequence || st == InDeclaration) FOLDED("trailing declaration");
  if (TG(sectionStart) >= endIndex) return;
  if (!(st >= InTagName && st <= InAttributeValueNq && st != BeforeClosingTagName)) CALLM(p_ontext, TCBS, FN(t, sectionStart), MN(endIndex));   // inside a tag: dropped
}
M void t_finish(Tok *t) {
  FI(t, finished) = 1; if (TG(state) == InEntity) FOLDED("entity at the end of the input"); CALLM(t_handleTrailingData, t); CALLM(p_onend, TCBS);
}
M void t_reset(Tok *t) {
  TSET(state, Text); FS(t, buffer) = SEMPTY; TSET(sectionStart, 0); TSET(index, 0); TSET(baseState, Text);
  FI(t, isSpecial) = 0; FP(t, currentSequence) = (void *)&Empty; TSET(sequenceIndex, 0); FI(t, running) = 1; FI(t, finished) = 0; TSET(offset, 0);
}
M void t_write(Tok *t, S chunk) { TSET(offset, TG(offset) + SLEN(FS(t, buffer))); FS(t, buffer) = chunk; CALLM(t_parse, t); }
M void t_end(Tok *t) { if (FI(t, running) && !FI(t, finished)) CALLM(t_finish, t); }

// ---------------------------------------------------------------- Parser: construction and driving
M void p_reset(Par *p) {
  ABSENT(p, onreset); CALLM(t_reset, (Tok *)FP(p, tokenizer));
  FS(p, tagname) = SEMPTY; FS(p, attribname) = SEMPTY; FS(p, attribvalue) = SEMPTY; FP(p, attribs) = NULL;
  VCHK(STACK); STACK->len = 0; FP(p, openCounts) = NULL; PSET(startIndex, 0); PSET(endIndex, 0); ABSENT(p, onparserinit);
  VCHK((SVec *)FP(p, buffers)); ((SVec *)FP(p, buffers))->len = 0;
  VCHK(FCTX); FCTX->len = 0; VPUSH(FCTX, MN(FC_None));   // foreignContext.length = 0; unshift(None)
  PSET(bufferOffset, 0); PSET(writeIndex, 0); FI(p, ended) = 0;
}
M void p_write(Par *p, S chunk) {
  if (FI(p, ended)) FOLDED("write after end");
  VPUSH((SVec *)FP(p, buffers), chunk);
  if (FI((Tok *)FP(p, tokenizer), running)) { PSET(writeIndex, PG(writeIndex) + 1); CALLM(t_write, (Tok *)FP(p, tokenizer), chunk); }
}
M void p_end(Par *p, S chunk) {
  if (FI(p, ended)) FOLDED("end after end");
  if (SLEN(chunk)) CALLM(p_write, p, chunk);
  FI(p, ended) = 1; CALLM(t_end, (Tok *)FP(p, tokenizer));
}
M void p_parseComplete(Par *p, S data) { CALLM(p_reset, p); CALLM(p_end, p, data); }
static Par *parser_new(Cbs *cbs) {
  Par *p = obj_new(&par_hc); Tok *t = obj_new(&tok_hc); Dec *d = obj_new(&dec_hc);
  FP(p, cbs) = cbs; FS(p, tagname) = SEMPTY; FS(p, attribname) = SEMPTY; FS(p, attribvalue) = SEMPTY;
  FP(p, stack) = vec_new(); FP(p, buffers) = vec_new(); FP(p, foreignContext) = vec_new();
  PSET(openTagStart, 0); PSET(startIndex, 0); PSET(endIndex, 0); PSET(bufferOffset, 0); PSET(writeIndex, 0);
  FP(d, tok) = t; DSET(dstate, 0); DSET(consumed, 1); DSET(result, 0); DSET(decodeMode, DM_Strict); DSET(runLength, 0);
  FP(t, tcbs) = p; FP(t, entityDecoder) = d; TSET(entityStart, 0); CALLM(t_reset, t); FP(p, tokenizer) = t; VPUSH(FCTX, MN(FC_None));
  ABSENT(p, onparserinit); return p;
}

static S s_static(const char *p, size_t n) {   // a string that is never freed (constants, the input)
#ifdef SOBJ
  SO *s = malloc(sizeof(SO) + n + 1); s->len = (uint32_t)n; s->hash = 0; s->kind = 1; s->stat = 1; s->p = s->b; memcpy(s->b, p, n); return s;
#else
  return (S){p, (uint32_t)n};
#endif
}
static void init_tables(void) {
  static char chars[128]; for (int i = 0; i < 128; i++) { chars[i] = (char)i; CHR[i] = s_static(&chars[i], 1); }
#ifdef SOBJ
  SEMPTY = s_static("", 0);
#endif
  cset_add(&VOID_ELEMENTS, "area base basefont br col command embed frame hr img input isindex keygen link meta param source track wbr", 1);
  cset_add(&FOREIGN_CTX, "math svg", 1); cset_add(&HTML_INTEGRATION, "mi mo mn ms mtext annotation-xml foreignObject desc title", 1);
  for (int i = 1; i < 15; i++) cset_add(&IMPLIED[i], IMPLIED_SETS[i], 1);
  for (size_t i = 0; i < sizeof OIC / sizeof OIC[0]; i++) cset_add(&OPEN_IMPLIES_CLOSE, OIC[i].keys, OIC[i].set);
  for (size_t k = 0; k < sizeof ENT / sizeof ENT[0]; k++) {
    uint32_t *b = &LENGTH_BITS[(int)ENT[k].name[0]][(int)ENT[k].name[1]]; *b |= ENT[k].len <= 16 ? 1u << (ENT[k].len - 2) : 0x8000;
    if (ENT[k].legacy) *b |= 1u << (ENT[k].len - 2 + 16);
  }
}

int main(void) {
  init_tables();
  static const char unit[] = "<div class='row' id=r1><span title=\"a &amp; b\">cell &amp; more &#x41;</span><!-- c --><a href='/x?y=1&z=2'>link</a><br/><p>text<b>bold</b></p></div>\n";
  size_t ul = sizeof unit - 1, n = ul * 10000;   // unit.repeat(10000), flattened
  char *bb = malloc(n + 1); for (size_t i = 0; i < 10000; i++) memcpy(bb + i * ul, unit, ul);
  S big = s_static(bb, n);
  for (int round = 0; round < 15; round++) {
    bump_reset();   // the previous round's strings and attribs objects are all dead
    Par *p = parser_new(cbs_new()); CALLM(p_parseComplete, p, big);   // `new Parser({...})` (leaked); parseComplete
  }
  printf("%lld %lld %lld %lld\n", CNT(opens), CNT(texts), CNT(attrs), CNT(comments)); return 0;
}
