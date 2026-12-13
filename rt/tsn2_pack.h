// tsn2_pack.h — data read only after the program meets an error, kept compressed in the file (docs/REPORT-v2size.md §5).
//
// A split program's position tables (tsn2_ptab), function symbols (tsn2_fns) and Function.prototype.toString entries
// (tsn2_src) are read only when a stack is symbolized, an error is reported or a function's source is asked for. The
// makefile (src/emit_c_split.rs, PACK) links the program twice with the same layout: the first time with these sections
// as data, the second with them as zero-filled memory (NOLOAD, after .bss); a build tool (tsn2_pack.c) checks that every
// loaded section has the same address and size in both, compresses the first link's bytes of each (raw DEFLATE, gzip -9)
// and adds them to the second as the section `tsn2_pack`, which is not loaded. The first reader of any of them calls
// tsn2_unpack with the section's start: it maps the section tsn2_pack from /proc/self/exe and inflates that part to its address
// (each part when it is first needed: Function.prototype.toString needs only tsn2_src). A program without the section (one C
// file, PIE, PACK=) has the data in place, and tsn2_unpack does nothing.
//
// The section: TsnPack2, then `n` TsnPackPart2, then the compressed bytes (`off` counts from the section's start).
#ifndef TSN2_PACK_H
#define TSN2_PACK_H
#include <stdint.h>
#include <stddef.h>
#include "tsn2_lzma.h"
typedef struct { uint32_t magic, n; } TsnPack2;
typedef struct { uint64_t addr, size, off, zsize; } TsnPackPart2;
enum { TSN2_PACK_MAGIC = 0x314b5054 /* "TPK1" */ };
#define TSN2_PACK_LZMA ((uint64_t)1 << 63)
#define TSN2_LZ_LZMA (1u << 31)

#ifdef TSN2_FN
// ---- raw DEFLATE (RFC 1951) decoding: out of `dn` bytes exactly; false when the stream is malformed ----
typedef struct { const uint8_t *p, *e; uint64_t bits; int nb; bool bad; } TsnInfIn2;
static inline void tsn2_inf_fill(TsnInfIn2 *s) {
  while (s->nb <= 56 && s->p < s->e) { s->bits |= (uint64_t)*s->p++ << s->nb; s->nb += 8; }
}
static inline uint32_t tsn2_inf_bits(TsnInfIn2 *s, int n) {
  if (s->nb < n) { tsn2_inf_fill(s); if (s->nb < n) { s->bad = true; s->nb = n; } }
  uint32_t v = (uint32_t)(s->bits & ((1ull << n) - 1));
  s->bits >>= n; s->nb -= n;
  return v;
}
// a canonical Huffman code: count[len], the symbols ordered by (length, symbol), and a table of the codes up to
// TSN2_INF_FAST bits by their next bits (symbol << 4 | length; 0: longer, decoded bit by bit)
enum { TSN2_INF_FAST = 10 };
typedef struct { uint16_t count[16], sym[320]; uint16_t fast[1 << TSN2_INF_FAST]; } TsnInfHuf2;
static inline bool tsn2_inf_build(TsnInfHuf2 *h, const uint8_t *len, int n) {
  uint16_t off[16];
  memset(h->count, 0, sizeof h->count);
  memset(h->fast, 0, sizeof h->fast);
  for (int i = 0; i < n; i++) h->count[len[i]]++;
  h->count[0] = 0;
  int left = 1;
  for (int l = 1; l < 16; l++) { left <<= 1; left -= h->count[l]; if (left < 0) return false; }
  off[1] = 0;
  for (int l = 1; l < 15; l++) off[l + 1] = (uint16_t)(off[l] + h->count[l]);
  for (int i = 0; i < n; i++) if (len[i]) h->sym[off[len[i]]++] = (uint16_t)i;
  // the canonical codes in (length, symbol) order; the stream holds a code's bits first bit first: index by the reversed code
  uint32_t code = 0;
  int k = 0;
  for (int l = 1; l <= TSN2_INF_FAST; l++, code <<= 1)
    for (int c = 0; c < h->count[l]; c++, code++, k++) {
      uint32_t r = 0;
      for (int b = 0; b < l; b++) r |= ((code >> b) & 1) << (l - 1 - b);
      for (uint32_t x = r; x < (1u << TSN2_INF_FAST); x += 1u << l) h->fast[x] = (uint16_t)(h->sym[k] << 4 | l);
    }
  return true;
}
static inline int tsn2_inf_dec(TsnInfIn2 *s, const TsnInfHuf2 *h) {
  if (s->nb < 15) tsn2_inf_fill(s);
  uint16_t f = h->fast[s->bits & ((1u << TSN2_INF_FAST) - 1)];
  if (f) {
    int l = f & 15;
    if (l > s->nb) { s->bad = true; return -1; }
    s->bits >>= l; s->nb -= l;
    return f >> 4;
  }
  int code = 0, first = 0, index = 0;
  for (int l = 1; l < 16; l++) {
    code |= (int)tsn2_inf_bits(s, 1);
    int c = h->count[l];
    if (code - c < first) return s->bad ? -1 : h->sym[index + (code - first)];
    index += c; first += c; first <<= 1; code <<= 1;
    if (s->bad) return -1;
  }
  return -1;
}
TSN2_FN bool tsn2_inflate(uint8_t *out, size_t dn, const uint8_t *in, size_t n) {
  static const uint16_t lbase[29] = { 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258 };
  static const uint8_t lext[29] = { 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0 };
  static const uint16_t dbase[30] = { 1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577 };
  static const uint8_t dext[30] = { 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13 };
  static const uint8_t order[19] = { 16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15 };
  TsnInfIn2 s = { in, in + n, 0, 0, false };
  TsnInfHuf2 lit, dist;
  size_t o = 0;
  int last;
  do {
    last = (int)tsn2_inf_bits(&s, 1);
    int type = (int)tsn2_inf_bits(&s, 2);
    if (s.bad) return false;
    if (type == 0) {   // stored: byte-aligned length, its complement, the bytes (the bytes read ahead go back)
      s.p -= s.nb / 8; s.bits = 0; s.nb = 0;
      if (s.e - s.p < 4) return false;
      unsigned len = s.p[0] | s.p[1] << 8, nlen = s.p[2] | s.p[3] << 8;
      s.p += 4;
      if (len != (~nlen & 0xffff) || (size_t)(s.e - s.p) < len || dn - o < len) return false;
      memcpy(out + o, s.p, len); s.p += len; o += len;
      continue;
    }
    uint8_t len[320];
    if (type == 1) {   // the fixed codes
      int i = 0;
      for (; i < 144; i++) len[i] = 8;
      for (; i < 256; i++) len[i] = 9;
      for (; i < 280; i++) len[i] = 7;
      for (; i < 288; i++) len[i] = 8;
      tsn2_inf_build(&lit, len, 288);
      for (i = 0; i < 30; i++) len[i] = 5;
      tsn2_inf_build(&dist, len, 30);
    } else if (type == 2) {   // dynamic codes: the code-length code, then the lengths of both codes
      int nlen = (int)tsn2_inf_bits(&s, 5) + 257, ndist = (int)tsn2_inf_bits(&s, 5) + 1, ncode = (int)tsn2_inf_bits(&s, 4) + 4;
      if (s.bad || nlen > 286 || ndist > 30) return false;
      uint8_t cl[19] = {0};
      for (int i = 0; i < ncode; i++) cl[order[i]] = (uint8_t)tsn2_inf_bits(&s, 3);
      TsnInfHuf2 clh;
      if (s.bad || !tsn2_inf_build(&clh, cl, 19)) return false;
      int i = 0;
      while (i < nlen + ndist) {
        int sym = tsn2_inf_dec(&s, &clh);
        if (sym < 0) return false;
        if (sym < 16) { len[i++] = (uint8_t)sym; continue; }
        int rep, v = 0;
        if (sym == 16) { if (!i) return false; v = len[i - 1]; rep = 3 + (int)tsn2_inf_bits(&s, 2); }
        else if (sym == 17) rep = 3 + (int)tsn2_inf_bits(&s, 3);
        else rep = 11 + (int)tsn2_inf_bits(&s, 7);
        if (s.bad || i + rep > nlen + ndist) return false;
        while (rep--) len[i++] = (uint8_t)v;
      }
      if (!len[256]) return false;
      if (!tsn2_inf_build(&lit, len, nlen) || !tsn2_inf_build(&dist, len + nlen, ndist)) return false;
    } else return false;
    for (;;) {
      int sym = tsn2_inf_dec(&s, &lit);
      if (sym < 0) return false;
      if (sym < 256) { if (o >= dn) return false; out[o++] = (uint8_t)sym; continue; }
      if (sym == 256) break;
      sym -= 257;
      if (sym >= 29) return false;
      size_t l = lbase[sym] + tsn2_inf_bits(&s, lext[sym]);
      int ds = tsn2_inf_dec(&s, &dist);
      if (ds < 0 || ds >= 30) return false;
      size_t d = dbase[ds] + tsn2_inf_bits(&s, dext[ds]);
      if (s.bad || d > o || l > dn - o) return false;
      for (size_t k = 0; k < l; k++, o++) out[o] = out[o - d];
    }
  } while (!last);
  return o == dn && !s.bad;
}

TSN2_FN bool tsn2_decompress(uint8_t *out, size_t dn, const uint8_t *in, size_t n, bool lzma) {
  return lzma ? tsn2_lzma_dec(out, dn, in, n) : tsn2_inflate(out, dn, in, n);
}

// ---- the packed sections ----
#if TSN2_RT_UNIT && !defined(__APPLE__)
#include <elf.h>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
#endif
// the part that starts at `start` (a packed section's __start_ symbol), once; a reader calls it before it reads the section
TSN2_VAR const void *tsn2_unpacked[16];
TSN2_FN void tsn2_unpack(const void *start) {
#if TSN2_RT_UNIT && !defined(__APPLE__)
  if (!start) return;
  for (int i = 0; i < 16; i++) { if (tsn2_unpacked[i] == start) return; if (!tsn2_unpacked[i]) { tsn2_unpacked[i] = start; break; } }
  int fd = open("/proc/self/exe", O_RDONLY | O_CLOEXEC);
  if (fd < 0) return;
  struct stat sb;
  const uint8_t *m = MAP_FAILED;
  size_t sz = 0;
  if (!fstat(fd, &sb) && sb.st_size > (off_t)sizeof(Elf64_Ehdr)) { sz = (size_t)sb.st_size; m = (const uint8_t *)mmap(NULL, sz, PROT_READ, MAP_PRIVATE, fd, 0); }
  close(fd);
  if (m == MAP_FAILED) return;
  const Elf64_Ehdr *eh = (const Elf64_Ehdr *)m;
  if (!memcmp(m, ELFMAG, SELFMAG) && eh->e_ident[EI_CLASS] == ELFCLASS64 && eh->e_shentsize == sizeof(Elf64_Shdr) && eh->e_shoff + (uint64_t)eh->e_shnum * sizeof(Elf64_Shdr) <= sz && eh->e_shstrndx < eh->e_shnum) {
    const Elf64_Shdr *sh = (const Elf64_Shdr *)(m + eh->e_shoff);
    const char *str = (const char *)m + sh[eh->e_shstrndx].sh_offset;
    for (int i = 0; i < eh->e_shnum; i++) {
      if (sh[i].sh_type != SHT_PROGBITS || (sh[i].sh_flags & SHF_ALLOC) || strcmp(str + sh[i].sh_name, "tsn2_pack") || sh[i].sh_offset + sh[i].sh_size > sz || sh[i].sh_size < sizeof(TsnPack2)) continue;
      const uint8_t *b = m + sh[i].sh_offset;
      const TsnPack2 *h = (const TsnPack2 *)b;
      if (h->magic != TSN2_PACK_MAGIC || sizeof(TsnPack2) + (uint64_t)h->n * sizeof(TsnPackPart2) > sh[i].sh_size) break;
      const TsnPackPart2 *pt = (const TsnPackPart2 *)(h + 1);
      const Elf64_Phdr *ph = eh->e_phentsize == sizeof(Elf64_Phdr) && eh->e_phoff + (uint64_t)eh->e_phnum * sizeof(Elf64_Phdr) <= sz ? (const Elf64_Phdr *)(m + eh->e_phoff) : NULL;
      long pg = sysconf(_SC_PAGESIZE);
      for (uint32_t j = 0; j < h->n; j++) {
        if (pt[j].addr != (uint64_t)(uintptr_t)start) continue;
        // the part must be exactly a zero-filled section of the program (its NOLOAD copy), in the memory part of a loaded segment
        bool lzma = (pt[j].zsize & TSN2_PACK_LZMA) != 0;
        uint64_t zlen = pt[j].zsize & ~TSN2_PACK_LZMA;
        bool ok = pt[j].off + zlen <= sh[i].sh_size && ph && pg > 0;
        bool target = false;
        for (int k = 0; k < eh->e_shnum && ok && !target; k++)
          target = sh[k].sh_type == SHT_NOBITS && (sh[k].sh_flags & SHF_ALLOC) && sh[k].sh_addr == pt[j].addr && sh[k].sh_size == pt[j].size;
        const Elf64_Phdr *seg = NULL;
        for (int k = 0; target && k < eh->e_phnum && !seg; k++)
          if (ph[k].p_type == PT_LOAD && pt[j].addr >= ph[k].p_vaddr + ph[k].p_filesz && pt[j].addr + pt[j].size <= ph[k].p_vaddr + ph[k].p_memsz) seg = &ph[k];
        if (!seg) { fprintf(stderr, "tsn: the packed section %u of this executable has no place in memory (tsn2_pack)\n", j); continue; }
        // a read-only segment is writable while it is filled
        uintptr_t lo = (uintptr_t)pt[j].addr & ~(uintptr_t)(pg - 1), hi = ((uintptr_t)(pt[j].addr + pt[j].size) + pg - 1) & ~(uintptr_t)(pg - 1);
        bool ro = !(seg->p_flags & PF_W);
        if (ro && mprotect((void *)lo, hi - lo, PROT_READ | PROT_WRITE)) continue;
        if (!tsn2_decompress((uint8_t *)(uintptr_t)pt[j].addr, (size_t)pt[j].size, b + pt[j].off, (size_t)zlen, lzma)) {
          fprintf(stderr, "tsn: the packed section %u of this executable is damaged (tsn2_pack)\n", j);
          memset((void *)(uintptr_t)pt[j].addr, 0, (size_t)pt[j].size);
        }
        if (ro) mprotect((void *)lo, hi - lo, PROT_READ);
      }
      break;
    }
  }
  munmap((void *)m, sz);
#else
  (void)start;
#endif
}
#endif
#endif
