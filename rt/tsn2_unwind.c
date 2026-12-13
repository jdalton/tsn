// tsn2_unwind.c — a build tool (not part of the program): `unwind <executable> <out>` reads the executable's call frame
// information (.debug_frame, .eh_frame) and writes the table of tsn2_unwind.h: for each return address, where the caller's
// frame is. Run by the Makefile of a split program (src/emit_c_split.rs).
//
// Only what a return address can meet is kept: a row of the frame information whose bytes hold no call instruction is
// dropped (the steps of prologues and epilogues), neighbours with the same content are one.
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
#include "tsn2_unwind.h"

typedef struct { bool bad; int reg; int64_t off; int64_t fp, ra; bool fp_saved, ra_saved; } St;
typedef struct { uint64_t lo, hi; uint32_t kind; } Row;
typedef struct { const uint8_t *p; uint64_t n, addr; } Sec;
static Row *rows; static size_t nrows, caprows;
static TsnUnwKind2 *kinds; static size_t nkinds, capkinds;
static const uint8_t *img; static const Elf64_Phdr *ph; static int nph;
static int SP, FP, RA, machine;

static void *grow(void *p, size_t n, size_t *cap, size_t sz) {
  if (n < *cap) return p;
  *cap = *cap ? *cap * 2 : 1024;
  p = realloc(p, *cap * sz);
  if (!p) { perror("unwind"); exit(1); }
  return p;
}
static uint64_t uleb(const uint8_t **p, const uint8_t *e) {
  uint64_t v = 0; int s = 0;
  while (*p < e) { uint8_t b = *(*p)++; if (s < 64) v |= (uint64_t)(b & 127) << s; s += 7; if (!(b & 128)) break; }
  return v;
}
static int64_t sleb(const uint8_t **p, const uint8_t *e) {
  int64_t v = 0; int s = 0; uint8_t b = 0;
  while (*p < e) { b = *(*p)++; if (s < 64) v |= (int64_t)(b & 127) << s; s += 7; if (!(b & 128)) break; }
  if (s < 64 && (b & 64)) v |= -((int64_t)1 << s);
  return v;
}
static uint64_t un(const uint8_t **p, const uint8_t *e, int n) {
  uint64_t v = 0;
  if (e - *p < n) { *p = e; return 0; }
  for (int i = 0; i < n; i++) v |= (uint64_t)(*p)[i] << (8 * i);
  *p += n; return v;
}
// the bytes of the code at [lo, hi) in the file, or NULL
static const uint8_t *code(uint64_t lo, uint64_t hi) {
  for (int i = 0; i < nph; i++)
    if (ph[i].p_type == PT_LOAD && (ph[i].p_flags & PF_X) && lo >= ph[i].p_vaddr && hi <= ph[i].p_vaddr + ph[i].p_filesz) return img + ph[i].p_offset + (lo - ph[i].p_vaddr);
  return NULL;
}
static bool may_call(uint64_t lo, uint64_t hi) {
  const uint8_t *c = code(lo, hi);
  if (!c) return false;
  if (machine != EM_X86_64) return true;
  for (uint64_t i = 0, n = hi - lo; i < n; i++)
    if ((c[i] == 0xe8 && i + 5 <= n) || (c[i] == 0xff && i + 2 <= n && ((c[i + 1] >> 3) & 7) == 2)) return true;
  return false;
}
static uint32_t kind_of(const St *s) {
  TsnUnwKind2 k = { TSN2_UNW_STOP, 0, 0, 0 };
  if (!s->bad && s->ra_saved && (s->reg == SP || s->reg == FP)) {
    k.reg = s->reg == SP ? TSN2_UNW_SP : TSN2_UNW_FP;
    k.cfa = (int32_t)s->off; k.ra = (int32_t)s->ra; k.fp = s->fp_saved ? (int32_t)s->fp : 0;
  }
  for (size_t i = 0; i < nkinds; i++) if (!memcmp(&kinds[i], &k, sizeof k)) return (uint32_t)i;
  kinds = grow(kinds, nkinds, &capkinds, sizeof *kinds);
  kinds[nkinds] = k;
  return (uint32_t)nkinds++;
}
static void add(uint64_t lo, uint64_t hi, const St *s) {
  if (hi <= lo || !may_call(lo, hi)) return;
  rows = grow(rows, nrows, &caprows, sizeof *rows);
  rows[nrows++] = (Row){ lo, hi, kind_of(s) };
}
// call frame instructions [p, e); fde: rows are made for [pc, hi)
static void run(const uint8_t *p, const uint8_t *e, uint64_t ca, int64_t da, St *s, const St *init, bool fde, uint64_t pc, uint64_t hi) {
  St stack[16]; int sp = 0;
#define SAVE(r, o) do { int64_t o_ = (o); int r_ = (int)(r); if (r_ == FP) { s->fp = o_; s->fp_saved = true; } else if (r_ == RA) { s->ra = o_; s->ra_saved = true; } } while (0)
#define LOST(r) do { int r_ = (int)(r); if (r_ == FP) s->fp_saved = false; else if (r_ == RA) s->ra_saved = false; } while (0)
#define TO(npc) do { uint64_t n_ = (npc); if (fde) add(pc, n_ < hi ? n_ : hi, s); pc = n_; } while (0)
  while (p < e) {
    uint8_t b = *p++;
    uint64_t r;
    switch (b >> 6) {
      case 1: TO(pc + (b & 63) * ca); continue;
      case 2: { int64_t o = (int64_t)uleb(&p, e) * da; SAVE(b & 63, o); continue; }
      case 3: if ((b & 63) == FP) { s->fp = init->fp; s->fp_saved = init->fp_saved; } else if ((b & 63) == RA) { s->ra = init->ra; s->ra_saved = init->ra_saved; } continue;
    }
    switch (b) {
      case 0x00: break;                                                    // nop
      case 0x01: TO(un(&p, e, 8)); break;                                  // set_loc
      case 0x02: TO(pc + un(&p, e, 1) * ca); break;                        // advance_loc1 / 2 / 4
      case 0x03: TO(pc + un(&p, e, 2) * ca); break;
      case 0x04: TO(pc + un(&p, e, 4) * ca); break;
      case 0x05: r = uleb(&p, e); SAVE(r, (int64_t)uleb(&p, e) * da); break;  // offset_extended
      case 0x06: r = uleb(&p, e); if ((int)r == FP) { s->fp = init->fp; s->fp_saved = init->fp_saved; } break;
      case 0x07: case 0x08: r = uleb(&p, e); LOST(r); break;               // undefined, same_value
      case 0x09: r = uleb(&p, e); uleb(&p, e); if ((int)r == FP || (int)r == RA) s->bad = true; break;  // register
      case 0x0a: if (sp < 16) stack[sp] = *s; sp++; break;                 // remember_state / restore_state
      case 0x0b: if (sp > 0) { sp--; if (sp < 16) *s = stack[sp]; } break;
      case 0x0c: s->reg = (int)uleb(&p, e); s->off = (int64_t)uleb(&p, e); s->bad = false; break;      // def_cfa
      case 0x0d: s->reg = (int)uleb(&p, e); break;
      case 0x0e: s->off = (int64_t)uleb(&p, e); break;
      case 0x0f: r = uleb(&p, e); p += r; s->bad = true; break;            // def_cfa_expression
      case 0x10: case 0x16: r = uleb(&p, e); { uint64_t n = uleb(&p, e); p += n; } if ((int)r == FP || (int)r == RA) s->bad = true; break;
      case 0x11: r = uleb(&p, e); SAVE(r, sleb(&p, e) * da); break;        // offset_extended_sf
      case 0x12: s->reg = (int)uleb(&p, e); s->off = sleb(&p, e) * da; s->bad = false; break;
      case 0x13: s->off = sleb(&p, e) * da; break;
      case 0x2e: uleb(&p, e); break;                                       // GNU_args_size
      default: s->bad = true; p = e; break;
    }
  }
  if (fde) add(pc, hi, s);
}
typedef struct { uint64_t ca; int64_t da; int enc; bool aug, ok; const uint8_t *ins, *end; } Cie;
static Cie cie_at(Sec s, uint64_t off, bool eh) {
  Cie c = { 0 };
  if (off + 8 > s.n) return c;
  const uint8_t *p = s.p + off, *all = s.p + s.n;
  uint64_t len = un(&p, all, 4);
  if (len == 0xffffffffu || len > (uint64_t)(all - p)) return c;
  c.end = p + len;
  un(&p, c.end, 4);
  uint8_t ver = (uint8_t)un(&p, c.end, 1);
  const char *aug = (const char *)p;
  const uint8_t *z = memchr(p, 0, (size_t)(c.end - p));
  if (!z) return c;
  p = z + 1;
  if (ver >= 4) { if (un(&p, c.end, 1) != 8) return c; un(&p, c.end, 1); }
  c.ca = uleb(&p, c.end); c.da = sleb(&p, c.end);
  if (ver == 1) un(&p, c.end, 1); else uleb(&p, c.end);
  if (aug[0] == 'z') {
    c.aug = true;
    uint64_t n = uleb(&p, c.end);
    const uint8_t *q = p; p += n;
    for (const char *a = aug + 1; *a; a++) {
      if (*a == 'R') c.enc = (int)un(&q, c.end, 1);
      else if (*a == 'L') un(&q, c.end, 1);
      else if (*a == 'P') { int en = (int)un(&q, c.end, 1); un(&q, c.end, (en & 15) == 0 || (en & 7) == 4 ? 8 : (en & 7) == 2 ? 2 : 4); }
      else if (*a == 'S') return c;   // a signal frame
      else return c;
    }
  } else if (aug[0]) return c;
  c.ins = p; c.ok = p <= c.end;
  (void)eh;
  return c;
}
static void frames(Sec s, bool eh) {
  const uint8_t *p = s.p, *all = s.p + s.n;
  while (all - p > 4) {
    const uint8_t *rec = p;
    uint64_t len = un(&p, all, 4);
    if (!len) { if (eh) continue; break; }
    if (len == 0xffffffffu || len > (uint64_t)(all - p)) break;
    const uint8_t *e = p + len, *idp = p;
    uint64_t id = un(&p, e, 4);
    if (id == (eh ? 0 : 0xffffffffu)) { p = e; continue; }
    Cie c = cie_at(s, eh ? (uint64_t)(idp - s.p) - id : id, eh);
    (void)rec;
    uint64_t lo, n;
    if (!eh || c.enc == 0) { lo = un(&p, e, 8); n = un(&p, e, 8); }
    else if ((c.enc & 0x7f) == 0x1b) { uint64_t at = s.addr + (uint64_t)(p - s.p); lo = at + (uint64_t)(int64_t)(int32_t)un(&p, e, 4); n = un(&p, e, 4); }
    else { p = e; continue; }
    if (c.ok && n && code(lo, lo + n)) {
      if (c.aug) { uint64_t k = uleb(&p, e); p += k; }
      St st = { 0 }, init;
      run(c.ins, c.end, c.ca, c.da, &st, &st, false, 0, 0);
      init = st;
      run(p, e, c.ca, c.da, &st, &init, true, lo, lo + n);
    }
    p = e;
  }
}
static int cmp(const void *a, const void *b) { const Row *x = a, *y = b; return x->lo < y->lo ? -1 : x->lo > y->lo; }
static uint8_t *out; static size_t nout, capout;
static void byte(uint8_t b) { if (nout == capout) out = grow(out, nout, &capout, 1); out[nout++] = b; }
static void put_uleb(uint64_t v) { do { uint8_t b = v & 127; v >>= 7; byte(b | (v ? 128 : 0)); } while (v); }

int main(int argc, char **argv) {
  if (argc != 3) { fprintf(stderr, "usage: unwind <executable> <out>\n"); return 2; }
  int fd = open(argv[1], O_RDONLY);
  struct stat sb;
  if (fd < 0 || fstat(fd, &sb)) { perror(argv[1]); return 1; }
  img = mmap(NULL, (size_t)sb.st_size, PROT_READ, MAP_PRIVATE, fd, 0);
  if (img == MAP_FAILED || sb.st_size < (off_t)sizeof(Elf64_Ehdr) || memcmp(img, ELFMAG, SELFMAG) || img[EI_CLASS] != ELFCLASS64) { fprintf(stderr, "unwind: %s is not an ELF64 file\n", argv[1]); return 1; }
  const Elf64_Ehdr *eh = (const Elf64_Ehdr *)img;
  const Elf64_Shdr *sh = (const Elf64_Shdr *)(img + eh->e_shoff);
  ph = (const Elf64_Phdr *)(img + eh->e_phoff); nph = eh->e_phnum;
  machine = eh->e_machine;
  if (machine == EM_X86_64) { SP = 7; FP = 6; RA = 16; } else if (machine == EM_AARCH64) { SP = 31; FP = 29; RA = 30; } else { fprintf(stderr, "unwind: unknown machine\n"); return 1; }
  uint64_t base = UINT64_MAX;   // the link-time address of __executable_start
  for (int i = 0; i < nph; i++) if (ph[i].p_type == PT_LOAD && ph[i].p_vaddr < base) base = ph[i].p_vaddr;
  for (int i = 0; i < eh->e_shnum; i++) {
    const char *n = (const char *)img + sh[eh->e_shstrndx].sh_offset + sh[i].sh_name;
    if (sh[i].sh_type == SHT_NOBITS) continue;
    Sec s = { img + sh[i].sh_offset, sh[i].sh_size, sh[i].sh_addr };
    bool dbg = !strcmp(n, ".debug_frame");
    if (dbg && (sh[i].sh_flags & SHF_COMPRESSED)) { fprintf(stderr, "unwind: compressed .debug_frame\n"); return 1; }
    if (dbg || !strcmp(n, ".eh_frame")) frames(s, !dbg);
  }
  qsort(rows, nrows, sizeof *rows, cmp);
  // one row per change; code in no row's range further than a function's padding stops the walk
  St none = { .bad = true };
  uint32_t stop = kind_of(&none);
  enum { BLOCK = 64 };
  size_t capb = 0, nb = 0, nr = 0;
  TsnUnwBlock2 *bl = NULL;
  uint64_t prev = 0, end = 0;
  uint32_t cur = UINT32_MAX;
  for (size_t i = 0; i < nrows; i++) {
    for (int k = 0; k < 2; k++) {
      uint64_t at = k ? rows[i].lo : end;
      uint32_t kd = k ? rows[i].kind : stop;
      if (!k && (!end || rows[i].lo < end + 4096)) continue;
      if (kd == cur) continue;
      if (nr % BLOCK == 0) { bl = grow(bl, nb, &capb, sizeof *bl); bl[nb++] = (TsnUnwBlock2){ (uint32_t)(at - base), (uint32_t)nout }; }
      else put_uleb(at - prev);
      put_uleb(kd);
      prev = at; cur = kd; nr++;
    }
    if (rows[i].hi > end) end = rows[i].hi;
  }
  TsnUnw2 h = { TSN2_UNW_MAGIC, (uint32_t)nkinds, (uint32_t)nb, (uint32_t)nr, (uint32_t)(end ? end - base : 0), BLOCK };
  FILE *f = fopen(argv[2], "wb");
  if (!f || fwrite(&h, sizeof h, 1, f) != 1 || fwrite(kinds, sizeof *kinds, nkinds, f) != nkinds || fwrite(bl, sizeof *bl, nb, f) != nb || fwrite(out, 1, nout, f) != nout || fclose(f)) { perror(argv[2]); return 1; }
  if (getenv("UNWIND_STATS")) fprintf(stderr, "unwind: %zu frame rows, %zu kept, %zu kinds, %zu bytes\n", nrows, nr, nkinds, sizeof h + nkinds * sizeof *kinds + nb * sizeof *bl + nout);
  return 0;
}
