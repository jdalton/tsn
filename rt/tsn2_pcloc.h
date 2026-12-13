// tsn2_pcloc.h — compact post-link PC -> source location table (docs/REPORT-v2size.md §15, Option 4).
//
// Built post-link (rt/tsn2_pcloc.c) from .symtab + .debug_line + tsn2_ptab BEFORE DEBUGSPLIT and strip, and added to
// the executable as NOLOAD section `tsn2_pcloc` (LZMA1-compressed, fallback DEFLATE). Replaces both .symtab and
// .debug_line/prog.debug at runtime, so standalone stripped split binaries resolve full Error.stack frames, MIR-inlined
// frames, line:col, uncaught-error headers, and callee text ("x is not a function") without TSN2_LOC in generated checks.
//
// All addresses (main_addr, plain_ctor, fn lo/hi, row addr) are link-time addresses; at runtime `bias = (uintptr_t)&main
// - main_addr` aligns them under PIE/ASLR, and return addresses are looked up at `pc - 1 - bias` (standard DWARF rule).
#ifndef TSN2_PCLOC_H
#define TSN2_PCLOC_H
#include <stdint.h>

enum { TSN2_PCLOC_MAGIC = 0x31435054 /* "TPC1" */, TSN2_PCLOC_LZMA = 1 };

typedef struct TsnPcLocHdr2 {
  uint32_t magic;
  uint32_t flags;       // bit 0: raw LZMA1 (else raw DEFLATE)
  uint64_t main_addr;   // link-time address of `main` (runtime bias = (uintptr_t)&main - main_addr)
  uint64_t plain_ctor;  // link-time address of `tsn2_plain_ctor` (0 if absent)
  uint32_t nfn;         // function ranges: generated [ferc]_<16hex> + main + tsn2_plain_ctor
  uint32_t nrow;        // resolved PC -> (pt_idx in tsn2_pt.byid, loc_k) rows
  uint32_t raw_size;    // uncompressed varint payload size in bytes
  uint32_t zsize;       // compressed payload size in bytes
} TsnPcLocHdr2;

typedef struct TsnPcRow2 {
  uint64_t addr;        // link-time address
  uint32_t pt_idx;      // index into tsn2_pt.byid[] (sorted by TsnPT2.id)
  uint32_t k;           // location index within tsn2_pt.byid[pt_idx]
} TsnPcRow2;
#endif
