Stripped executable size (KB). go = `go build` + strip.

| program | C KB | malloc | mallocS | go | bun --compile | node + script |
|---|---|---|---|---|---|---|
| b-alloc | 4 | 26 | 26 | 1480 | — | — |
| b-arrayops | 4 | 30 | 26 | 1480 | — | — |
| b-closures | 4 | 26 | 26 | 1480 | — | — |
| b-csvparse | 10 | 46 | 42 | 1488 | — | — |
| b-fib | 2 | 26 | 26 | 1480 | — | — |
| b-floatloop | 2 | 26 | 26 | 1480 | — | — |
| b-intloop | 2 | 26 | 26 | 1476 | — | — |
| b-mapfilter | 14 | 34 | 30 | 1480 | — | — |
| b-matmul | 5 | 34 | 30 | 1484 | — | — |
| b-nbody | 8 | 34 | 30 | 1480 | — | — |
| b-quicksort | 9 | 34 | 30 | 1480 | — | — |
| b-sieve | 3 | 26 | 26 | 1476 | — | — |
| b-strconcat | 4 | 46 | 42 | 1484 | — | — |
| b-strfind | 5 | 62 | 58 | 1510 | — | — |
| b-vm | 14 | 38 | 34 | 1480 | — | — |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | rt/tsn_dtoa.h | generated (out.c) | rt/tsn_rt.h | rt/tsn_str.h | rt/tsn_fast.h | rt/tsn_str_tables.h | other(no debug info) | rest |
|---|---|---|---|---|---|---|---|---|
| b-alloc | 10 | 3 | 3 | 0 | 0 | 0 | 0 | 0 |
| b-arrayops | 10 | 3 | 4 | 0 | 0 | 0 | 0 | 0 |
| b-closures | 10 | 3 | 3 | 0 | 0 | 0 | 0 | 0 |
| b-csvparse | 10 | 8 | 3 | 7 | 4 | 0 | 0 | 0 |
| b-fib | 10 | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| b-floatloop | 10 | 2 | 3 | 0 | 0 | 0 | 0 | 0 |
| b-intloop | 10 | 1 | 2 | 0 | 0 | 0 | 0 | 0 |
| b-mapfilter | 10 | 5 | 5 | 0 | 0 | 0 | 0 | 0 |
| b-matmul | 10 | 4 | 4 | 0 | 0 | 0 | 0 | 0 |
| b-nbody | 10 | 5 | 4 | 0 | 0 | 0 | 0 | 0 |
| b-quicksort | 10 | 6 | 4 | 0 | 0 | 0 | 0 | 0 |
| b-sieve | 10 | 1 | 3 | 0 | 0 | 0 | 0 | 0 |
| b-strconcat | 10 | 7 | 3 | 6 | 4 | 0 | 0 | 0 |
| b-strfind | 10 | 15 | 3 | 13 | 0 | 5 | 0 | 0 |
| b-vm | 10 | 11 | 2 | 0 | 0 | 0 | 0 | 0 |

ELF sections of the malloc build (KB):

| program | .text | .rodata | .data | .data.rel.ro | .eh_frame | .eh_frame_hdr | .gcc_except_table |
|---|---|---|---|---|---|---|---|
| b-alloc | 6 | 10 | 0 | 0 | 1 | 0 | 0 |
| b-arrayops | 7 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-closures | 6 | 10 | 0 | 0 | 1 | 0 | 0 |
| b-csvparse | 22 | 10 | 0 | 0 | 2 | 0 | 0 |
| b-fib | 5 | 10 | 0 | 0 | 0 | 0 | 0 |
| b-floatloop | 6 | 10 | 0 | 0 | 1 | 0 | 0 |
| b-intloop | 4 | 10 | 0 | 0 | 0 | 0 | 0 |
| b-mapfilter | 11 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-matmul | 9 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-nbody | 10 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-quicksort | 10 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-sieve | 5 | 10 | 0 | 0 | 1 | 0 | 0 |
| b-strconcat | 20 | 10 | 0 | 0 | 2 | 0 | 0 |
| b-strfind | 32 | 16 | 0 | 0 | 2 | 0 | 0 |
| b-vm | 13 | 11 | 0 | 0 | 1 | 0 | 0 |

Best wall time of the variants (ms, SIZE_TIME runs, interleaved):

| program | malloc | mallocS |
|---|---|---|
| b-alloc | 131.5 | 131.4 |
| b-arrayops | 167.6 | 166.1 |
| b-closures | 142.4 | 141.7 |
| b-csvparse | 138.5 | 138.7 |
| b-fib | 2.7 | 2.7 |
| b-floatloop | 306.4 | 306.0 |
| b-intloop | 124.4 | 124.1 |
| b-mapfilter | 30.1 | 30.0 |
| b-matmul | 127.1 | 132.5 |
| b-nbody | 257.6 | 256.3 |
| b-quicksort | 85.1 | 85.6 |
| b-sieve | 54.7 | 52.4 |
| b-strconcat | 250.5 | 250.4 |
| b-strfind | 171.7 | 171.6 |
| b-vm | 165.0 | 173.1 |
