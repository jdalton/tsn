Stripped executable size (KB). go = `go build` + strip.

| program | C KB | mallocS | relr=-ffunction-sections+-fdata-sections+-fno-asynchronous-unwind-tables+-Wl,--gc-sections+-Wl,-z,pack-relative-relocs | nopie=-ffunction-sections+-fdata-sections+-fno-asynchronous-unwind-tables+-Wl,--gc-sections+-no-pie | go | bun --compile | node + script |
|---|---|---|---|---|---|---|---|
| hello | 0 | 14 | 14 | 14 | 1476 | 106566 | 121902 |
| l-date-fns | 1445 | 1213 | 1130 | 1129 | — | — | — |
| l-fflate | 2359 | 1590 | 1474 | 1474 | — | — | — |
| l-minimatch | 455 | 566 | 555 | 554 | — | — | — |
| l-minisearch | 387 | 575 | 563 | 559 | — | — | — |
| l-ms | 41 | 234 | 226 | 226 | — | — | — |
| l-valibot | 1981 | 3634 | 3550 | 3550 | — | — | — |
| mini-agent | 2970 | 3848 | 3656 | 3652 | 6898 | 106582 | 121924 |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | generated (out.c) | other(no debug info) | libregexp | rust:rustls | rust:brotli_decompressor | rt/tsn_str.h | rt/tsn_json.h | other:p256-nistz-table.h | rt/tsn_rt.h | rust:core | rt/tsn_tznames.h | rt/tsn_str_tables.h | rest |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| hello | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| l-date-fns | 774 | 1 | 127 | 0 | 0 | 32 | 34 | 0 | 18 | 0 | 25 | 13 | 52 |
| l-fflate | 1151 | 1 | 127 | 0 | 0 | 28 | 13 | 0 | 20 | 0 | 25 | 13 | 86 |
| l-minimatch | 301 | 1 | 127 | 0 | 0 | 27 | 14 | 0 | 15 | 0 | 0 | 13 | 53 |
| l-minisearch | 291 | 1 | 127 | 0 | 0 | 12 | 28 | 0 | 21 | 0 | 0 | 8 | 60 |
| l-ms | 43 | 0 | 130 | 0 | 0 | 6 | 15 | 0 | 10 | 0 | 0 | 8 | 17 |
| l-valibot | 1344 | 2059 | 127 | 0 | 0 | 26 | 35 | 0 | 17 | 5 | 25 | 13 | 124 |
| mini-agent | 1233 | 152 | 126 | 284 | 174 | 32 | 22 | 148 | 18 | 94 | 25 | 13 | 913 |

ELF sections of the malloc build (KB):

| program | .text | .rodata | .data | .data.rel.ro | .eh_frame | .eh_frame_hdr | .gcc_except_table |
|---|---|---|---|---|---|---|---|
