Stripped executable size (KB). go = `go build` + strip.

| program | C KB | malloc | mallocS | gc0 | gc | go | bun --compile | node + script |
|---|---|---|---|---|---|---|---|---|
| b-alloc | 4 | 26 | 26 | 72 | 70 | 1480 | — | — |
| b-arrayops | 4 | 30 | 26 | 74 | 71 | 1480 | — | — |
| b-closures | 4 | 26 | 26 | 73 | 70 | 1480 | — | — |
| b-csvparse | 10 | 46 | 42 | 90 | 87 | 1488 | — | — |
| b-fib | 2 | 26 | 26 | 42 | 41 | 1480 | — | — |
| b-floatloop | 2 | 26 | 26 | 71 | 69 | 1480 | — | — |
| b-intloop | 2 | 26 | 26 | 41 | 40 | 1476 | — | — |
| b-mapfilter | 14 | 34 | 30 | 79 | 76 | 1480 | — | — |
| b-matmul | 5 | 34 | 30 | 75 | 72 | 1484 | — | — |
| b-nbody | 8 | 34 | 30 | 76 | 74 | 1480 | — | — |
| b-quicksort | 9 | 34 | 30 | 77 | 74 | 1480 | — | — |
| b-sieve | 3 | 26 | 26 | 71 | 69 | 1476 | — | — |
| b-strconcat | 4 | 46 | 42 | 88 | 85 | 1484 | — | — |
| b-strfind | 5 | 62 | 58 | 105 | 102 | 1510 | — | — |
| b-vm | 14 | 38 | 34 | 80 | 78 | 1480 | — | — |
| l-date-fns | 1445 | 1305 | 1213 | 1323 | 1226 | — | — | — |
| l-fflate | 2359 | 1778 | 1590 | 1487 | 1392 | — | — | — |
| l-fuse.js | 2520 | 1831 | 1703 | 1771 | 1673 | — | — | — |
| l-lru-cache | 2232 | 1458 | 1342 | 1308 | 1209 | — | — | — |
| l-marked | 780 | 931 | 863 | 939 | 843 | — | — | — |
| l-noble-curves | 1218 | 814 | 762 | 962 | 866 | — | — | — |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | generated (out.c) | libregexp | rt/tsn_dtoa.h | rt/tsn_str.h | rt/tsn_rt.h | rt/tsn_json.h | rt/tsn_tznames.h | rt/tsn_bytes.h | rt/tsn_str_tables.h | rt/tsn_map.h | rt/tsn_async.h | rt/tsn_regex.h | rest |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| b-alloc | 3 | 0 | 10 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-arrayops | 3 | 0 | 10 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-closures | 3 | 0 | 10 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-csvparse | 8 | 0 | 10 | 7 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 4 |
| b-fib | 2 | 0 | 10 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-floatloop | 2 | 0 | 10 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-intloop | 1 | 0 | 10 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-mapfilter | 5 | 0 | 10 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-matmul | 4 | 0 | 10 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-nbody | 5 | 0 | 10 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-quicksort | 6 | 0 | 10 | 0 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-sieve | 1 | 0 | 10 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| b-strconcat | 7 | 0 | 10 | 6 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 4 |
| b-strfind | 15 | 0 | 10 | 13 | 3 | 0 | 0 | 0 | 5 | 0 | 0 | 0 | 0 |
| b-vm | 11 | 0 | 10 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| l-date-fns | 774 | 127 | 10 | 32 | 18 | 34 | 25 | 0 | 13 | 11 | 7 | 14 | 11 |
| l-fflate | 1151 | 127 | 10 | 28 | 20 | 13 | 25 | 23 | 13 | 11 | 9 | 4 | 28 |
| l-fuse.js | 1274 | 127 | 10 | 28 | 21 | 28 | 0 | 22 | 13 | 11 | 9 | 13 | 15 |
| l-lru-cache | 961 | 0 | 10 | 26 | 18 | 26 | 25 | 19 | 13 | 11 | 11 | 0 | 19 |
| l-marked | 551 | 127 | 10 | 26 | 15 | 34 | 0 | 0 | 8 | 13 | 7 | 17 | 9 |
| l-noble-curves | 465 | 0 | 10 | 24 | 16 | 2 | 25 | 16 | 8 | 9 | 7 | 0 | 25 |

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
| l-date-fns | 937 | 128 | 27 | 46 | 56 | 10 | 0 |
| l-fflate | 1310 | 139 | 28 | 59 | 86 | 17 | 0 |
| l-fuse.js | 1474 | 129 | 1 | 36 | 99 | 19 | 0 |
| l-lru-cache | 1045 | 101 | 28 | 50 | 86 | 17 | 0 |
| l-marked | 742 | 95 | 0 | 17 | 38 | 7 | 0 |
| l-noble-curves | 530 | 78 | 27 | 35 | 44 | 8 | 0 |

Best wall time of the variants (ms, SIZE_TIME runs, interleaved):

| program | malloc | mallocS | gc0 | gc |
|---|---|---|---|---|
| b-alloc | 131.3 | 131.6 | 216.8 | 216.8 |
| b-arrayops | 169.0 | 168.0 | 270.1 | 272.8 |
| b-closures | 141.8 | 141.8 | 134.9 | 135.0 |
| b-csvparse | 141.2 | 138.5 | 155.3 | 154.2 |
| b-fib | 2.8 | 2.7 | 10.3 | 11.5 |
| b-floatloop | 305.8 | 306.2 | 313.7 | 313.9 |
| b-intloop | 124.4 | 124.4 | 119.5 | 119.4 |
| b-mapfilter | 29.5 | 29.6 | 65.0 | 68.3 |
| b-matmul | 126.8 | 126.4 | 149.8 | 151.2 |
| b-nbody | 252.8 | 252.3 | 244.7 | 244.3 |
| b-quicksort | 85.0 | 84.4 | 107.8 | 110.1 |
| b-sieve | 56.1 | 57.5 | 57.2 | 54.6 |
| b-strconcat | 250.8 | 250.8 | 189.2 | 189.6 |
| b-strfind | 171.5 | 171.8 | 129.1 | 128.1 |
| b-vm | 165.8 | 169.8 | 149.9 | 148.0 |
| l-date-fns | 1.1 | 1.2 | 1.2 | 1.3 |
| l-fflate | 177.9 | 177.2 | 203.2 | 203.5 |
| l-fuse.js | 1.7 | 1.9 | 2.0 | 1.9 |
| l-lru-cache | 0.7 | 0.6 | 0.8 | 0.8 |
| l-marked | 5.4 | 5.5 | 5.7 | 5.7 |
| l-noble-curves | 12.0 | 11.5 | 15.2 | 16.4 |
