// tsn2_pack.c — a build tool (not part of the program): `pack <first link> <second link> <out> <section>...` writes the
// section tsn2_pack of tsn2_pack.h: for each named section, the first link's bytes, compressed (raw DEFLATE: gzip -9 -n,
// its header and trailer cut), to be inflated at the address the second link gives it. Run by the Makefile of a split
// program (src/emit_c_split.rs, PACK).
//
// It refuses (exit 1: the Makefile then links the program as without PACK) when it would save less than 4 KB
// (TSN2_PACK_MIN), or unless the two links agree: the same entry point and the same loaded sections from the first code on
// at the same addresses with the same sizes, the named ones data in the first link and zero-filled memory in the second. Every part is inflated
// again here and compared with the original.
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

typedef struct { const uint8_t *m; size_t sz; const Elf64_Ehdr *eh; const Elf64_Shdr *sh; const char *str; } Elf;

static bool open_elf(const char *path, Elf *e) {
  int fd = open(path, O_RDONLY);
  struct stat sb;
  if (fd < 0 || fstat(fd, &sb) || sb.st_size < (off_t)sizeof(Elf64_Ehdr)) { fprintf(stderr, "pack: %s: cannot read\n", path); return false; }
  e->sz = (size_t)sb.st_size;
  e->m = (const uint8_t *)mmap(NULL, e->sz, PROT_READ, MAP_PRIVATE, fd, 0);
  close(fd);
  if (e->m == MAP_FAILED) return false;
  e->eh = (const Elf64_Ehdr *)e->m;
  if (memcmp(e->m, ELFMAG, SELFMAG) || e->eh->e_ident[EI_CLASS] != ELFCLASS64 || e->eh->e_shentsize != sizeof(Elf64_Shdr) ||
      e->eh->e_shoff + (uint64_t)e->eh->e_shnum * sizeof(Elf64_Shdr) > e->sz || e->eh->e_shstrndx >= e->eh->e_shnum) {
    fprintf(stderr, "pack: %s: not a 64-bit ELF file\n", path);
    return false;
  }
  e->sh = (const Elf64_Shdr *)(e->m + e->eh->e_shoff);
  e->str = (const char *)e->m + e->sh[e->eh->e_shstrndx].sh_offset;
  return true;
}
static const Elf64_Shdr *find(const Elf *e, const char *name) {
  for (int i = 0; i < e->eh->e_shnum; i++) if (!strcmp(e->str + e->sh[i].sh_name, name)) return &e->sh[i];
  return NULL;
}
// raw LZMA1 (lc=3, lp=0, pb=2) of n bytes by xz; returns NULL if xz is unavailable (caller falls back to gzip)
static uint8_t *compress_lzma(const uint8_t *p, size_t n, const char *tmp, size_t *zn) {
  char raw[4096], lz[4096], cmd[8400];
  snprintf(raw, sizeof raw, "%s.raw", tmp);
  snprintf(lz, sizeof lz, "%s.raw.lzma", tmp);
  FILE *f = fopen(raw, "wb");
  if (!f || (n && fwrite(p, 1, n, f) != n) || fclose(f)) { perror("pack"); return NULL; }
  size_t dict = 4096;
  while (dict < n && dict < 8u * 1024u * 1024u) dict <<= 1;
  snprintf(cmd, sizeof cmd, "xz --format=raw --lzma1=preset=6,lc=3,lp=0,pb=2,dict=%zu -c '%s' > '%s' 2>/dev/null", dict, raw, lz);
  if (system(cmd)) { remove(lz); return NULL; }
  f = fopen(lz, "rb");
  if (!f) return NULL;
  fseek(f, 0, SEEK_END);
  long l = ftell(f);
  fseek(f, 0, SEEK_SET);
  uint8_t *b = (uint8_t *)malloc(l > 0 ? (size_t)l : 1);
  if (!b || l < 0 || (l > 0 && fread(b, 1, (size_t)l, f) != (size_t)l)) { fclose(f); free(b); remove(lz); return NULL; }
  fclose(f);
  remove(lz);
  *zn = (size_t)l;
  return b;
}
// raw DEFLATE of n bytes by gzip -9 -n (the 10-byte header without a name, the 8-byte trailer)
static uint8_t *deflate_gzip(const uint8_t *p, size_t n, const char *tmp, size_t *zn) {
  char raw[4096], gz[4096], cmd[8400];
  snprintf(raw, sizeof raw, "%s.raw", tmp);
  snprintf(gz, sizeof gz, "%s.raw.gz", tmp);
  FILE *f = fopen(raw, "wb");
  if (!f || fwrite(p, 1, n, f) != n || fclose(f)) { perror("pack"); return NULL; }
  snprintf(cmd, sizeof cmd, "gzip -9 -n -f '%s'", raw);
  if (system(cmd)) { fprintf(stderr, "pack: gzip failed\n"); return NULL; }
  f = fopen(gz, "rb");
  if (!f) { perror("pack"); return NULL; }
  fseek(f, 0, SEEK_END);
  long l = ftell(f);
  fseek(f, 0, SEEK_SET);
  uint8_t *b = (uint8_t *)malloc(l > 0 ? (size_t)l : 1);
  if (!b || l < 18 || fread(b, 1, (size_t)l, f) != (size_t)l) { fclose(f); fprintf(stderr, "pack: short gzip output\n"); return NULL; }
  fclose(f);
  remove(gz);
  if (b[0] != 0x1f || b[1] != 0x8b || b[2] != 8 || b[3] != 0) { fprintf(stderr, "pack: unexpected gzip header\n"); return NULL; }
  *zn = (size_t)l - 18;
  memmove(b, b + 10, *zn);
  return b;
}

int main(int argc, char **argv) {
  if (argc < 5) { fprintf(stderr, "usage: pack <first link> <second link> <out> <section>...\n"); return 2; }
  Elf a, b;
  if (!open_elf(argv[1], &a) || !open_elf(argv[2], &b)) return 1;
  if (a.eh->e_entry != b.eh->e_entry || a.eh->e_type != ET_EXEC) { fprintf(stderr, "pack: the links differ (entry point) or the program is not position-dependent\n"); return 1; }
  // every loaded section of either link: the same address and size in the other. Not the linker's own tables in front of the
  // code (.interp, notes, the dynamic symbols: the program's data never points there): one more program header (the first
  // link's data after .bss is a segment of its own) moves them
  uint64_t code[2] = { UINT64_MAX, UINT64_MAX };
  for (int w = 0; w < 2; w++) {
    const Elf *x = w ? &b : &a;
    for (int i = 0; i < x->eh->e_shnum; i++)
      if ((x->sh[i].sh_flags & SHF_EXECINSTR) && x->sh[i].sh_addr < code[w]) code[w] = x->sh[i].sh_addr;
  }
  if (code[0] != code[1]) { fprintf(stderr, "pack: the links differ (first code address)\n"); return 1; }
  for (int w = 0; w < 2; w++) {
    const Elf *x = w ? &b : &a, *y = w ? &a : &b;
    for (int i = 0; i < x->eh->e_shnum; i++) {
      const Elf64_Shdr *s = &x->sh[i];
      if (!(s->sh_flags & SHF_ALLOC) || s->sh_addr < code[0]) continue;
      const Elf64_Shdr *t = find(y, x->str + s->sh_name);
      if (!t || !(t->sh_flags & SHF_ALLOC) || t->sh_addr != s->sh_addr || t->sh_size != s->sh_size) {
        fprintf(stderr, "pack: the links differ at section %s\n", x->str + s->sh_name);
        return 1;
      }
    }
  }
  int np = argc - 4;
  TsnPackPart2 *pt = (TsnPackPart2 *)calloc((size_t)np, sizeof *pt);
  uint8_t **z = (uint8_t **)calloc((size_t)np, sizeof *z);
  uint64_t off = sizeof(TsnPack2) + (uint64_t)np * sizeof(TsnPackPart2), raw = 0;
  for (int i = 0; i < np; i++) {
    const char *name = argv[4 + i];
    const Elf64_Shdr *s = find(&a, name), *t = find(&b, name);
    if (!s || !t) { fprintf(stderr, "pack: no section %s\n", name); return 1; }
    if (s->sh_type != SHT_PROGBITS || s->sh_offset + s->sh_size > a.sz || t->sh_type != SHT_NOBITS) {
      fprintf(stderr, "pack: section %s is not data in the first link and zero-filled memory in the second\n", name);
      return 1;
    }
    size_t zn = 0;
    bool lzma = true;
    z[i] = compress_lzma(a.m + s->sh_offset, (size_t)s->sh_size, argv[3], &zn);
    if (!z[i]) {
      lzma = false;
      z[i] = deflate_gzip(a.m + s->sh_offset, (size_t)s->sh_size, argv[3], &zn);
    }
    if (!z[i]) return 1;
    uint8_t *back = (uint8_t *)malloc(s->sh_size ? (size_t)s->sh_size : 1);
    if (!back || !tsn2_decompress(back, (size_t)s->sh_size, z[i], zn, lzma) || (s->sh_size && memcmp(back, a.m + s->sh_offset, (size_t)s->sh_size))) {
      fprintf(stderr, "pack: section %s does not decompress to its bytes\n", name);
      return 1;
    }
    free(back);
    off = (off + 7) & ~(uint64_t)7;
    pt[i] = (TsnPackPart2){ t->sh_addr, t->sh_size, off, zn | (lzma ? TSN2_PACK_LZMA : 0) };
    off += zn;
    raw += s->sh_size;
  }
  uint64_t end = off;
  const char *mins = getenv("TSN2_PACK_MIN");   // (tools/pi/pack-smoke.sh: 0)
  uint64_t min = mins ? strtoull(mins, NULL, 10) : 4096;
  if (raw < end + min) { fprintf(stderr, "pack: %llu bytes would be %llu: not worth it\n", (unsigned long long)raw, (unsigned long long)end); return 1; }
  FILE *f = fopen(argv[3], "wb");
  if (!f) { perror("pack"); return 1; }
  TsnPack2 h = { TSN2_PACK_MAGIC, (uint32_t)np };
  fwrite(&h, sizeof h, 1, f);
  fwrite(pt, sizeof *pt, (size_t)np, f);
  uint64_t at = sizeof(TsnPack2) + (uint64_t)np * sizeof(TsnPackPart2);
  static const uint8_t zero[8];
  for (int i = 0; i < np; i++) {
    uint64_t zlen = pt[i].zsize & ~TSN2_PACK_LZMA;
    fwrite(zero, 1, (size_t)(pt[i].off - at), f);
    fwrite(z[i], 1, (size_t)zlen, f);
    at = pt[i].off + zlen;
  }
  if (fclose(f)) { perror("pack"); return 1; }
  fprintf(stderr, "pack: %d sections, %llu bytes -> %llu\n", np, (unsigned long long)raw, (unsigned long long)at);
  return 0;
}
