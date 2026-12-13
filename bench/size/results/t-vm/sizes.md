Stripped executable size (KB). go = `go build` + strip.

| program | C KB | malloc | mallocS | fs=-ffunction-sections+-Wl,--gc-sections | ds=-fdata-sections+-Wl,--gc-sections | nu=-fno-asynchronous-unwind-tables | go |
|---|---|---|---|---|---|---|---|
| b-arrayops | 4 | 30 | 26 | 30 | 30 | 26 | 1480 |
| b-sieve | 3 | 26 | 26 | 26 | 26 | 26 | 1476 |
| b-vm | 14 | 38 | 34 | 38 | 38 | 34 | 1480 |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | rt/tsn_dtoa.h | generated (out.c) | rt/tsn_rt.h | rt/tsn_str.h | other(no debug info) | rest |
|---|---|---|---|---|---|---|
| b-arrayops | 10 | 3 | 4 | 0 | 0 | 0 |
| b-sieve | 10 | 1 | 3 | 0 | 0 | 0 |
| b-vm | 10 | 11 | 2 | 0 | 0 | 0 |

ELF sections of the malloc build (KB):

| program | .text | .rodata | .data | .data.rel.ro | .eh_frame | .eh_frame_hdr | .gcc_except_table |
|---|---|---|---|---|---|---|---|
| b-arrayops | 7 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-sieve | 5 | 10 | 0 | 0 | 1 | 0 | 0 |
| b-vm | 13 | 11 | 0 | 0 | 1 | 0 | 0 |

Best wall time of the variants (ms, SIZE_TIME runs, interleaved):

| program | malloc | mallocS | fs=-ffunction-sections+-Wl,--gc-sections | ds=-fdata-sections+-Wl,--gc-sections | nu=-fno-asynchronous-unwind-tables |
|---|---|---|---|---|---|
| b-arrayops | 163.3 | 163.5 | 163.7 | 164.9 | 164.9 |
| b-sieve | 56.6 | 56.8 | 57.2 | 57.0 | 57.2 |
| b-vm | 158.3 | 160.7 | 157.4 | 157.2 | 160.6 |
