Stripped executable size (KB). go = `go build` + strip.

| program | C KB | malloc | mallocS | fs=-ffunction-sections+-fdata-sections+-Wl,--gc-sections | relr=-Wl,-z,pack-relative-relocs | nu=-fno-asynchronous-unwind-tables | go | bun --compile | node + script |
|---|---|---|---|---|---|---|---|---|---|
| b-matmul | 5 | 34 | 30 | 34 | 34 | 30 | 1484 | — | — |
| b-vm | 14 | 38 | 34 | 38 | 38 | 34 | 1480 | — | — |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | rt/tsn_dtoa.h | generated (out.c) | rt/tsn_rt.h | rt/tsn_str.h | other(no debug info) | rest |
|---|---|---|---|---|---|---|
| b-matmul | 10 | 4 | 4 | 0 | 0 | 0 |
| b-vm | 10 | 11 | 2 | 0 | 0 | 0 |

ELF sections of the malloc build (KB):

| program | .text | .rodata | .data | .data.rel.ro | .eh_frame | .eh_frame_hdr | .gcc_except_table |
|---|---|---|---|---|---|---|---|
| b-matmul | 9 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-vm | 13 | 11 | 0 | 0 | 1 | 0 | 0 |

Best wall time of the variants (ms, SIZE_TIME runs, interleaved):

| program | malloc | mallocS | fs=-ffunction-sections+-fdata-sections+-Wl,--gc-sections | relr=-Wl,-z,pack-relative-relocs | nu=-fno-asynchronous-unwind-tables |
|---|---|---|---|---|---|
| b-matmul | 125.1 | 125.9 | 125.2 | 125.7 | 125.1 |
| b-vm | 164.0 | 163.1 | 157.2 | 162.9 | 161.8 |
