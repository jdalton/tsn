Stripped executable size (KB). go = `go build` + strip.

| program | C KB | gc0 | gc | gc0=-fno-asynchronous-unwind-tables | gc0=-ffunction-sections+-fdata-sections | gc0=-Wl,--gc-sections | go | bun --compile | node + script |
|---|---|---|---|---|---|---|---|---|---|
| b-fib | 2 | 42 | 41 | 42 | 42 | 41 | 1480 | — | — |
| b-mapfilter | 14 | 79 | 76 | 79 | 79 | 76 | 1480 | — | — |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | rt/tsn_dtoa.h | rt/tsn_rt.h | generated (out.c) | rt/tsn_str.h | other(no debug info) | rest |
|---|---|---|---|---|---|---|
| b-fib | 10 | 2 | 2 | 0 | 0 | 0 |
| b-mapfilter | 10 | 5 | 5 | 0 | 0 | 0 |

ELF sections of the malloc build (KB):

| program | .text | .rodata | .data | .data.rel.ro | .eh_frame | .eh_frame_hdr | .gcc_except_table |
|---|---|---|---|---|---|---|---|

Best wall time of the variants (ms, SIZE_TIME runs, interleaved):

| program | gc0 | gc | gc0=-fno-asynchronous-unwind-tables | gc0=-ffunction-sections+-fdata-sections | gc0=-Wl,--gc-sections |
|---|---|---|---|---|---|
| b-fib | 10.3 | 11.3 | 10.2 | 10.2 | 11.3 |
| b-mapfilter | 64.7 | 67.6 | 64.5 | 64.5 | 67.5 |
