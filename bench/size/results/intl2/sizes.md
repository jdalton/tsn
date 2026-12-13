Stripped executable size (KB). go = `go build` + strip.

| program | C KB | malloc | mallocS | go | bun --compile | node + script |
|---|---|---|---|---|---|---|
| b-intloop | 2 | 26 | 26 | 1476 | — | — |
| intl-collate | 39 | 1302 | 1290 | — | — | — |
| intl-locale | 29 | 243 | 227 | — | — | — |
| intl-num | 34 | 127 | 111 | — | — | — |
| intl-seg | 17 | 2463 | 2379 | — | — | — |
| intl-seg-en | 17 | 419 | 335 | — | — | — |
| intl-seg-en,zh | 17 | 1839 | 1759 | — | — | — |

Breakdown of the malloc build (KB of symbols by source file; nm -l on a -g build):

| program | other(no debug info) | libregexp | generated (out.c) | rt/tsn_segment_tables.h | rust:core | rt/tsn_dtoa.h | rt/tsn_str.h | rust:icu_normalizer | rust:tsn_icu | rt/tsn_rt.h | rust:icu_collator | rust:icu_locale_core | rest |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| b-intloop | 0 | 0 | 1 | 0 | 0 | 10 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| intl-collate | 12 | 0 | 69 | 0 | 35 | 0 | 3 | 5 | 0 | 2 | 31 | 7 | 25 |
| intl-locale | 28 | 0 | 19 | 0 | 14 | 10 | 13 | 0 | 0 | 12 | 0 | 12 | 18 |
| intl-num | 7 | 0 | 15 | 0 | 0 | 10 | 7 | 0 | 0 | 12 | 0 | 7 | 36 |
| intl-seg | 2059 | 131 | 15 | 26 | 5 | 10 | 7 | 11 | 12 | 1 | 0 | 0 | 21 |
| intl-seg-en | 15 | 131 | 15 | 26 | 5 | 10 | 7 | 11 | 12 | 1 | 0 | 0 | 21 |
| intl-seg-en,zh | 1435 | 131 | 15 | 26 | 5 | 10 | 7 | 11 | 12 | 1 | 0 | 0 | 21 |

ELF sections of the malloc build (KB):

| program | .text | .rodata | .data | .data.rel.ro | .eh_frame | .eh_frame_hdr | .gcc_except_table |
|---|---|---|---|---|---|---|---|
| b-intloop | 4 | 10 | 0 | 0 | 0 | 0 | 0 |
| intl-collate | 191 | 1065 | 0 | 16 | 9 | 1 | 0 |
| intl-locale | 117 | 98 | 0 | 2 | 7 | 1 | 0 |
| intl-num | 75 | 30 | 1 | 2 | 4 | 1 | 0 |
| intl-seg | 167 | 2253 | 0 | 11 | 11 | 2 | 0 |
| intl-seg-en | 167 | 209 | 0 | 11 | 11 | 2 | 0 |
| intl-seg-en,zh | 167 | 1630 | 0 | 11 | 11 | 2 | 0 |
