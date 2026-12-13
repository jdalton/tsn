Stripped executable size (KB). go = `go build` + strip.

| program | C KB | malloc | mallocS | gc | gcS | go | bun --compile | node + script |
|---|---|---|---|---|---|---|---|---|
| b-fib | 2 | 26 | 26 | 42 | 41 | 1480 | — | — |
| b-mapfilter | 14 | 34 | 30 | 79 | 76 | 1480 | — | — |
| b-sieve | 3 | 26 | 26 | 71 | 69 | 1476 | — | — |
| b-vm | 14 | 38 | 34 | 80 | 78 | 1480 | — | — |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | rt/tsn_dtoa.h | generated (out.c) | rt/tsn_rt.h | rt/tsn_str.h | other(no debug info) | rest |
|---|---|---|---|---|---|---|
| b-fib | 10 | 2 | 2 | 0 | 0 | 0 |
| b-mapfilter | 10 | 5 | 5 | 0 | 0 | 0 |
| b-sieve | 10 | 1 | 3 | 0 | 0 | 0 |
| b-vm | 10 | 11 | 2 | 0 | 0 | 0 |

ELF sections of the malloc build (KB):

| program | .text | .rodata | .data | .data.rel.ro | .eh_frame | .eh_frame_hdr | .gcc_except_table |
|---|---|---|---|---|---|---|---|
| b-fib | 5 | 10 | 0 | 0 | 0 | 0 | 0 |
| b-mapfilter | 11 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-sieve | 5 | 10 | 0 | 0 | 1 | 0 | 0 |
| b-vm | 13 | 11 | 0 | 0 | 1 | 0 | 0 |

Best wall time of the variants (ms, SIZE_TIME runs, interleaved):

| program | malloc | mallocS | gc | gcS |
|---|---|---|---|---|
| b-fib | 2.8 | 2.7 | 10.3 | 11.3 |
| b-mapfilter | 29.8 | 29.7 | 65.8 | 69.0 |
| b-sieve | 56.3 | 56.5 | 55.4 | 54.4 |
| b-vm | 161.8 | 163.9 | 149.1 | 139.0 |
