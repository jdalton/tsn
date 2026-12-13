// tsn2_stack.h — Error.stack frames (sync frames only; docs/REPORT-v2lib.md "Error.stack").
//
// Capture: constructing an Error (and Error.captureStackTrace) records the return addresses of the native stack with
// libgcc's _Unwind_Backtrace (.eh_frame: no frame pointers needed) into a GC raw block hung off the error; a split program
// (emit_c_split.rs makefile) by a small table of its own (TSN2_UNWIND: tsn2_unwind.h) or its frame pointers (TSN2_FP). Nothing else is done until the stack is read.
// Symbolization (first read of .stack, inspect, the uncaught report):
//   - pc → C function: the executable's own .symtab (/proc/self/exe). Generated functions are named <p>_<16 hex id>
//     (f_ body, r_ resumable body, e_ / c_ call / construct entries); gcc's clones and split parts (.cold, .part.N,
//     .constprop.N, .isra.N) keep the prefix, so they map to the same function. Other functions (the runtime) are skipped.
//   - id → JS name / kind / file: the per-unit table in the linker section tsn2_fns (TSN2_FNSYM, one entry per unit,
//     emitted by src/emit_c.rs; collected through __start_ / __stop_, so every translation unit contributes its own).
//   - pc → C line: the program is compiled with -g1 (line tables only; tools/v2-libs.sh); a small DWARF 2–5 .debug_line
//     reader below maps the address to the last row of a generated source file (the primary .c file of its compilation
//     unit) at or before it inside the function (rows of runtime code inlined into the statement belong to rt
//     headers and are passed over). The line tables are in the executable, or (split builds, emit_c_split.rs makefile)
//     in the separate debug file its .gnu_debuglink names, next to it (`<exe>.debug`) or in its .debug/ directory.
//   - C line → TS line:col: the generated function's position table (tsn2_srcpos.h, src/emit_c_srcpos.rs) maps the C
//     lines of its instructions that have a source location to their location: line, column and, for code MIR inlining
//     copied (src/inline.rs), one JS frame per inlined function (innermost first); the inlined functions get their
//     tsn2_fns entries in the unit they were copied into (TSN2_FNSYMI).
// Everything fails soft: no unwinder, no symbols or no line table gives fewer frames or frames without a position, never
// a crash. Frames lost to gcc inlining and sibling calls are absent (TSN_V2_STACKS=full keeps them); async frames
// (`at async f`) and Node's internal frames are omitted; methods print their own name without the receiver's class.
#ifndef TSN2_STACK_H
#define TSN2_STACK_H
#include <unwind.h>
#ifdef __APPLE__
#include <mach-o/dyld.h>
#include <mach-o/loader.h>
#include <mach-o/nlist.h>
#else
#include <elf.h>
#endif
#include <fcntl.h>
#include <unistd.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include "tsn2_unwind.h"
#include "tsn2_pcloc.h"

typedef struct TsnFnSym2 { uint64_t id; uint32_t name, url, kind; } TsnFnSym2;
enum { TSN2_FK_PLAIN = 0, TSN2_FK_CTOR = 1, TSN2_FK_INIT = 2, TSN2_FK_HINT = 8 /* flag: an AGO hint entry (its clone is the frame) */ };
// Kept in generated C for profiling/size scripts; the link stage emits the globally deduplicated, sorted table in section
// `tsn2_fns` with string offsets into packed section `tsn2_fnstr` (docs/REPORT-v2size.md §14).
#define TSN2_FNSYM(h, name, url, kind)
#define TSN2_FNSYMI(h, name, url, kind)
int main(int argc, char **argv);
TSN2_SEC_BOUNDS(const TsnFnSym2, tsn2_fns);
extern const TsnFnSym2 tsn2_fns_tab[] TSN2_WEAK_REF;
extern const uint32_t tsn2_fns_n TSN2_WEAK_REF;
static inline const char *tsn2_fns_name(const TsnFnSym2 *s) { return (tsn2_fnstr_pool ? tsn2_fnstr_pool : "") + s->name; }
static inline const char *tsn2_fns_url(const TsnFnSym2 *s) { return (tsn2_fnstr_pool ? tsn2_fnstr_pool : "") + s->url; }

// ---- capture ----
typedef struct TsnBT2 { uint32_t n, limit; uintptr_t skip; uintptr_t pc[]; } TsnBT2;
typedef struct { uintptr_t *pc; uint32_t n, cap; } TsnBTW2;
#ifndef TSN2_FP
TSN2_FN _Unwind_Reason_Code tsn2_bt_step(struct _Unwind_Context *ctx, void *arg) {
  TsnBTW2 *w = (TsnBTW2 *)arg;
  if (w->n >= w->cap) return _URC_END_OF_STACK;
  uintptr_t pc = (uintptr_t)_Unwind_GetIP(ctx);
  if (pc) w->pc[w->n++] = pc;
  return _URC_NO_REASON;
}
#endif
TSN2_FN uint32_t tsn2_bt_limit_v(TsnV lim) {
  if (!tsn2_isnum(lim)) return 0;
  double d = tsn2_d(lim);
  if (!(d > 0)) return 0;
  return d >= 200 ? 200 : (uint32_t)d;
}
TSN2_FN uint32_t tsn2_bt_limit(void) {
  return tsn2_bt_limit_v(tsn2_getc(tsn2_error_ctor_v, "stackTraceLimit"));
}
// the frames of the current native stack (NULL when Error.stackTraceLimit is not a positive number); skip: the code of
// captureStackTrace's function argument (its frame and those above it are dropped)
TSN2_FN void *tsn2_bt_capture_raw(uint32_t limit, uint32_t cap, uintptr_t skip) {
  uintptr_t buf[256];
  TsnBTW2 w = { buf, 0, cap > 256 ? 256 : cap };
#ifdef TSN2_FP
  // up to main's frame; code without frame pointers in between (a callback of libc's) ends the chain early
  for (uintptr_t *fp = (uintptr_t *)__builtin_frame_address(0); w.n < w.cap;) {
    buf[w.n++] = fp[1];
    uintptr_t *up = (uintptr_t *)fp[0];
    if (up <= fp || (char *)up >= tsn2_gc.stack_base || ((uintptr_t)up & 7)) break;
    fp = up;
  }
#else
#ifdef TSN2_UNWIND
#ifndef __APPLE__
  w.n = tsn2_unw_walk(buf, w.cap, (uintptr_t)tsn2_gc.stack_base);
  if (!w.n)   // (no table in the executable)
#endif
#endif
  _Unwind_Backtrace(tsn2_bt_step, &w);
#endif
  TsnBT2 *bt = (TsnBT2 *)tsn2_alloc(TSN2_GK_RAW, sizeof(TsnBT2) + sizeof(uintptr_t) * w.n);
  if (!bt) tsn2_oom();
  bt->n = w.n; bt->limit = limit; bt->skip = skip;
  memcpy(bt->pc, buf, sizeof(uintptr_t) * w.n);
  return bt;
}
TSN2_FN void *tsn2_bt_capture_lim(TsnV lim, uintptr_t skip) {
  uint32_t limit = tsn2_bt_limit_v(lim);
  if (!limit) return NULL;
  uint32_t cap = limit * 4 + 32;
  return tsn2_bt_capture_raw(limit, cap, skip);
}
TSN2_FN void *tsn2_bt_capture(uintptr_t skip) {
  return tsn2_bt_capture_lim(tsn2_getc(tsn2_error_ctor_v, "stackTraceLimit"), skip);
}
TSN2_FN void *tsn2_bt_capture_n(uint32_t cap) {
  return tsn2_bt_capture_raw(0, cap, 0);
}

// ---- the executable's symbols and line table (loaded once, on the first symbolization) ----
typedef struct { uint64_t lo, hi, id; char p; } TsnSymF2;      // a function's code range (link-time addresses); p: the
                                                                // prefix of a generated one, 0 for the others
typedef struct { uint64_t addr; uint32_t line, cu; } TsnRow2;
#define TSN2_DW_FORGE 0xFFFFFFFEu   // TsnRow2.cu of a Forge function's row: line = its location index + 1  // a line-table row of a generated source file
TSN2_VAR struct {
  bool loaded, ok, has_pcloc;
  uint64_t bias, plain_ctor;
  TsnSymF2 *fn; size_t nfn;
  TsnRow2 *row; size_t nrow, caprow;
  TsnPcRow2 *pcrow; size_t npcrow;
  const TsnFnSym2 *sym; size_t nsym;         // sorted by id
} tsn2_dw;

TSN2_FN int tsn2_dw_fncmp(const void *a, const void *b) { const TsnSymF2 *x = a, *y = b; return x->lo < y->lo ? -1 : x->lo > y->lo; }
TSN2_FN int tsn2_dw_rowcmp(const void *a, const void *b) { const TsnRow2 *x = a, *y = b; return x->addr < y->addr ? -1 : x->addr > y->addr; }
// <p>_<16 hex>[.suffix]: a generated function
TSN2_FN bool tsn2_dw_genname(const char *s, char *p, uint64_t *id) {
  if (!strchr("fecr", s[0]) || !s[0] || s[1] != '_') return false;
  uint64_t v = 0;
  for (int i = 0; i < 16; i++) {
    char c = s[2 + i];
    if (c >= '0' && c <= '9') v = v * 16 + (uint64_t)(c - '0');
    else if (c >= 'a' && c <= 'f') v = v * 16 + (uint64_t)(c - 'a' + 10);
    else return false;
  }
  if (s[18] && s[18] != '.') return false;
  *p = s[0]; *id = v;
  return true;
}
TSN2_FN uint64_t tsn2_dw_uleb(const uint8_t **p, const uint8_t *e) {
  uint64_t v = 0; int s = 0;
  while (*p < e) { uint8_t b = *(*p)++; if (s < 64) v |= (uint64_t)(b & 0x7f) << s; s += 7; if (!(b & 0x80)) break; }
  return v;
}
TSN2_FN int64_t tsn2_dw_sleb(const uint8_t **p, const uint8_t *e) {
  int64_t v = 0; int s = 0; uint8_t b = 0;
  while (*p < e) { b = *(*p)++; if (s < 64) v |= (int64_t)(b & 0x7f) << s; s += 7; if (!(b & 0x80)) break; }
  if (s < 64 && (b & 0x40)) v |= -((int64_t)1 << s);
  return v;
}
TSN2_FN uint64_t tsn2_dw_un(const uint8_t **p, const uint8_t *e, int n) {
  if (e - *p < n) { *p = e; return 0; }
  uint64_t v = 0; for (int i = 0; i < n; i++) v |= (uint64_t)(*p)[i] << (8 * i);   // little-endian targets (x86-64, aarch64)
  *p += n; return v;
}
typedef struct { const uint8_t *p; size_t n; } TsnSec2;
// one attribute value of a DWARF 5 directory / file entry: a string (path) or a number (directory index); false: unknown form
TSN2_FN bool tsn2_dw_form(const uint8_t **p, const uint8_t *e, uint64_t form, bool dw64, TsnSec2 str, TsnSec2 lstr, const char **s, uint64_t *u) {
  *s = NULL; *u = 0;
  switch (form) {
    case 0x08: { const uint8_t *q = memchr(*p, 0, (size_t)(e - *p)); if (!q) return false; *s = (const char *)*p; *p = q + 1; return true; }
    case 0x1f: case 0x0e: {
      uint64_t off = tsn2_dw_un(p, e, dw64 ? 8 : 4); TsnSec2 t = form == 0x1f ? lstr : str;
      if (off >= t.n || !memchr(t.p + off, 0, t.n - off)) return false;
      *s = (const char *)t.p + off; return true;
    }
    case 0x0f: *u = tsn2_dw_uleb(p, e); return true;
    case 0x0b: *u = tsn2_dw_un(p, e, 1); return true;
    case 0x05: *u = tsn2_dw_un(p, e, 2); return true;
    case 0x06: *u = tsn2_dw_un(p, e, 4); return true;
    case 0x07: *u = tsn2_dw_un(p, e, 8); return true;
    case 0x1e: if (e - *p < 16) return false; *p += 16; return true;
    case 0x09: { uint64_t n = tsn2_dw_uleb(p, e); if ((uint64_t)(e - *p) < n) return false; *p += n; return true; }
    default: return false;
  }
}
TSN2_FN void tsn2_dw_row(uint64_t addr, uint32_t line, uint32_t cu) {
  if (cu == UINT32_MAX) return;
  if (tsn2_dw.nrow == tsn2_dw.caprow) {
    tsn2_dw.caprow = tsn2_dw.caprow ? tsn2_dw.caprow * 2 : 4096;
    TsnRow2 *r = (TsnRow2 *)realloc(tsn2_dw.row, sizeof(TsnRow2) * tsn2_dw.caprow);
    if (!r) tsn2_oom();
    tsn2_dw.row = r;
  }
  tsn2_dw.row[tsn2_dw.nrow++] = (TsnRow2){ addr, line, cu };
}
// the rows of every compilation unit's line program that belong to a generated source file
// the file table of the unit being read (grow-only, kept: one table per program): a --backend=forge object is one unit
// with a file per function (`<fn>.forge`, thousands of them), so no fixed bound
TSN2_VAR struct { uint32_t *map; const char **path; uint64_t *dir; uint32_t cap; } tsn2_dwf;
TSN2_FN void tsn2_dw_file(uint32_t *nfile, const char *path, uint64_t dix) {
  if (*nfile == tsn2_dwf.cap) {
    uint32_t c = tsn2_dwf.cap ? tsn2_dwf.cap * 2 : 1024;
    uint32_t *m = (uint32_t *)realloc(tsn2_dwf.map, sizeof(uint32_t) * c); if (!m) tsn2_oom(); tsn2_dwf.map = m;
    const char **pa = (const char **)realloc(tsn2_dwf.path, sizeof(const char *) * c); if (!pa) tsn2_oom(); tsn2_dwf.path = pa;
    uint64_t *d = (uint64_t *)realloc(tsn2_dwf.dir, sizeof(uint64_t) * c); if (!d) tsn2_oom(); tsn2_dwf.dir = d;
    tsn2_dwf.cap = c;
  }
  tsn2_dwf.path[*nfile] = path; tsn2_dwf.dir[*nfile] = dix; (*nfile)++;
}
TSN2_FN void tsn2_dw_lines(TsnSec2 dl, TsnSec2 str, TsnSec2 lstr) {
  const uint8_t *p = dl.p, *end = dl.p + dl.n;
  uint32_t cuno = 0;
  while (end - p > 4) {
    bool dw64 = false;
    uint64_t len = tsn2_dw_un(&p, end, 4);
    if (len == 0xffffffffu) { dw64 = true; len = tsn2_dw_un(&p, end, 8); }
    if (len > (uint64_t)(end - p)) return;
    const uint8_t *cu_end = p + len;
    uint16_t ver = (uint16_t)tsn2_dw_un(&p, cu_end, 2);
    if (ver < 2 || ver > 5) { p = cu_end; continue; }
    int asz = 8;
    if (ver >= 5) { asz = (int)tsn2_dw_un(&p, cu_end, 1); tsn2_dw_un(&p, cu_end, 1); }
    uint64_t hlen = tsn2_dw_un(&p, cu_end, dw64 ? 8 : 4);
    const uint8_t *prog = p + hlen;
    if (prog > cu_end) { p = cu_end; continue; }
    uint8_t min_inst = (uint8_t)tsn2_dw_un(&p, cu_end, 1);
    if (ver >= 4) tsn2_dw_un(&p, cu_end, 1);   // maximum_operations_per_instruction (VLIW only)
    tsn2_dw_un(&p, cu_end, 1);                 // default_is_stmt
    int8_t line_base = (int8_t)tsn2_dw_un(&p, cu_end, 1);
    uint8_t line_range = (uint8_t)tsn2_dw_un(&p, cu_end, 1), op_base = (uint8_t)tsn2_dw_un(&p, cu_end, 1);
    if (!line_range || !op_base) { p = cu_end; continue; }
    const uint8_t *std_len = p; p += op_base - 1;
    // files: the generated source is the unit's primary file (DWARF 5: file 0; before: file 1, as gcc writes it), a .c
    // file (the runtime is headers); fmap: file index → this unit's number (UINT32_MAX: another file)
    uint32_t nfile = 0; uint32_t ndir = 0; bool bad = false;
#define fmap tsn2_dwf.map
#define fpath tsn2_dwf.path
#define fdir tsn2_dwf.dir
    if (ver >= 5) {
      for (int pass = 0; pass < 2 && !bad; pass++) {
        uint8_t nfmt = (uint8_t)tsn2_dw_un(&p, prog, 1);
        uint64_t fmt[32][2];
        if (nfmt > 32) { bad = true; break; }
        for (int i = 0; i < nfmt; i++) { fmt[i][0] = tsn2_dw_uleb(&p, prog); fmt[i][1] = tsn2_dw_uleb(&p, prog); }
        uint64_t cnt = tsn2_dw_uleb(&p, prog);
        for (uint64_t k = 0; k < cnt && !bad; k++) {
          const char *path = NULL; uint64_t dix = 0;
          for (int i = 0; i < nfmt; i++) {
            const char *s; uint64_t u;
            if (!tsn2_dw_form(&p, prog, fmt[i][1], dw64, str, lstr, &s, &u)) { bad = true; break; }
            if (fmt[i][0] == 1) path = s; else if (fmt[i][0] == 2) dix = u;
          }
          if (bad) break;
          if (pass == 0) ndir++;
          else tsn2_dw_file(&nfile, path, dix);
        }
      }
    } else {
      while (p < prog && *p) p += strlen((const char *)p) + 1;   // include_directories
      p++;
      tsn2_dw_file(&nfile, NULL, 0);   // file numbers start at 1 before DWARF 5
      while (p < prog && *p) {
        const char *path = (const char *)p; p += strlen(path) + 1;
        uint64_t dix = tsn2_dw_uleb(&p, prog); tsn2_dw_uleb(&p, prog); tsn2_dw_uleb(&p, prog);
        tsn2_dw_file(&nfile, path, dix);
      }
    }
    (void)ndir;
    if (bad) { p = cu_end; continue; }
    uint32_t prim = ver >= 5 ? 0 : 1;
    const char *pp = prim < nfile ? fpath[prim] : NULL;
    size_t lpp = pp ? strlen(pp) : 0;
    bool gen = pp && lpp > 2 && !strcmp(pp + lpp - 2, ".c");
    for (uint32_t k = 0; k < nfile; k++) {
      fmap[k] = gen && fpath[k] && fdir[k] == fdir[prim] && !strcmp(fpath[k], pp) ? cuno : UINT32_MAX;
      // code of --backend=forge (src/emit_forge.rs): `<fn>.forge`, whose line n is location n - 1 of the function's table
      size_t lf = fpath[k] ? strlen(fpath[k]) : 0;
      if (lf > 6 && !strcmp(fpath[k] + lf - 6, ".forge")) fmap[k] = TSN2_DW_FORGE;
    }
    cuno++;
    // the line program (DWARF 5 §6.2.5)
    p = prog;
    uint64_t addr = 0; uint32_t file = 1, line = 1;
#define TSN2_DW_EMIT() tsn2_dw_row(addr, line, file < nfile ? fmap[file] : UINT32_MAX)
    while (p < cu_end) {
      uint8_t op = *p++;
      if (op >= op_base) {
        uint32_t adj = (uint32_t)(op - op_base);
        addr += (uint64_t)(adj / line_range) * min_inst;
        line = (uint32_t)((int64_t)line + line_base + (int64_t)(adj % line_range));
        TSN2_DW_EMIT();
        continue;
      }
      switch (op) {
        case 0: {
          uint64_t n = tsn2_dw_uleb(&p, cu_end);
          const uint8_t *q = p + n;
          if (!n || q > cu_end) { p = cu_end; break; }
          uint8_t sub = *p++;
          if (sub == 1) { addr = 0; file = 1; line = 1; }   // end_sequence (its row only closes the sequence)
          else if (sub == 2) addr = tsn2_dw_un(&p, q, asz);
          p = q;
          break;
        }
        case 1: TSN2_DW_EMIT(); break;
        case 2: addr += tsn2_dw_uleb(&p, cu_end) * min_inst; break;
        case 3: line = (uint32_t)((int64_t)line + tsn2_dw_sleb(&p, cu_end)); break;
        case 4: file = (uint32_t)tsn2_dw_uleb(&p, cu_end); break;
        case 5: tsn2_dw_uleb(&p, cu_end); break;
        case 8: addr += (uint64_t)((255 - op_base) / line_range) * min_inst; break;
        case 9: addr += tsn2_dw_un(&p, cu_end, 2); break;
        case 6: case 7: case 10: case 11: break;
        default: for (int i = 0; i < std_len[op - 1]; i++) tsn2_dw_uleb(&p, cu_end); break;
      }
    }
#undef TSN2_DW_EMIT
#undef fmap
#undef fpath
#undef fdir
    p = cu_end;
  }
}
// the globally deduplicated sorted table in tsn2_fns + its packed string pool in tsn2_fnstr
TSN2_VAR bool tsn2_fns_loaded;
TSN2_FN void tsn2_fns_load(void) {
  tsn2_fns_loaded = true;
  tsn2_unpack(__start_tsn2_fns);    // tsn2_pack.h
  tsn2_unpack(__start_tsn2_fnstr);  // tsn2_pack.h
  if (tsn2_fns_tab && &tsn2_fns_n && tsn2_fns_n) {
    tsn2_dw.sym = tsn2_fns_tab;
    tsn2_dw.nsym = tsn2_fns_n;
  }
}
TSN2_FN const TsnFnSym2 *tsn2_dw_sym(uint64_t id) {
  if (!tsn2_fns_loaded) tsn2_fns_load();
  size_t lo = 0, hi = tsn2_dw.nsym;
  while (lo < hi) { size_t mid = (lo + hi) / 2; if (tsn2_dw.sym[mid].id < id) lo = mid + 1; else hi = mid; }
  return lo < tsn2_dw.nsym && tsn2_dw.sym[lo].id == id ? &tsn2_dw.sym[lo] : NULL;
}
TSN2_FN const char *tsn2_fn_url(uint64_t id) { const TsnFnSym2 *s = tsn2_dw_sym(id); return s ? tsn2_fns_url(s) : NULL; }
TSN2_FN const char *tsn2_fn_name(uint64_t id) { const TsnFnSym2 *s = tsn2_dw_sym(id); return s ? tsn2_fns_name(s) : NULL; }
#ifdef __APPLE__
// Map a Mach-O 64-bit file read-only (NULL: not one)
TSN2_FN const uint8_t *tsn2_macho_map(const char *path, size_t *szp) {
  int fd = open(path, O_RDONLY);
  if (fd < 0) return NULL;
  struct stat st;
  if (fstat(fd, &st) || st.st_size < (off_t)sizeof(struct mach_header_64)) { close(fd); return NULL; }
  size_t sz = (size_t)st.st_size;
  const uint8_t *m = (const uint8_t *)mmap(NULL, sz, PROT_READ, MAP_PRIVATE, fd, 0);
  close(fd);
  if (m == MAP_FAILED) return NULL;
  const struct mach_header_64 *mh = (const struct mach_header_64 *)m;
  if (mh->magic != MH_MAGIC_64 || sizeof *mh + mh->sizeofcmds > sz) { munmap((void *)m, sz); return NULL; }
  *szp = sz;
  return m;
}
TSN2_FN void tsn2_macho_dwarf(const uint8_t *m, size_t sz, TsnSec2 *dl, TsnSec2 *str, TsnSec2 *lstr) {
  const struct mach_header_64 *mh = (const struct mach_header_64 *)m;
  const uint8_t *p = m + sizeof *mh, *end = p + mh->sizeofcmds;
  for (uint32_t i = 0; i < mh->ncmds && p + sizeof(struct load_command) <= end; i++) {
    const struct load_command *lc = (const struct load_command *)p;
    if (lc->cmdsize < sizeof *lc || p + lc->cmdsize > end) break;
    if (lc->cmd == LC_SEGMENT_64 && lc->cmdsize >= sizeof(struct segment_command_64)) {
      const struct segment_command_64 *seg = (const struct segment_command_64 *)p;
      if (!strncmp(seg->segname, "__DWARF", 16)) {
        const struct section_64 *sec = (const struct section_64 *)(seg + 1);
        for (uint32_t j = 0; j < seg->nsects && (const uint8_t *)(sec + j + 1) <= p + lc->cmdsize; j++) {
          if ((uint64_t)sec[j].offset + sec[j].size > sz) continue;
          TsnSec2 s = { m + sec[j].offset, (size_t)sec[j].size };
          if (!strncmp(sec[j].sectname, "__debug_line", 16)) *dl = s;
          else if (!strncmp(sec[j].sectname, "__debug_str", 16)) *str = s;
          else if (!strncmp(sec[j].sectname, "__debug_line_str", 16)) *lstr = s;
        }
      }
    }
    p += lc->cmdsize;
  }
}
TSN2_FN void tsn2_dw_load(void) {
  tsn2_dw.loaded = true;
  if (!tsn2_fns_loaded) tsn2_fns_load();
  if (!tsn2_pt.loaded) tsn2_pt_load();
  char raw[4096], exe[4096]; uint32_t rsz = (uint32_t)sizeof raw;
  if (_NSGetExecutablePath(raw, &rsz) != 0) return;
  const char *ep = realpath(raw, exe) ? exe : raw;
  size_t sz = 0;
  const uint8_t *m = tsn2_macho_map(ep, &sz);
  if (!m) return;
  const struct mach_header_64 *mh = (const struct mach_header_64 *)m;
  const uint8_t *p = m + sizeof *mh, *end = p + mh->sizeofcmds;
  const struct symtab_command *sym = NULL;
  uint64_t text_hi = 0;
  uint8_t text_sect = 0, sect_idx = 0;
  for (uint32_t i = 0; i < mh->ncmds && p + sizeof(struct load_command) <= end; i++) {
    const struct load_command *lc = (const struct load_command *)p;
    if (lc->cmdsize < sizeof *lc || p + lc->cmdsize > end) break;
    if (lc->cmd == LC_SYMTAB && lc->cmdsize >= sizeof *sym) sym = (const struct symtab_command *)p;
    else if (lc->cmd == LC_SEGMENT_64 && lc->cmdsize >= sizeof(struct segment_command_64)) {
      const struct segment_command_64 *seg = (const struct segment_command_64 *)p;
      const struct section_64 *sec = (const struct section_64 *)(seg + 1);
      for (uint32_t j = 0; j < seg->nsects && (const uint8_t *)(sec + j + 1) <= p + lc->cmdsize; j++) {
        sect_idx++;
        if (!strncmp(seg->segname, "__TEXT", 16) && !strncmp(sec[j].sectname, "__text", 16)) {
          text_sect = sect_idx;
          text_hi = sec[j].addr + sec[j].size;
        }
      }
    }
    p += lc->cmdsize;
  }
  if (!sym || !sym->nsyms || (uint64_t)sym->symoff + (uint64_t)sym->nsyms * sizeof(struct nlist_64) > sz || (uint64_t)sym->stroff + sym->strsize > sz) {
    munmap((void *)m, sz); return;
  }
  const struct nlist_64 *nl = (const struct nlist_64 *)(m + sym->symoff);
  const char *strtab = (const char *)(m + sym->stroff);
  bool have_bias = false;
  tsn2_dw.fn = (TsnSymF2 *)malloc(sizeof(TsnSymF2) * (sym->nsyms ? sym->nsyms : 1));
  if (!tsn2_dw.fn) { munmap((void *)m, sz); return; }
  for (uint32_t i = 0; i < sym->nsyms; i++) {
    if ((nl[i].n_type & N_STAB) || (nl[i].n_type & N_TYPE) != N_SECT || !nl[i].n_value) continue;
    if (text_sect && nl[i].n_sect != text_sect) continue;
    if (nl[i].n_un.n_strx >= sym->strsize) continue;
    const char *n = strtab + nl[i].n_un.n_strx;
    if (*n == '_') n++;
    if (!have_bias && !strcmp(n, "main")) {
      int (*mp)(int, char **) = main;
      tsn2_dw.bias = (uint64_t)(uintptr_t)mp - nl[i].n_value;
      have_bias = true;
    }
    char px = 0; uint64_t id = 0;
    if (!tsn2_dw_genname(n, &px, &id)) { px = 0; id = 0; }
    tsn2_dw.fn[tsn2_dw.nfn++] = (TsnSymF2){ nl[i].n_value, nl[i].n_value, id, px };
  }
  if (!have_bias) {
    tsn2_dw.bias = (uint64_t)_dyld_get_image_vmaddr_slide(0);
    have_bias = true;
  }
  qsort(tsn2_dw.fn, tsn2_dw.nfn, sizeof(TsnSymF2), tsn2_dw_fncmp);
  for (size_t i = 0; i < tsn2_dw.nfn; i++) {
    uint64_t hi = (i + 1 < tsn2_dw.nfn) ? tsn2_dw.fn[i + 1].lo : (text_hi > tsn2_dw.fn[i].lo ? text_hi : tsn2_dw.fn[i].lo + 4096);
    tsn2_dw.fn[i].hi = hi;
  }
  // Optional DWARF line tables from a sibling .dSYM bundle (<exe>.dSYM/Contents/Resources/DWARF/<base>)
  TsnSec2 dl = {0}, str = {0}, lstr = {0};
  tsn2_macho_dwarf(m, sz, &dl, &str, &lstr);
  if (!dl.p && tsn2_pt.n) {
    const char *base = strrchr(ep, '/'); base = base ? base + 1 : ep;
    char dpath[8192];
    snprintf(dpath, sizeof dpath, "%s.dSYM/Contents/Resources/DWARF/%s", ep, base);
    size_t dsz = 0;
    const uint8_t *dm = tsn2_macho_map(dpath, &dsz);
    if (dm) {
      tsn2_macho_dwarf(dm, dsz, &dl, &str, &lstr);
      if (!dl.p) munmap((void *)dm, dsz);
    }
  }
  if (dl.p && tsn2_pt.n) {
    tsn2_dw_lines(dl, str, lstr);
    if (tsn2_dw.nrow) qsort(tsn2_dw.row, tsn2_dw.nrow, sizeof(TsnRow2), tsn2_dw_rowcmp);
  }
  tsn2_dw.ok = true;
}
#else
// an ELF file mapped read-only (NULL: not one)
TSN2_FN const uint8_t *tsn2_dw_map(const char *path, size_t *szp) {
  int fd = open(path, O_RDONLY);
  if (fd < 0) return NULL;
  struct stat st;
  if (fstat(fd, &st) || st.st_size < (off_t)sizeof(Elf64_Ehdr)) { close(fd); return NULL; }
  size_t sz = (size_t)st.st_size;
  const uint8_t *m = (const uint8_t *)mmap(NULL, sz, PROT_READ, MAP_PRIVATE, fd, 0);
  close(fd);
  if (m == MAP_FAILED) return NULL;
  const Elf64_Ehdr *eh = (const Elf64_Ehdr *)m;
  if (memcmp(eh->e_ident, ELFMAG, SELFMAG) || eh->e_ident[EI_CLASS] != ELFCLASS64 || !eh->e_shoff || eh->e_shentsize != sizeof(Elf64_Shdr) ||
      eh->e_shoff + (uint64_t)eh->e_shnum * sizeof(Elf64_Shdr) > sz || eh->e_shstrndx >= eh->e_shnum) { munmap((void *)m, sz); return NULL; }
  *szp = sz;
  return m;
}
// the line-table sections of a mapped ELF file; dlink: its .gnu_debuglink file name (or NULL)
TSN2_FN void tsn2_dw_secs(const uint8_t *m, size_t sz, TsnSec2 *dl, TsnSec2 *str, TsnSec2 *lstr, const Elf64_Shdr **symtab, const char **dlink) {
  const Elf64_Ehdr *eh = (const Elf64_Ehdr *)m;
  const Elf64_Shdr *sh = (const Elf64_Shdr *)(m + eh->e_shoff);
  const char *shstr = (const char *)m + sh[eh->e_shstrndx].sh_offset;
  for (int i = 0; i < eh->e_shnum; i++) {
    if (sh[i].sh_type == SHT_NOBITS || sh[i].sh_offset + sh[i].sh_size > sz) continue;
    const char *n = shstr + sh[i].sh_name;
    TsnSec2 s = { m + sh[i].sh_offset, (size_t)sh[i].sh_size };
    bool z = (sh[i].sh_flags & SHF_COMPRESSED) != 0;   // compressed debug sections: not read (no positions)
    if (sh[i].sh_type == SHT_SYMTAB) { if (symtab) *symtab = &sh[i]; }
    else if (!z && !strcmp(n, ".debug_line")) *dl = s;
    else if (!z && !strcmp(n, ".debug_str")) *str = s;
    else if (!z && !strcmp(n, ".debug_line_str")) *lstr = s;
    else if (dlink && !strcmp(n, ".gnu_debuglink") && s.n && memchr(s.p, 0, s.n)) *dlink = (const char *)s.p;
  }
}
static inline int64_t tsn2_dw_zz(const uint8_t **p, const uint8_t *e) {
  uint64_t u = tsn2_dw_uleb(p, e);
  return (int64_t)(u >> 1) ^ -(int64_t)(u & 1);
}
// Load compact post-link tsn2_pcloc section if present (replaces .symtab + .debug_line/prog.debug, survives strip & PIE/ASLR)
TSN2_FN bool tsn2_dw_load_pcloc(const uint8_t *m, size_t sz) {
  const Elf64_Ehdr *eh = (const Elf64_Ehdr *)m;
  const Elf64_Shdr *sh = (const Elf64_Shdr *)(m + eh->e_shoff);
  const char *shstr = (const char *)m + sh[eh->e_shstrndx].sh_offset;
  for (int i = 0; i < eh->e_shnum; i++) {
    if (sh[i].sh_type != SHT_PROGBITS || (sh[i].sh_flags & SHF_ALLOC) || strcmp(shstr + sh[i].sh_name, "tsn2_pcloc")) continue;
    if (sh[i].sh_offset + sh[i].sh_size > sz || sh[i].sh_size < sizeof(TsnPcLocHdr2)) return false;
    const uint8_t *b = m + sh[i].sh_offset;
    const TsnPcLocHdr2 *h = (const TsnPcLocHdr2 *)b;
    if (h->magic != TSN2_PCLOC_MAGIC || sizeof *h + (uint64_t)h->zsize > sh[i].sh_size) return false;
    uint8_t *raw = (uint8_t *)malloc(h->raw_size ? h->raw_size : 1);
    if (!raw) return false;
    bool ok = tsn2_decompress(raw, h->raw_size, b + sizeof *h, h->zsize, (h->flags & TSN2_PCLOC_LZMA) != 0);
    if (!ok) { free(raw); return false; }
    int (*mp)(int, char **) = main;
    tsn2_dw.bias = (uint64_t)(uintptr_t)mp - h->main_addr;
    tsn2_dw.plain_ctor = h->plain_ctor;
    tsn2_dw.fn = (TsnSymF2 *)malloc(sizeof(TsnSymF2) * (h->nfn ? h->nfn : 1));
    tsn2_dw.pcrow = (TsnPcRow2 *)malloc(sizeof(TsnPcRow2) * (h->nrow ? h->nrow : 1));
    if (!tsn2_dw.fn || !tsn2_dw.pcrow) { free(raw); free(tsn2_dw.fn); free(tsn2_dw.pcrow); tsn2_dw.fn = NULL; tsn2_dw.pcrow = NULL; return false; }
    const uint8_t *q = raw, *qe = raw + h->raw_size;
    uint64_t lo = 0; int64_t fi = 0;
    for (uint32_t j = 0; j < h->nfn; j++) {
      lo += tsn2_dw_uleb(&q, qe);
      uint64_t fsz = tsn2_dw_uleb(&q, qe);
      char p = q < qe ? (char)*q++ : 0;
      uint64_t id = 0;
      if (p) {
        fi += tsn2_dw_zz(&q, qe);
        if (fi >= 0 && (size_t)fi < tsn2_dw.nsym) id = tsn2_dw.sym[fi].id;
      }
      tsn2_dw.fn[j] = (TsnSymF2){ lo, lo + fsz, id, p };
    }
    tsn2_dw.nfn = h->nfn;
    uint64_t a = 0; int64_t pt = 0, k = 0;
    for (uint32_t j = 0; j < h->nrow; j++) {
      uint64_t v = tsn2_dw_uleb(&q, qe);
      a += v >> 1;
      if (v & 1u) {
        tsn2_dw.pcrow[j] = (TsnPcRow2){ a, UINT32_MAX, 0 };
      } else {
        pt += tsn2_dw_zz(&q, qe);
        k += tsn2_dw_zz(&q, qe);
        tsn2_dw.pcrow[j] = (TsnPcRow2){ a, (uint32_t)pt, (uint32_t)k };
      }
    }
    tsn2_dw.npcrow = h->nrow;
    free(raw);
    tsn2_dw.has_pcloc = true;
    tsn2_dw.ok = true;
    return true;
  }
  return false;
}
TSN2_FN void tsn2_dw_load(void) {
  tsn2_dw.loaded = true;
  if (!tsn2_fns_loaded) tsn2_fns_load();
  if (!tsn2_pt.loaded) tsn2_pt_load();
  // the executable: prefer compact tsn2_pcloc (works stripped without prog.debug), else .symtab + .debug_line
  size_t sz = 0;
  const uint8_t *m = tsn2_dw_map("/proc/self/exe", &sz);
  if (!m) return;
  if (tsn2_dw_load_pcloc(m, sz)) { munmap((void *)m, sz); return; }
  const Elf64_Ehdr *eh = (const Elf64_Ehdr *)m;
  const Elf64_Shdr *sh = (const Elf64_Shdr *)(m + eh->e_shoff);
  TsnSec2 dl = {0}, str = {0}, lstr = {0};
  const Elf64_Shdr *symtab = NULL;
  const char *dlink = NULL;
  tsn2_dw_secs(m, sz, &dl, &str, &lstr, &symtab, &dlink);
  if (!dl.p && dlink && tsn2_pt.n) {
    // the line tables in the separate debug file (same addresses): next to the executable, or in its .debug/ directory
    char exe[4096]; ssize_t n = readlink("/proc/self/exe", exe, sizeof exe - 1);
    if (n > 0) {
      exe[n] = 0;
      char *sl = strrchr(exe, '/');
      size_t dn = sl ? (size_t)(sl - exe) + 1 : 0;
      char path[8192];
      for (int k = 0; k < 2 && !dl.p; k++) {
        snprintf(path, sizeof path, "%.*s%s%s", (int)dn, exe, k ? ".debug/" : "", dlink);
        size_t dsz = 0;
        const uint8_t *dm = tsn2_dw_map(path, &dsz);
        if (dm) { TsnSec2 a = {0}, b = {0}, c = {0}; tsn2_dw_secs(dm, dsz, &a, &b, &c, NULL, NULL); if (a.p) { dl = a; str = b; lstr = c; } else munmap((void *)dm, dsz); }
      }
    }
  }
  if (!symtab || symtab->sh_link >= eh->e_shnum) return;
  const Elf64_Sym *sy = (const Elf64_Sym *)(m + symtab->sh_offset);
  size_t nsy = symtab->sh_size / sizeof(Elf64_Sym);
  const char *strtab = (const char *)m + sh[symtab->sh_link].sh_offset;
  size_t strsz = sh[symtab->sh_link].sh_size;
  bool have_bias = false;
  tsn2_dw.fn = (TsnSymF2 *)malloc(sizeof(TsnSymF2) * (nsy ? nsy : 1));
  if (!tsn2_dw.fn) return;
  for (size_t i = 0; i < nsy; i++) {
    if (sy[i].st_name >= strsz) continue;
    const char *n = strtab + sy[i].st_name;
    if (!have_bias && !strcmp(n, "main") && ELF64_ST_TYPE(sy[i].st_info) == STT_FUNC) {
      int (*mp)(int, char **) = main;   // PIE: the load bias is where main is minus where the file says it is
      tsn2_dw.bias = (uint64_t)(uintptr_t)mp - sy[i].st_value; have_bias = true;
    }
    char p = 0; uint64_t id = 0;
    if (ELF64_ST_TYPE(sy[i].st_info) != STT_FUNC || !sy[i].st_size || sy[i].st_shndx == SHN_UNDEF) continue;
    if (!tsn2_dw_genname(n, &p, &id)) { p = 0; id = 0; }
    tsn2_dw.fn[tsn2_dw.nfn++] = (TsnSymF2){ sy[i].st_value, sy[i].st_value + sy[i].st_size, id, p };
  }
  if (!have_bias) { tsn2_dw.nfn = 0; return; }
  qsort(tsn2_dw.fn, tsn2_dw.nfn, sizeof(TsnSymF2), tsn2_dw_fncmp);
  if (dl.p && tsn2_pt.n) {
    tsn2_dw_lines(dl, str, lstr);
    if (tsn2_dw.nrow) qsort(tsn2_dw.row, tsn2_dw.nrow, sizeof(TsnRow2), tsn2_dw_rowcmp);
  }
  tsn2_dw.ok = true;   // the mappings stay for the process's lifetime (only read)
}
#endif
TSN2_FN const TsnSymF2 *tsn2_dw_fn_at(uint64_t a) {
  size_t lo = 0, hi = tsn2_dw.nfn;
  while (lo < hi) { size_t mid = (lo + hi) / 2; if (tsn2_dw.fn[mid].lo <= a) lo = mid + 1; else hi = mid; }
  if (!lo) return NULL;
  const TsnSymF2 *f = &tsn2_dw.fn[lo - 1];
  return a < f->hi ? f : NULL;
}
// resolve link-time address a inside f to (pt, k) via tsn2_pcloc or .debug_line
TSN2_FN bool tsn2_dw_find_pt(uint64_t a, const TsnSymF2 *f, const TsnPT2 **pt_out, uint32_t *k_out) {
  if (tsn2_dw.has_pcloc) {
    size_t lo = 0, hi = tsn2_dw.npcrow;
    while (lo < hi) { size_t mid = (lo + hi) / 2; if (tsn2_dw.pcrow[mid].addr <= a) lo = mid + 1; else hi = mid; }
    if (!lo) return false;
    const TsnPcRow2 *r = &tsn2_dw.pcrow[lo - 1];
    if (r->addr < f->lo || r->pt_idx == UINT32_MAX || r->pt_idx >= tsn2_pt.n) return false;
    *pt_out = tsn2_pt.byid[r->pt_idx]; *k_out = r->k;
    return true;
  }
  size_t lo = 0, hi = tsn2_dw.nrow;
  while (lo < hi) { size_t mid = (lo + hi) / 2; if (tsn2_dw.row[mid].addr <= a) lo = mid + 1; else hi = mid; }
  if (!lo) return false;
  const TsnRow2 *r = &tsn2_dw.row[lo - 1];
  if (r->addr < f->lo) return false;
  if (r->cu == TSN2_DW_FORGE) {
    const TsnPT2 *ft = f->p ? tsn2_pt_byid(f->id) : NULL;
    if (!ft || !r->line || r->line - 1 >= ft->nloc) return false;
    *pt_out = ft; *k_out = r->line - 1;
    return true;
  }
  const TsnPT2 *t = f->p ? tsn2_pt_byid(f->id) : NULL;
  int64_t k = t ? tsn2_pt_cline(t, r->line) : -1;
  if (k < 0) {
    t = NULL;
    for (size_t i = 0; i < tsn2_pt.n; i++) {
      const TsnPT2 *q = tsn2_pt.byaddr[i];
      if (q->cline >= r->line) continue;
      int64_t kk = tsn2_pt_cline(q, r->line);
      if (kk < 0) continue;
      if (t && t->id != q->id) return false;
      t = q; k = kk;
    }
    if (!t) return false;
  }
  *pt_out = t; *k_out = (uint32_t)k;
  return true;
}
// the JS frames of the instruction at link-time address a inside f (its position table's entry for the C line), innermost
// first (more than one: code MIR inlining copied); 0: unknown
typedef struct { uint64_t id; uint32_t line, col; } TsnPosF2;
TSN2_FN uint32_t tsn2_dw_pos(uint64_t a, const TsnSymF2 *f, TsnPosF2 *out, uint32_t max) {
  const TsnPT2 *t = NULL; uint32_t k = 0;
  if (!tsn2_dw_find_pt(a, f, &t, &k)) return 0;
  TsnLocD2 d;
  if (!tsn2_pt_entry(t, k, &d)) return 0;
  if (!d.nf) {
    if (!max) return 0;
    out[0] = (TsnPosF2){ t->id, d.line, d.col };
    return 1;
  }
  if (d.nf > max) return 0;
  for (uint32_t i = 0; i < d.nf; i++) out[i] = (TsnPosF2){ d.f[i].id, d.f[i].line, d.f[i].col };
  return d.nf;
}
// resolve an Error's location handle: direct TsnLoc2* as-is; sentinel 1 (direct Error/runtime throw) or 2 (Error
// subclass super() chain) lazily resolved from e->bt using `pc - 1 - bias` (standard DWARF return-address rule)
TSN2_FN const TsnLoc2 *tsn2_err_resolve_loc(const TsnErr2 *e) {
  if (!e) return NULL;
  uintptr_t tag = (uintptr_t)e->loc;
  if (tag > 2) return e->loc;
  if (!e->bt) return NULL;
  if (!tsn2_dw.loaded) tsn2_dw_load();
  if (!tsn2_dw.ok) return NULL;
  bool is_sub = (tag == 2);
  const TsnBT2 *bt = (const TsnBT2 *)e->bt;
  for (uint32_t i = 0; i < bt->n; i++) {
    uint64_t a = (uint64_t)bt->pc[i] - 1 - tsn2_dw.bias;
    const TsnSymF2 *f = tsn2_dw_fn_at(a);
    if (!f || f->p == 'c' || f->p == 'e') continue;
    const TsnPT2 *pt = NULL; uint32_t k = 0;
    if (!tsn2_dw_find_pt(a, f, &pt, &k)) continue;
    const TsnLoc2 *loc = (const TsnLoc2 *)(pt->d + k);
    if (is_sub) {
      const TsnFnSym2 *s = tsn2_dw_sym(pt->id);
      if (s && (s->kind & 7) == TSN2_FK_CTOR) {
        size_t cn = 0; const char *c = tsn2_loc_callee(loc, &cn);
        if (!c || (cn == 5 && !memcmp(c, "super", 5))) continue;
      }
      is_sub = false;
    }
    return loc;
  }
  return NULL;
}

// Error.prepareStackTrace is set (then reading a stack calls it with CallSite objects: tsn2_bt_sites below)
TSN2_FN bool tsn2_bt_prepare_set(void) { return tsn2_iscallable(tsn2_getc(tsn2_error_ctor_v, "prepareStackTrace")); }

// ---- formatting ----
typedef struct { const TsnFnSym2 *s; const char *url; uint32_t line, col; uint64_t id; bool isnew; } TsnFrame2;
TSN2_FN void tsn2_bt_frame(TsnBuf2 *b, const TsnFrame2 *f) {
  const TsnFnSym2 *s = f->s;
  const char *url = f->url && *f->url ? f->url : "<anonymous>";
  char pos[48] = "";
  if (f->line) snprintf(pos, sizeof pos, ":%u:%u", f->line, f->col);
  tsn2_bputs(b, "\n    at ");
  const char *name = NULL, *sn = tsn2_fns_name(s);
  if ((s->kind & 7) == TSN2_FK_INIT) name = tsn2_esm ? NULL : "Object.<anonymous>";
  else if (f->isnew || (s->kind & 7) == TSN2_FK_CTOR) { tsn2_bputs(b, "new "); name = *sn ? sn : "<anonymous>"; }
  else if (*sn) name = sn;
  if (name) { tsn2_bputs(b, name); tsn2_bputs(b, " ("); }
  tsn2_bputs(b, url); tsn2_bputs(b, pos);
  if (name) tsn2_bputs(b, ")");
}
// "\n    at …" for each recorded frame of the program's own functions; top: the creation site (when the first frame's
// position is unknown)
// the JS frames of a recorded backtrace (fr: room for 256); *from: the first one to show
TSN2_FN uint32_t tsn2_bt_frames(TsnBT2 *bt, const TsnLoc2 *top, TsnFrame2 *fr, uint32_t *from_out) {
  *from_out = 0;
  if (!bt) return 0;
  if (!tsn2_dw.loaded) tsn2_dw_load();
  if (!tsn2_dw.ok) return 0;
  uint32_t n = 0; uint64_t prev_id = 0; char prev_p = 0;
  for (uint32_t i = 0; i < bt->n && n < 256; i++) {
    uint64_t a = (uint64_t)bt->pc[i] - 1 - tsn2_dw.bias;   // inside the call instruction
    const TsnSymF2 *f = tsn2_dw_fn_at(a);
    if (!f) continue;
    uint64_t pc_ctor = tsn2_dw.plain_ctor ? tsn2_dw.plain_ctor : (uint64_t)(uintptr_t)tsn2_plain_ctor - tsn2_dw.bias;
    if (f->lo == pc_ctor) { if (n) fr[n - 1].isnew = true; continue; }
    // the instruction's own function (also when gcc inlined it into another one, e.g. a module body into main), else the
    // generated function the address is in
    TsnPosF2 g[16];
    uint32_t ng = tsn2_dw_pos(a, f, g, 16);
    // inlined frames (all but the outermost JS frame of the entry chain): as they are
    for (uint32_t d = 0; d + 1 < ng && n < 256; d++) {
      const TsnFnSym2 *si = tsn2_dw_sym(g[d].id);
      if (si) fr[n++] = (TsnFrame2){ si, tsn2_fns_url(si), g[d].line, g[d].col, si->id, false };
    }
    const TsnPosF2 *ps = ng ? &g[ng - 1] : NULL;
    if (n >= 256) break;
    const TsnFnSym2 *s = tsn2_dw_sym(ps ? ps->id : f->p ? f->id : 0);
    if (!s) continue;
    char fp = f->p && f->id == s->id ? f->p : 'f';
    // an entry of the function the previous frame runs (its call / construct entry, the starter of a resumable body):
    // the same JS frame
    if (n && ng < 2 && prev_id == s->id && prev_p != fp) { if (fp == 'c') fr[n - 1].isnew = true; continue; }
    prev_id = s->id; prev_p = fp;
    // an AGO hint entry right outside its clone: the same JS function
    if (n && ng < 2 && (s->kind & TSN2_FK_HINT) && !strcmp(tsn2_fns_name(fr[n - 1].s), tsn2_fns_name(s)) && !strcmp(tsn2_fns_url(fr[n - 1].s), tsn2_fns_url(s))) continue;
    fr[n++] = (TsnFrame2){ s, tsn2_fns_url(s), ps ? ps->line : 0, ps ? ps->col : 0, s->id, false };
  }
  uint32_t from = 0;
  if (bt->skip) {   // captureStackTrace(o, fn): the frames above fn's outermost frame; none when fn is not on the stack
    const TsnSymF2 *sf = tsn2_dw_fn_at((uint64_t)bt->skip - tsn2_dw.bias);
    from = n;
    if (sf && sf->p) for (uint32_t i = 0; i < n; i++) if (fr[i].id == sf->id) from = i + 1;
  } else if (n && !fr[0].line && top) {
    TsnLocInfo2 li;
    if (tsn2_loc_info(top, &li)) { fr[0].url = li.url; fr[0].line = li.line; fr[0].col = li.col; }
  }
  *from_out = from;
  return n;
}
TSN2_FN void tsn2_bt_format(void *bt0, TsnBuf2 *b, const TsnLoc2 *top) {
  TsnBT2 *bt = (TsnBT2 *)bt0;
  TsnFrame2 fr[256]; uint32_t from, n = tsn2_bt_frames(bt, top, fr, &from);
  for (uint32_t i = from; i < n && i - from < bt->limit; i++) tsn2_bt_frame(b, &fr[i]);
}

// ---- Error.prepareStackTrace(error, callSites): the frames as CallSite objects (depd, source-map-support, callsites) ----
// A CallSite keeps what the formatter prints as hidden own properties; `this` and the function object are not recorded
// (getThis / getFunction give undefined, as V8 does for strict code).
TSN2_VAR TsnObj2 *tsn2_callsite_proto; TSN2_VAR TsnHC2 *tsn2_callsite_hc;
#define TSN2_CS_GET(fn, key) TSN2_FN TsnV fn(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) { (void)f; (void)argc; (void)argv; return tsn2_isobj(t) ? tsn2_getc(t, key) : TSN2_UNDEF; }
#define TSN2_CS_CONST(fn, v) TSN2_FN TsnV fn(struct TsnFn2 *f, TsnV t, int argc, const TsnV *argv) { (void)f; (void)t; (void)argc; (void)argv; return v; }
TSN2_CS_GET(tsn2_cs_file, "#file") TSN2_CS_GET(tsn2_cs_line, "#line") TSN2_CS_GET(tsn2_cs_col, "#column")
TSN2_CS_GET(tsn2_cs_fname, "#function") TSN2_CS_GET(tsn2_cs_type, "#type") TSN2_CS_GET(tsn2_cs_isctor, "#new")
TSN2_CS_GET(tsn2_cs_top, "#toplevel") TSN2_CS_GET(tsn2_cs_text, "#text")
TSN2_CS_CONST(tsn2_cs_undef, TSN2_UNDEF) TSN2_CS_CONST(tsn2_cs_null, TSN2_NULL) TSN2_CS_CONST(tsn2_cs_false, TSN2_FALSE)
TSN2_FN TsnV tsn2_bt_sites(void *bt0, const TsnLoc2 *top) {
  TsnBT2 *bt = (TsnBT2 *)bt0;
  TsnV arr = tsn2_new_arr(0, NULL);
  if (!tsn2_callsite_proto) {
    TsnObj2 *p = tsn2_new_plain(24); tsn2_callsite_proto = p; tsn2_gc_root_obj(&tsn2_callsite_proto);
    tsn2_defn(p, "getFileName", tsn2_cs_file); tsn2_defn(p, "getScriptNameOrSourceURL", tsn2_cs_file);
    tsn2_defn(p, "getLineNumber", tsn2_cs_line); tsn2_defn(p, "getColumnNumber", tsn2_cs_col);
    tsn2_defn(p, "getEnclosingLineNumber", tsn2_cs_line); tsn2_defn(p, "getEnclosingColumnNumber", tsn2_cs_col);
    tsn2_defn(p, "getFunctionName", tsn2_cs_fname); tsn2_defn(p, "getTypeName", tsn2_cs_type); tsn2_defn(p, "getMethodName", tsn2_cs_null);
    tsn2_defn(p, "getThis", tsn2_cs_undef); tsn2_defn(p, "getFunction", tsn2_cs_undef); tsn2_defn(p, "getEvalOrigin", tsn2_cs_undef);
    tsn2_defn(p, "getPromiseIndex", tsn2_cs_null); tsn2_defn(p, "getScriptHash", tsn2_cs_undef);
    tsn2_defn(p, "isNative", tsn2_cs_false); tsn2_defn(p, "isEval", tsn2_cs_false); tsn2_defn(p, "isAsync", tsn2_cs_false);
    tsn2_defn(p, "isPromiseAll", tsn2_cs_false); tsn2_defn(p, "isToplevel", tsn2_cs_top); tsn2_defn(p, "isConstructor", tsn2_cs_isctor);
    tsn2_defn(p, "toString", tsn2_cs_text);
    tsn2_callsite_hc = tsn2_hc_newroot(8, TSN2_K_PLAIN, p);
  }
  TsnFrame2 fr[256]; uint32_t from, n = tsn2_bt_frames(bt, top, fr, &from);
  for (uint32_t i = from; i < n && i - from < bt->limit; i++) {
    const TsnFrame2 *f = &fr[i]; const TsnFnSym2 *s = f->s;
    bool init = (s->kind & 7) == TSN2_FK_INIT, ctor = f->isnew || (s->kind & 7) == TSN2_FK_CTOR;
    TsnObj2 *o = tsn2_obj_alloc(tsn2_callsite_hc); TsnV ov = tsn2_ov(o);
    tsn2_arr_push1(arr, ov);
    const char *url = f->url && *f->url ? f->url : NULL;
    tsn2_put_hidden(tsn2_o(ov), "#file", url ? tsn2_sv(tsn2_str_utf8(url, strlen(url))) : TSN2_UNDEF);
    tsn2_put_hidden(tsn2_o(ov), "#line", f->line ? tsn2_num(f->line) : TSN2_NULL);
    tsn2_put_hidden(tsn2_o(ov), "#column", f->line ? tsn2_num(f->col) : TSN2_NULL);
    const char *sn = tsn2_fns_name(s);
    tsn2_put_hidden(tsn2_o(ov), "#function", !init && *sn ? tsn2_sv(tsn2_str_utf8(sn, strlen(sn))) : TSN2_NULL);
    tsn2_put_hidden(tsn2_o(ov), "#type", init && !tsn2_esm ? tsn2_cs("Object") : TSN2_NULL);
    tsn2_put_hidden(tsn2_o(ov), "#new", tsn2_bool(ctor));
    tsn2_put_hidden(tsn2_o(ov), "#toplevel", tsn2_bool(!ctor));
    TsnBuf2 b = {0}; tsn2_bt_frame(&b, f);   // "\n    at <frame>"
    tsn2_put_hidden(tsn2_o(ov), "#text", b.n > 8 ? tsn2_sv(tsn2_str_utf8(b.p + 8, b.n - 8)) : tsn2_cs(""));
    free(b.p);
  }
  return arr;
}
// obj.stack with Error.prepareStackTrace set: what the function returns for (error, callSites); false when it is not set
TSN2_FN bool tsn2_bt_prepared(TsnV err, TsnV sites, TsnV *out) {
  TsnV prep = tsn2_getc(tsn2_error_ctor_v, "prepareStackTrace");
  if (!tsn2_iscallable(prep)) return false;
  TsnV a2[2] = { err, sites };
  *out = tsn2_call(prep, tsn2_error_ctor_v, 2, a2);
  if (tsn2_pend) *out = TSN2_UNDEF;
  return true;
}
#endif
