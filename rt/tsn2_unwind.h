// tsn2_unwind.h — the native stack's return addresses from a small table instead of the unwinder's (TSN2_UNWIND: split
// programs on x86-64 Linux, emit_c_split.rs makefile).
//
// The frame information gcc makes (.eh_frame: every register at every instruction, loaded with the program) goes into
// .debug_frame, which leaves the executable with the other debug sections. Before that, a build tool (tsn2_unwind.c)
// makes from it the one thing Error.stack needs, the place of the caller's frame at each call, and puts it into the
// executable as the section `tsn2_unwind`, which is not loaded: the first capture maps it from /proc/self/exe.
//
// The section: TsnUnw2, `kinds` TsnUnwKind2, `blocks` TsnUnwBlock2, then bytes: `block` rows per block, each the address
// (ULEB128, after the previous row; the first one's is in the block) and the kind (ULEB128). A row is valid up to the
// next one's address. Addresses count from __executable_start.
#ifndef TSN2_UNWIND_H
#define TSN2_UNWIND_H
#include <stdint.h>
typedef struct { uint32_t magic, kinds, blocks, rows, end, block; } TsnUnw2;
// the caller's frame: CFA = sp or fp + cfa; its return address at CFA + ra, its frame pointer at CFA + fp (0: in the register)
typedef struct { uint32_t reg; int32_t cfa, fp, ra; } TsnUnwKind2;
typedef struct { uint32_t pc, at; } TsnUnwBlock2;
enum { TSN2_UNW_MAGIC = 0x31575554, TSN2_UNW_STOP = 0, TSN2_UNW_SP = 1, TSN2_UNW_FP = 2 };

#if defined(TSN2_UNWIND) && defined(TSN2_FN) && !defined(__APPLE__)
__asm__(".cfi_sections .debug_frame");
uint32_t tsn2_unw_walk(uintptr_t *buf, uint32_t cap, uintptr_t base);
#if TSN2_RT_UNIT
#include <elf.h>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
extern const char __executable_start[];
TSN2_VAR struct {
  bool loaded;
  const TsnUnw2 *t; const TsnUnwKind2 *kind; const TsnUnwBlock2 *block; const uint8_t *bytes;
  struct { uint32_t pc, kind; } seen[256];   // the last look-ups (pc 0: none)
} tsn2_unw;
TSN2_FN void tsn2_unw_load(void) {
  tsn2_unw.loaded = true;
  int fd = open("/proc/self/exe", O_RDONLY | O_CLOEXEC);
  if (fd < 0) return;
  struct stat sb;
  if (!fstat(fd, &sb) && sb.st_size > (off_t)sizeof(Elf64_Ehdr)) {
    size_t sz = (size_t)sb.st_size;
    const uint8_t *m = (const uint8_t *)mmap(NULL, sz, PROT_READ, MAP_PRIVATE, fd, 0);
    if (m != MAP_FAILED) {
      const Elf64_Ehdr *eh = (const Elf64_Ehdr *)m;
      if (!memcmp(m, ELFMAG, SELFMAG) && eh->e_shoff + (uint64_t)eh->e_shnum * sizeof(Elf64_Shdr) <= sz && eh->e_shstrndx < eh->e_shnum) {
        const Elf64_Shdr *sh = (const Elf64_Shdr *)(m + eh->e_shoff);
        const char *str = (const char *)m + sh[eh->e_shstrndx].sh_offset;
        for (int i = 0; i < eh->e_shnum && !tsn2_unw.t; i++) {
          if (sh[i].sh_type != SHT_PROGBITS || strcmp(str + sh[i].sh_name, "tsn2_unwind") || sh[i].sh_size < sizeof(TsnUnw2) || sh[i].sh_offset + sh[i].sh_size > sz) continue;
          const TsnUnw2 *t = (const TsnUnw2 *)(m + sh[i].sh_offset);
          if (t->magic != TSN2_UNW_MAGIC || !t->blocks) break;
          tsn2_unw.t = t;
          tsn2_unw.kind = (const TsnUnwKind2 *)(t + 1);
          tsn2_unw.block = (const TsnUnwBlock2 *)(tsn2_unw.kind + t->kinds);
          tsn2_unw.bytes = (const uint8_t *)(tsn2_unw.block + t->blocks);
        }
      }
      if (!tsn2_unw.t) munmap((void *)m, sz);
    }
  }
  close(fd);
}
TSN2_FN uint32_t tsn2_unw_uleb(const uint8_t **p) {
  uint32_t v = 0; int s = 0; uint8_t b;
  do { b = *(*p)++; v |= (uint32_t)(b & 127) << s; s += 7; } while (b & 128);
  return v;
}
// the kind of the code at pc (counted from __executable_start); UINT32_MAX: none
TSN2_FN uint32_t tsn2_unw_find(uint32_t pc) {
  uint32_t h = (pc * 2654435761u) >> 24;
  if (tsn2_unw.seen[h].pc == pc) return tsn2_unw.seen[h].kind;
  const TsnUnw2 *t = tsn2_unw.t;
  if (pc < tsn2_unw.block[0].pc || pc >= t->end) return UINT32_MAX;
  uint32_t lo = 0, hi = t->blocks;
  while (hi - lo > 1) { uint32_t mid = (lo + hi) / 2; if (tsn2_unw.block[mid].pc <= pc) lo = mid; else hi = mid; }
  uint32_t n = lo + 1 < t->blocks ? t->block : t->rows - lo * t->block;
  const uint8_t *p = tsn2_unw.bytes + tsn2_unw.block[lo].at;
  uint32_t at = tsn2_unw.block[lo].pc, k = tsn2_unw_uleb(&p);
  for (uint32_t i = 1; i < n; i++) {
    at += tsn2_unw_uleb(&p);
    if (at > pc) break;
    k = tsn2_unw_uleb(&p);
  }
  if (k >= t->kinds) return UINT32_MAX;
  tsn2_unw.seen[h].pc = pc; tsn2_unw.seen[h].kind = k;
  return k;
}
// out: the return address of this call, the stack pointer after it, the frame pointer
TSN2_FN __attribute__((naked, noinline, no_profile_instrument_function)) void tsn2_unw_regs(uintptr_t *out) {
  __asm__("movq (%rsp), %rax\n\tmovq %rax, (%rdi)\n\tleaq 8(%rsp), %rax\n\tmovq %rax, 8(%rdi)\n\tmovq %rbp, 16(%rdi)\n\tret");
}
// the return addresses of the current stack, innermost (the caller's own) first, up to the frame at `base`
__attribute__((noinline)) uint32_t tsn2_unw_walk(uintptr_t *buf, uint32_t cap, uintptr_t base) {
  if (!tsn2_unw.loaded) tsn2_unw_load();
  if (!tsn2_unw.t || !cap) return 0;
  uintptr_t r[3];
  tsn2_unw_regs(r);
  uintptr_t pc = r[0], sp = r[1], fp = r[2];
  uint32_t n = 0;
  for (;;) {
    uintptr_t off = pc - 1 - (uintptr_t)__executable_start;
    uint32_t k = off < UINT32_MAX ? tsn2_unw_find((uint32_t)off) : UINT32_MAX;
    if (k == UINT32_MAX) return n;
    const TsnUnwKind2 *u = &tsn2_unw.kind[k];
    if (u->reg == TSN2_UNW_STOP) return n;
    uintptr_t cfa = (u->reg == TSN2_UNW_FP ? fp : sp) + (intptr_t)u->cfa;
    if (cfa <= sp || cfa > base || (cfa & 7)) return n;
    if (u->fp) fp = *(uintptr_t *)(cfa + (intptr_t)u->fp);
    pc = *(uintptr_t *)(cfa + (intptr_t)u->ra);
    sp = cfa;
    buf[n++] = pc;
    if (n == cap) return n;
  }
}
#endif
#endif
#endif
