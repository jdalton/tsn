Stripped executable size (KB). go = `go build` + strip.

| program | C KB | mallocS | noicf=-ffunction-sections+-fdata-sections+-fno-asynchronous-unwind-tables+-Wl,--gc-sections+-fno-ipa-icf | gc | gc=-mllvm+-enable-merge-functions | go |
|---|---|---|---|---|---|---|
| l-date-fns | 1354 | 1121 | 1125 | 1130 | 1130 | — |
| l-fflate | 2310 | 1478 | 1490 | 1225 | 1225 | — |
| l-minimatch | 431 | 550 | 550 | 661 | 661 | — |
| l-minisearch | 374 | 571 | 575 | 670 | 670 | — |
| l-superstruct | 1116 | 1005 | 1025 | 970 | 970 | — |
| l-valibot | 1971 | 3626 | 3702 | 3416 | 3416 | — |
| mini-agent | 2913 | 3764 | 3768 | 3505 | 3505 | 6898 |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | generated (out.c) | other(no debug info) | libregexp | rust:rustls | rt/tsn_str.h | rt/tsn_json.h | rust:brotli_decompressor | other:p256-nistz-table.h | rt/tsn_rt.h | rt/tsn_tznames.h | rust:core | rt/tsn_map.h | rest |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| l-date-fns | 675 | 1 | 127 | 0 | 34 | 33 | 0 | 0 | 23 | 25 | 0 | 11 | 54 |
| l-fflate | 1032 | 1 | 127 | 0 | 30 | 13 | 0 | 0 | 26 | 25 | 0 | 11 | 86 |
| l-minimatch | 280 | 1 | 127 | 0 | 29 | 14 | 0 | 0 | 16 | 0 | 0 | 13 | 53 |
| l-minisearch | 284 | 1 | 127 | 0 | 14 | 28 | 0 | 0 | 21 | 0 | 0 | 12 | 55 |
| l-superstruct | 595 | 0 | 127 | 0 | 22 | 36 | 0 | 0 | 17 | 25 | 0 | 14 | 47 |
| l-valibot | 1335 | 2059 | 127 | 0 | 28 | 35 | 0 | 0 | 17 | 25 | 5 | 17 | 121 |
| mini-agent | 1145 | 119 | 126 | 205 | 34 | 22 | 174 | 148 | 24 | 25 | 90 | 11 | 912 |

ELF sections of the malloc build (KB):

| program | .text | .rodata | .data | .data.rel.ro | .eh_frame | .eh_frame_hdr | .gcc_except_table |
|---|---|---|---|---|---|---|---|
