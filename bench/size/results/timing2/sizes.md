Stripped executable size (KB). go = `go build` + strip.

| program | C KB | malloc | mallocS | gc0 | gc | go | bun --compile | node + script |
|---|---|---|---|---|---|---|---|---|
| b-fib | 2 | 26 | 26 | 42 | 41 | 1480 | — | — |
| b-mapfilter | 14 | 34 | 30 | 79 | 76 | 1480 | — | — |
| b-quicksort | 9 | 34 | 30 | 77 | 74 | 1480 | — | — |
| b-sieve | 3 | 26 | 26 | 71 | 69 | 1476 | — | — |
| b-vm | 14 | 38 | 34 | 80 | 78 | 1480 | — | — |
| l-noble-curves | 1218 | 814 | 762 | 962 | 866 | — | — | — |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | generated (out.c) | rt/tsn_dtoa.h | rt/tsn_rt.h | rt/tsn_str.h | rt/tsn_tznames.h | rt/tsn_bytes.h | rt/tsn_big.h | rt/tsn_map.h | rt/tsn_str_tables.h | rt/tsn_async.h | rt/tsn_fast.h | rt/tsn_json.h | rest |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| b-fib | 2 | 10 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-mapfilter | 5 | 10 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-quicksort | 6 | 10 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-sieve | 1 | 10 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-vm | 11 | 10 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| l-noble-curves | 465 | 10 | 16 | 24 | 25 | 16 | 15 | 9 | 8 | 7 | 6 | 2 | 5 |

ELF sections of the malloc build (KB):

| program | .text | .rodata | .data | .data.rel.ro | .eh_frame | .eh_frame_hdr | .gcc_except_table |
|---|---|---|---|---|---|---|---|
| b-fib | 5 | 10 | 0 | 0 | 0 | 0 | 0 |
| b-mapfilter | 11 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-quicksort | 10 | 11 | 0 | 0 | 1 | 0 | 0 |
| b-sieve | 5 | 10 | 0 | 0 | 1 | 0 | 0 |
| b-vm | 13 | 11 | 0 | 0 | 1 | 0 | 0 |
| l-noble-curves | 530 | 78 | 27 | 35 | 44 | 8 | 0 |

Best wall time of the variants (ms, SIZE_TIME runs, interleaved):

| program | malloc | mallocS | gc0 | gc |
|---|---|---|---|---|
| b-fib | 2.9 | 2.8 | 10.4 | 11.5 |
| b-mapfilter | 30.0 | 29.5 | 65.1 | 69.4 |
| b-quicksort | 83.2 | 84.7 | 107.0 | 108.2 |
| b-sieve | 53.4 | 56.0 | 56.4 | 50.5 |
| b-vm | 162.8 | 158.2 | 143.9 | 135.6 |
| l-noble-curves | 11.3 | 11.6 | 14.5 | 14.5 |
