// tsn2_pcloc.c — post-link build tool (not part of the program): `pcloc <exe> <out>` reads .symtab, .debug_line,
// tsn2_fns, and tsn2_ptab from the linked executable (before DEBUGSPLIT / strip) and writes the LZMA1-compressed
// `tsn2_pcloc` section (rt/tsn2_pcloc.h; docs/REPORT-v2size.md §15).
#include <elf.h>
#include <fcntl.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
#define TSN2_FN static
#define TSN2_VAR static
#define TSN2_RT_UNIT 0
#include "tsn2_pack.h"
#include "tsn2_pcloc.h"

// Binary layout of TsnFnSym2 (tsn2_stack.h) and TsnPT2 (tsn2_srcpos.h)
typedef struct { uint64_t id; uint32_t name, url, kind; } FnSymRec;
enum { PT_MAGIC = 0x32545054 };
typedef struct {
  uint32_t magic, nb; uint64_t id; uint32_t cline, nloc, pmoff, ncl;
#ifdef TSN2_SITELOC
  uint64_t sites;
#endif
  uint8_t d[];
} PtRec;

typedef struct { const uint8_t *p; size_t n; } Sec;
typedef struct { uint64_t lo, hi, id; uint32_t fns_idx; char p; } FnRec;
typedef struct { uint64_t addr; uint32_t line, cu, ord; } DwRow;
typedef struct { const PtRec *t; uint64_t id; uint32_t pt_idx; const char *file; } PtItem;

static void *xrealloc(void *p, size_t n) {
  p = realloc(p, n ? n : 1);
  if (!p) { perror("pcloc"); exit(1); }
  return p;
}
static uint64_t uleb(const uint8_t **p, const uint8_t *e) {
  uint64_t v = 0; int s = 0;
  while (*p < e) { uint8_t b = *(*p)++; if (s < 64) v |= (uint64_t)(b & 0x7f) << s; s += 7; if (!(b & 0x80)) break; }
  return v;
}
static int64_t sleb(const uint8_t **p, const uint8_t *e) {
  int64_t v = 0; int s = 0; uint8_t b = 0;
  while (*p < e) { b = *(*p)++; if (s < 64) v |= (int64_t)(b & 0x7f) << s; s += 7; if (!(b & 0x80)) break; }
  if (s < 64 && (b & 0x40)) v |= -((int64_t)1 << s);
  return v;
}
static uint64_t un(const uint8_t **p, const uint8_t *e, int n) {
  if (e - *p < n) { *p = e; return 0; }
  uint64_t v = 0;
  for (int i = 0; i < n; i++) v |= (uint64_t)(*p)[i] << (8 * i);
  *p += n;
  return v;
}
static uint64_t pt_uv(const uint8_t **p) {
  uint64_t v = 0; int s = 0;
  for (;;) { uint8_t b = *(*p)++; if (s < 64) v |= (uint64_t)(b & 0x7f) << s; s += 7; if (!(b & 0x80)) return v; }
}
static int64_t pt_sv(const uint8_t **p) { uint64_t u = pt_uv(p); return (int64_t)(u >> 1) ^ -(int64_t)(u & 1); }

static int64_t pt_cline(const PtRec *t, uint32_t cline) {
  if (cline <= t->cline) return -1;
  const uint8_t *p = t->d + t->pmoff;
  uint32_t c = t->cline; int64_t k = 0;
  for (uint32_t i = 0; i < t->ncl; i++) {
    c += (uint32_t)pt_uv(&p); k += pt_sv(&p);
    if (c == cline) return k;
    if (c > cline) return -1;
  }
  return -1;
}

static bool parse_genname(const char *s, char *p, uint64_t *id) {
  if (!s[0] || !strchr("fecr", s[0]) || s[1] != '_') return false;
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
static bool parse_ptname(const char *s, uint64_t *id) {
  if (s[0] != 'P' || s[1] != '_') return false;
  uint64_t v = 0;
  for (int i = 0; i < 16; i++) {
    char c = s[2 + i];
    if (c >= '0' && c <= '9') v = v * 16 + (uint64_t)(c - '0');
    else if (c >= 'a' && c <= 'f') v = v * 16 + (uint64_t)(c - 'a' + 10);
    else return false;
  }
  if (s[18]) return false;
  *id = v;
  return true;
}

// DWARF 2-5 .debug_line parser (matches rt/tsn2_stack.h tsn2_dw_lines)
static bool dw_form(const uint8_t **p, const uint8_t *e, uint64_t form, bool dw64, Sec str, Sec lstr, const char **s, uint64_t *u) {
  *s = NULL; *u = 0;
  switch (form) {
    case 0x08: { const uint8_t *q = memchr(*p, 0, (size_t)(e - *p)); if (!q) return false; *s = (const char *)*p; *p = q + 1; return true; }
    case 0x1f: case 0x0e: {
      uint64_t off = un(p, e, dw64 ? 8 : 4); Sec t = form == 0x1f ? lstr : str;
      if (off >= t.n || !memchr(t.p + off, 0, t.n - off)) return false;
      *s = (const char *)t.p + off; return true;
    }
    case 0x0f: *u = uleb(p, e); return true;
    case 0x0b: *u = un(p, e, 1); return true;
    case 0x05: *u = un(p, e, 2); return true;
    case 0x06: *u = un(p, e, 4); return true;
    case 0x07: *u = un(p, e, 8); return true;
    case 0x1e: if (e - *p < 16) return false; *p += 16; return true;
    case 0x09: { uint64_t n = uleb(p, e); if ((uint64_t)(e - *p) < n) return false; *p += n; return true; }
    default: return false;
  }
}

static DwRow *dw_rows; static size_t dw_nrow, dw_cap;
static const char **cu_names; static size_t cu_n, cu_cap;
static const char *base_name(const char *s) { const char *sl = strrchr(s, '/'); return sl ? sl + 1 : s; }

static void add_dw_row(uint64_t addr, uint32_t line, uint32_t cu) {
  if (cu == UINT32_MAX) return;
  if (dw_nrow == dw_cap) { dw_cap = dw_cap ? dw_cap * 2 : 16384; dw_rows = (DwRow *)xrealloc(dw_rows, dw_cap * sizeof *dw_rows); }
  dw_rows[dw_nrow] = (DwRow){ addr, line, cu, (uint32_t)dw_nrow };
  dw_nrow++;
}

static void parse_debug_line(Sec dl, Sec str, Sec lstr) {
  const uint8_t *p = dl.p, *end = dl.p + dl.n;
  while (end - p > 4) {
    bool dw64 = false;
    uint64_t len = un(&p, end, 4);
    if (len == 0xffffffffu) { dw64 = true; len = un(&p, end, 8); }
    if (len > (uint64_t)(end - p)) return;
    const uint8_t *cu_end = p + len;
    uint16_t ver = (uint16_t)un(&p, cu_end, 2);
    if (ver < 2 || ver > 5) { p = cu_end; continue; }
    int asz = 8;
    if (ver >= 5) { asz = (int)un(&p, cu_end, 1); un(&p, cu_end, 1); }
    uint64_t hlen = un(&p, cu_end, dw64 ? 8 : 4);
    const uint8_t *prog = p + hlen;
    if (prog > cu_end) { p = cu_end; continue; }
    uint8_t min_inst = (uint8_t)un(&p, cu_end, 1);
    if (ver >= 4) un(&p, cu_end, 1);
    un(&p, cu_end, 1);
    int8_t line_base = (int8_t)un(&p, cu_end, 1);
    uint8_t line_range = (uint8_t)un(&p, cu_end, 1), op_base = (uint8_t)un(&p, cu_end, 1);
    if (!line_range || !op_base) { p = cu_end; continue; }
    const uint8_t *std_len = p; p += op_base - 1;
    uint32_t fmap[1024]; const char *fpath[1024]; uint64_t fdir[1024]; uint32_t nfile = 0; bool bad = false;
    if (ver >= 5) {
      for (int pass = 0; pass < 2 && !bad; pass++) {
        uint8_t nfmt = (uint8_t)un(&p, prog, 1);
        uint64_t fmt[32][2];
        if (nfmt > 32) { bad = true; break; }
        for (int i = 0; i < nfmt; i++) { fmt[i][0] = uleb(&p, prog); fmt[i][1] = uleb(&p, prog); }
        uint64_t cnt = uleb(&p, prog);
        for (uint64_t k = 0; k < cnt && !bad; k++) {
          const char *path = NULL; uint64_t dix = 0;
          for (int i = 0; i < nfmt; i++) {
            const char *s; uint64_t u;
            if (!dw_form(&p, prog, fmt[i][1], dw64, str, lstr, &s, &u)) { bad = true; break; }
            if (fmt[i][0] == 1) path = s; else if (fmt[i][0] == 2) dix = u;
          }
          if (bad) break;
          if (pass == 1 && nfile < 1024) { fpath[nfile] = path; fdir[nfile] = dix; nfile++; }
        }
      }
    } else {
      while (p < prog && *p) p += strlen((const char *)p) + 1;
      p++;
      fpath[nfile] = NULL; fdir[nfile] = 0; nfile++;
      while (p < prog && *p) {
        const char *path = (const char *)p; p += strlen(path) + 1;
        uint64_t dix = uleb(&p, prog); uleb(&p, prog); uleb(&p, prog);
        if (nfile < 1024) { fpath[nfile] = path; fdir[nfile] = dix; nfile++; }
      }
    }
    if (bad) { p = cu_end; continue; }
    uint32_t prim = ver >= 5 ? 0 : 1;
    const char *pp = prim < nfile ? fpath[prim] : NULL;
    size_t lpp = pp ? strlen(pp) : 0;
    bool gen = pp && lpp > 2 && !strcmp(pp + lpp - 2, ".c");
    uint32_t cuno = (uint32_t)cu_n;
    if (cu_n == cu_cap) { cu_cap = cu_cap ? cu_cap * 2 : 1024; cu_names = (const char **)xrealloc(cu_names, cu_cap * sizeof *cu_names); }
    cu_names[cu_n++] = gen ? base_name(pp) : "";
    for (uint32_t k = 0; k < nfile; k++) fmap[k] = gen && fpath[k] && fdir[k] == fdir[prim] && !strcmp(fpath[k], pp) ? cuno : UINT32_MAX;
    p = prog;
    uint64_t addr = 0; uint32_t file = 1, line = 1;
    while (p < cu_end) {
      uint8_t op = *p++;
      if (op >= op_base) {
        uint32_t adj = (uint32_t)(op - op_base);
        addr += (uint64_t)(adj / line_range) * min_inst;
        line = (uint32_t)((int64_t)line + line_base + (int64_t)(adj % line_range));
        add_dw_row(addr, line, file < nfile ? fmap[file] : UINT32_MAX);
        continue;
      }
      switch (op) {
        case 0: {
          uint64_t n = uleb(&p, cu_end); const uint8_t *q = p + n;
          if (!n || q > cu_end) { p = cu_end; break; }
          uint8_t sub = *p++;
          if (sub == 1) { addr = 0; file = 1; line = 1; }
          else if (sub == 2) addr = un(&p, q, asz);
          p = q;
          break;
        }
        case 1: add_dw_row(addr, line, file < nfile ? fmap[file] : UINT32_MAX); break;
        case 2: addr += uleb(&p, cu_end) * min_inst; break;
        case 3: line = (uint32_t)((int64_t)line + sleb(&p, cu_end)); break;
        case 4: file = (uint32_t)uleb(&p, cu_end); break;
        case 5: uleb(&p, cu_end); break;
        case 8: addr += (uint64_t)((255 - op_base) / line_range) * min_inst; break;
        case 9: addr += un(&p, cu_end, 2); break;
        case 6: case 7: case 10: case 11: break;
        default: for (int i = 0; i < std_len[op - 1]; i++) uleb(&p, cu_end); break;
      }
    }
    p = cu_end;
  }
}

static int cmp_fn(const void *a, const void *b) {
  const FnRec *x = a, *y = b;
  if (x->lo != y->lo) return x->lo < y->lo ? -1 : 1;
  return x->hi < y->hi ? -1 : x->hi > y->hi;
}
static int cmp_pt_id(const void *a, const void *b) {
  const PtItem *x = a, *y = b;
  return x->id < y->id ? -1 : x->id > y->id;
}
static int cmp_pt_file(const void *a, const void *b) {
  const PtItem *x = *(const PtItem *const *)a, *y = *(const PtItem *const *)b;
  int c = strcmp(x->file ? x->file : "", y->file ? y->file : "");
  if (c) return c;
  return x->t->cline < y->t->cline ? -1 : x->t->cline > y->t->cline;
}
static int cmp_dw(const void *a, const void *b) {
  const DwRow *x = a, *y = b;
  if (x->addr != y->addr) return x->addr < y->addr ? -1 : 1;
  return x->ord < y->ord ? -1 : x->ord > y->ord;
}

typedef struct { uint8_t *p; size_t n, cap; } Buf;
static void bput(Buf *b, uint8_t v) {
  if (b->n == b->cap) { b->cap = b->cap ? b->cap * 2 : 65536; b->p = (uint8_t *)xrealloc(b->p, b->cap); }
  b->p[b->n++] = v;
}
static void buleb(Buf *b, uint64_t v) {
  for (;;) { uint8_t x = (uint8_t)(v & 0x7f); v >>= 7; if (!v) { bput(b, x); return; } bput(b, x | 0x80); }
}
static void bsleb(Buf *b, int64_t v) {
  buleb(b, ((uint64_t)v << 1) ^ (uint64_t)(v >> 63));
}

static uint8_t *compress_lzma(const uint8_t *p, size_t n, const char *tmp, size_t *zn) {
  char raw[4096], lz[4096], cmd[8400];
  snprintf(raw, sizeof raw, "%s.raw", tmp);
  snprintf(lz, sizeof lz, "%s.raw.lzma", tmp);
  FILE *f = fopen(raw, "wb");
  if (!f || (n && fwrite(p, 1, n, f) != n) || fclose(f)) return NULL;
  size_t dict = 4096;
  while (dict < n && dict < 4u * 1024u * 1024u) dict <<= 1;
  snprintf(cmd, sizeof cmd, "xz --format=raw --lzma1=preset=6,lc=3,lp=0,pb=2,dict=%zu -c '%s' > '%s' 2>/dev/null", dict, raw, lz);
  if (system(cmd)) { remove(lz); return NULL; }
  f = fopen(lz, "rb");
  if (!f) return NULL;
  fseek(f, 0, SEEK_END); long l = ftell(f); fseek(f, 0, SEEK_SET);
  uint8_t *b = (uint8_t *)malloc(l > 0 ? (size_t)l : 1);
  if (!b || l < 0 || (l > 0 && fread(b, 1, (size_t)l, f) != (size_t)l)) { fclose(f); free(b); remove(lz); return NULL; }
  fclose(f); remove(lz);
  *zn = (size_t)l;
  return b;
}
static uint8_t *deflate_gzip(const uint8_t *p, size_t n, const char *tmp, size_t *zn) {
  char raw[4096], gz[4096], cmd[8400];
  snprintf(raw, sizeof raw, "%s.raw", tmp);
  snprintf(gz, sizeof gz, "%s.raw.gz", tmp);
  FILE *f = fopen(raw, "wb");
  if (!f || (n && fwrite(p, 1, n, f) != n) || fclose(f)) return NULL;
  snprintf(cmd, sizeof cmd, "gzip -9 -n -f '%s'", raw);
  if (system(cmd)) return NULL;
  f = fopen(gz, "rb");
  if (!f) return NULL;
  fseek(f, 0, SEEK_END); long l = ftell(f); fseek(f, 0, SEEK_SET);
  uint8_t *b = (uint8_t *)malloc(l > 0 ? (size_t)l : 1);
  if (!b || l < 18 || fread(b, 1, (size_t)l, f) != (size_t)l) { fclose(f); free(b); remove(gz); return NULL; }
  fclose(f); remove(gz);
  if (b[0] != 0x1f || b[1] != 0x8b || b[2] != 8 || b[3] != 0) { free(b); return NULL; }
  *zn = (size_t)l - 18;
  memmove(b, b + 10, *zn);
  return b;
}

static const Elf64_Phdr *g_ph; static int g_nph; static const uint8_t *g_img; static uint16_t g_mach;
static bool may_call(uint64_t lo, uint64_t hi) {
  if (hi <= lo) return false;
  if (g_mach != EM_X86_64) return true;
  const uint8_t *c = NULL;
  for (int i = 0; i < g_nph; i++)
    if (g_ph[i].p_type == PT_LOAD && (g_ph[i].p_flags & PF_X) && lo >= g_ph[i].p_vaddr && hi <= g_ph[i].p_vaddr + g_ph[i].p_filesz) {
      c = g_img + g_ph[i].p_offset + (lo - g_ph[i].p_vaddr); break;
    }
  if (!c) return true;
  for (uint64_t i = 0, n = hi - lo; i < n; i++)
    if ((c[i] == 0xe8 && i + 5 <= n) || (c[i] == 0xff && i + 2 <= n && ((c[i + 1] >> 3) & 7) == 2)) return true;
  return false;
}

int main(int argc, char **argv) {
  if (argc != 3) { fprintf(stderr, "usage: pcloc <exe> <out>\n"); return 2; }
  int fd = open(argv[1], O_RDONLY);
  struct stat sb;
  if (fd < 0 || fstat(fd, &sb) || sb.st_size < (off_t)sizeof(Elf64_Ehdr)) { perror("pcloc"); return 1; }
  size_t sz = (size_t)sb.st_size;
  const uint8_t *m = (const uint8_t *)mmap(NULL, sz, PROT_READ, MAP_PRIVATE, fd, 0);
  close(fd);
  if (m == MAP_FAILED) { perror("pcloc"); return 1; }
  const Elf64_Ehdr *eh = (const Elf64_Ehdr *)m;
  if (memcmp(m, ELFMAG, SELFMAG) || eh->e_ident[EI_CLASS] != ELFCLASS64 || eh->e_shentsize != sizeof(Elf64_Shdr) ||
      eh->e_shoff + (uint64_t)eh->e_shnum * sizeof(Elf64_Shdr) > sz || eh->e_shstrndx >= eh->e_shnum) {
    fprintf(stderr, "pcloc: not a 64-bit ELF\n"); return 1;
  }
  g_img = m; g_mach = eh->e_machine;
  if (eh->e_phentsize == sizeof(Elf64_Phdr) && eh->e_phoff + (uint64_t)eh->e_phnum * sizeof(Elf64_Phdr) <= sz) {
    g_ph = (const Elf64_Phdr *)(m + eh->e_phoff); g_nph = eh->e_phnum;
  }
  const Elf64_Shdr *sh = (const Elf64_Shdr *)(m + eh->e_shoff);
  const char *shstr = (const char *)m + sh[eh->e_shstrndx].sh_offset;
  const Elf64_Shdr *symtab = NULL;
  Sec dl = {0}, dstr = {0}, dlstr = {0}, fns_sec = {0}, ptab_sec = {0};
  for (int i = 0; i < eh->e_shnum; i++) {
    if (sh[i].sh_type == SHT_NOBITS || sh[i].sh_offset + sh[i].sh_size > sz) continue;
    const char *n = shstr + sh[i].sh_name;
    Sec s = { m + sh[i].sh_offset, (size_t)sh[i].sh_size };
    if (sh[i].sh_type == SHT_SYMTAB) symtab = &sh[i];
    else if (!strcmp(n, ".debug_line") && !(sh[i].sh_flags & SHF_COMPRESSED)) dl = s;
    else if (!strcmp(n, ".debug_str") && !(sh[i].sh_flags & SHF_COMPRESSED)) dstr = s;
    else if (!strcmp(n, ".debug_line_str") && !(sh[i].sh_flags & SHF_COMPRESSED)) dlstr = s;
    else if (!strcmp(n, "tsn2_fns")) fns_sec = s;
    else if (!strcmp(n, "tsn2_ptab")) ptab_sec = s;
  }
  if (!symtab || symtab->sh_link >= eh->e_shnum) { fprintf(stderr, "pcloc: no .symtab\n"); return 1; }

  // 1. Read tsn2_fns (already sorted by id, emitted by emit_c.rs emit_fnsyms)
  size_t nfns = fns_sec.n / sizeof(FnSymRec);
  const FnSymRec *fns = (const FnSymRec *)fns_sec.p;
  while (nfns > 0 && fns[nfns - 1].id == 0 && fns[nfns - 1].name == 0 && fns[nfns - 1].url == 0) nfns--;

  // 2. Read tsn2_ptab (exact same scan + sort-by-id as tsn2_pt_load)
  size_t npt = 0, cap_pt = 1024;
  PtItem *pts = (PtItem *)xrealloc(NULL, cap_pt * sizeof *pts);
  if (ptab_sec.p) {
    const uint8_t *p = ptab_sec.p, *e = ptab_sec.p + ptab_sec.n;
    while (p < e && (size_t)(e - p) >= sizeof(PtRec)) {
      const PtRec *t = (const PtRec *)p;
      if (t->magic != PT_MAGIC) { p += 8; continue; }
      if (npt == cap_pt) { cap_pt *= 2; pts = (PtItem *)xrealloc(pts, cap_pt * sizeof *pts); }
      pts[npt++] = (PtItem){ t, t->id, 0, NULL };
      p += (sizeof(PtRec) + t->nb + 7) & ~(size_t)7;
    }
  }
  qsort(pts, npt, sizeof *pts, cmp_pt_id);
  for (size_t i = 0; i < npt; i++) pts[i].pt_idx = (uint32_t)i;

  // 3. Scan .symtab: find main, tsn2_plain_ctor, generated functions, and STT_FILE -> P_<id> ownership
  const Elf64_Sym *sy = (const Elf64_Sym *)(m + symtab->sh_offset);
  size_t nsy = symtab->sh_size / sizeof(Elf64_Sym);
  const char *strtab = (const char *)m + sh[symtab->sh_link].sh_offset;
  size_t strsz = sh[symtab->sh_link].sh_size;
  uint64_t main_addr = 0, plain_ctor = 0;
  size_t nfn = 0, cap_fn = 4096;
  FnRec *fn = (FnRec *)xrealloc(NULL, cap_fn * sizeof *fn);
  const char *cur_file = "";
  for (size_t i = 0; i < nsy; i++) {
    if (sy[i].st_name >= strsz) continue;
    const char *n = strtab + sy[i].st_name;
    unsigned stt = ELF64_ST_TYPE(sy[i].st_info);
    if (stt == STT_FILE) { cur_file = base_name(n); continue; }
    if (stt == STT_OBJECT && sy[i].st_shndx != SHN_UNDEF) {
      uint64_t pid;
      if (parse_ptname(n, &pid)) {
        size_t lo = 0, hi = npt;
        while (lo < hi) { size_t mid = (lo + hi) / 2; if (pts[mid].id < pid) lo = mid + 1; else hi = mid; }
        if (lo < npt && pts[lo].id == pid) pts[lo].file = cur_file;
      }
      continue;
    }
    if (stt != STT_FUNC || !sy[i].st_size || sy[i].st_shndx == SHN_UNDEF) continue;
    bool is_main = !strcmp(n, "main");
    bool is_pctor = !strcmp(n, "tsn2_plain_ctor");
    if (is_main) main_addr = sy[i].st_value;
    if (is_pctor) plain_ctor = sy[i].st_value;
    char p = 0; uint64_t id = 0; uint32_t fidx = 0;
    if (parse_genname(n, &p, &id)) {
      size_t lo = 0, hi = nfns;
      while (lo < hi) { size_t mid = (lo + hi) / 2; if (fns[mid].id < id) lo = mid + 1; else hi = mid; }
      if (lo >= nfns || fns[lo].id != id) continue;
      fidx = (uint32_t)lo;
    } else if (!is_main && !is_pctor) {
      continue;
    }
    if (nfn == cap_fn) { cap_fn *= 2; fn = (FnRec *)xrealloc(fn, cap_fn * sizeof *fn); }
    fn[nfn++] = (FnRec){ sy[i].st_value, sy[i].st_value + sy[i].st_size, id, fidx, p };
  }
  if (!main_addr) { fprintf(stderr, "pcloc: no main symbol\n"); return 1; }
  qsort(fn, nfn, sizeof *fn, cmp_fn);
  // deduplicate identical lo ranges if any
  size_t wfn = 0;
  for (size_t i = 0; i < nfn; i++) {
    if (wfn && fn[wfn - 1].lo == fn[i].lo && fn[wfn - 1].hi == fn[i].hi) continue;
    fn[wfn++] = fn[i];
  }
  nfn = wfn;

  // Index pts by (file, cline) for fast lookup of GCC-inlined statements
  const PtItem **pt_byfile = (const PtItem **)xrealloc(NULL, (npt ? npt : 1) * sizeof *pt_byfile);
  for (size_t i = 0; i < npt; i++) pt_byfile[i] = &pts[i];
  qsort(pt_byfile, npt, sizeof *pt_byfile, cmp_pt_file);

  // 4. Parse .debug_line and resolve each generated-file row to (pt_idx, k)
  TsnPcRow2 *out_rows = NULL; size_t nout = 0, cap_out = 0;
  if (dl.p && npt) {
    parse_debug_line(dl, dstr, dlstr);
    if (dw_nrow) qsort(dw_rows, dw_nrow, sizeof *dw_rows, cmp_dw);
    size_t last_fi = SIZE_MAX;
    for (size_t i = 0; i < dw_nrow; i++) {
      // when multiple rows share the exact same addr, keep the last one (matches tsn2_dw_pos binary search)
      if (i + 1 < dw_nrow && dw_rows[i + 1].addr == dw_rows[i].addr) continue;
      uint64_t a = dw_rows[i].addr;
      size_t lo = 0, hi = nfn;
      while (lo < hi) { size_t mid = (lo + hi) / 2; if (fn[mid].lo <= a) lo = mid + 1; else hi = mid; }
      if (!lo || a >= fn[lo - 1].hi) continue;
      size_t fi = lo - 1;
      const FnRec *f = &fn[fi];
      // skip rows whose machine code contains no `call` instruction (a return address pc-1 can never land there)
      uint64_t next_a = f->hi;
      if (i + 1 < dw_nrow && dw_rows[i + 1].addr > a && dw_rows[i + 1].addr < next_a) next_a = dw_rows[i + 1].addr;
      if (!may_call(a, next_a)) continue;
      uint32_t line = dw_rows[i].line;
      const PtItem *hit = NULL;
      int64_t k = -1;
      if (f->p) {
        size_t plo = 0, phi = npt;
        while (plo < phi) { size_t mid = (plo + phi) / 2; if (pts[mid].id < f->id) plo = mid + 1; else phi = mid; }
        if (plo < npt && pts[plo].id == f->id) {
          k = pt_cline(pts[plo].t, line);
          if (k >= 0) hit = &pts[plo];
        }
      }
      if (!hit) {
        // GCC inlined another function from the same CU: binary-search the single TsnPT2 with largest cline < line in this CU
        const char *cf = dw_rows[i].cu < cu_n ? cu_names[dw_rows[i].cu] : "";
        if (*cf) {
          size_t lo2 = 0, hi2 = npt;
          while (lo2 < hi2) {
            size_t mid = (lo2 + hi2) / 2;
            const char *mf = pt_byfile[mid]->file ? pt_byfile[mid]->file : "";
            int c = strcmp(mf, cf);
            if (c < 0 || (c == 0 && pt_byfile[mid]->t->cline < line)) lo2 = mid + 1; else hi2 = mid;
          }
          if (lo2 > 0) {
            const PtItem *cand = pt_byfile[lo2 - 1];
            const char *mf = cand->file ? cand->file : "";
            if (!strcmp(mf, cf) && cand->t->cline < line) {
              int64_t kk = pt_cline(cand->t, line);
              if (kk >= 0) { hit = cand; k = kk; }
            }
          }
        }
      }
      if (!hit || k < 0) {
        if (nout && last_fi == fi && out_rows[nout - 1].pt_idx != UINT32_MAX) {
          if (nout == cap_out) { cap_out = cap_out ? cap_out * 2 : 16384; out_rows = (TsnPcRow2 *)xrealloc(out_rows, cap_out * sizeof *out_rows); }
          out_rows[nout++] = (TsnPcRow2){ a, UINT32_MAX, 0 };
        }
        continue;
      }
      if (nout && last_fi == fi && out_rows[nout - 1].pt_idx == hit->pt_idx && out_rows[nout - 1].k == (uint32_t)k) continue;
      if (nout == cap_out) { cap_out = cap_out ? cap_out * 2 : 16384; out_rows = (TsnPcRow2 *)xrealloc(out_rows, cap_out * sizeof *out_rows); }
      out_rows[nout++] = (TsnPcRow2){ a, hit->pt_idx, (uint32_t)k };
      last_fi = fi;
    }
  }

  // 5. Varint-encode fn[] and out_rows[]
  Buf raw = {0};
  uint64_t prev_lo = 0; int64_t prev_fi = 0;
  for (size_t i = 0; i < nfn; i++) {
    buleb(&raw, fn[i].lo - prev_lo);
    buleb(&raw, fn[i].hi - fn[i].lo);
    bput(&raw, (uint8_t)fn[i].p);
    if (fn[i].p) {
      bsleb(&raw, (int64_t)fn[i].fns_idx - prev_fi);
      prev_fi = (int64_t)fn[i].fns_idx;
    }
    prev_lo = fn[i].lo;
  }
  uint64_t prev_a = 0; int64_t prev_pt = 0, prev_k = 0;
  for (size_t i = 0; i < nout; i++) {
    uint64_t da = out_rows[i].addr - prev_a;
    prev_a = out_rows[i].addr;
    if (out_rows[i].pt_idx == UINT32_MAX) {
      buleb(&raw, (da << 1) | 1u);
      continue;
    }
    buleb(&raw, da << 1);
    bsleb(&raw, (int64_t)out_rows[i].pt_idx - prev_pt);
    bsleb(&raw, (int64_t)out_rows[i].k - prev_k);
    prev_pt = (int64_t)out_rows[i].pt_idx;
    prev_k = (int64_t)out_rows[i].k;
  }

  // 6. Compress with raw LZMA1 (fallback DEFLATE) and roundtrip-verify
  size_t zn = 0; bool lzma = true;
  uint8_t *z = compress_lzma(raw.p, raw.n, argv[2], &zn);
  if (!z) { lzma = false; z = deflate_gzip(raw.p, raw.n, argv[2], &zn); }
  if (!z) { fprintf(stderr, "pcloc: compression failed\n"); return 1; }
  uint8_t *back = (uint8_t *)malloc(raw.n ? raw.n : 1);
  if (!back || !tsn2_decompress(back, raw.n, z, zn, lzma) || (raw.n && memcmp(back, raw.p, raw.n))) {
    fprintf(stderr, "pcloc: roundtrip verification failed\n"); return 1;
  }
  free(back);

  FILE *out = fopen(argv[2], "wb");
  if (!out) { perror("pcloc"); return 1; }
  TsnPcLocHdr2 h = {
    TSN2_PCLOC_MAGIC, lzma ? TSN2_PCLOC_LZMA : 0,
    main_addr, plain_ctor,
    (uint32_t)nfn, (uint32_t)nout,
    (uint32_t)raw.n, (uint32_t)zn
  };
  if (fwrite(&h, sizeof h, 1, out) != 1 || (zn && fwrite(z, 1, zn, out) != zn) || fclose(out)) {
    perror("pcloc"); return 1;
  }
  fprintf(stderr, "pcloc: %zu fns, %zu rows, %zu -> %zu bytes\n", nfn, nout, raw.n, sizeof h + zn);
  return 0;
}
