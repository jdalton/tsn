# sieve (Sieve of Eratosthenes over 15 million booleans)

Data: `results.txt` (the gap is only 6 ms; the last round used 15 runs taking the minimum; the numbers below are from that round, within ≤1.5 ms of the 7-run round).
`bin_gc_wperf` / `bin_clang_wperf`: `../cc-gc.sh out_wperf.c bin_gc_wperf <w-perf's rt>` (`NOGC=1` for the malloc version).

Baseline: w-perf 38.6 | master 44.0 | Go 32.7 | Node 377.7. Gap 5.9 ms.

Hot spots (perf by source line): inner `comp[j] = true` (line 35) 48%; outer `if (!comp[i])` (line 28, nullable three-state read) 12%;
inner loop head 11%; the 15 million pushes (lines 18–19) 12%.

| Category | ms after removal | Share of gap | Typical line in generated C | Go / ideal |
|---|---|---|---|---|
| a numeric representation: count/spot increment saturating at 2^53 | 35.1 | 59% | `v_count += (v_count < 9007199254740992LL)` | `count++` |
| b+h: outer read with three-state and bounds check removed | 33.4 | 88% | see next row | `if !comp[i]` (Go checks bounds) |
| h nullable: `!comp[i]` read as a "possibly undefined" three-state (still bounds-checked) | 35.1 | 59% | `bool *ip4 = tsn_arr_opt_i(v_comp, v_i, 1); ip4 ? (uint8_t)*ip4 : 2; !tsn_nil_bool(to_) && to_ == 1` | `!comp[i]` |
| c element representation | — | 0 (bool is one byte, same as Go) | | |
| c array header indirection layer: the inner write loop reloads `aa5->data` every iteration | 37.6 | 17% | `*(bool *)((char *)&((bool *)aa5->data)[ak5]) = av5;` | `comp[j] = true` (ptr in register) |
| d / e / g | — | 0 | | |
| f allocation: 15 million pushes (doubling realloc) vs Go `make([]bool, N)` | 34.1 | 76% | `TSN_PUSH(v_comp, bool, false);` | `make([]bool, N)` (one zeroing allocation) |
| f garbage collector: clang malloc version → Whippet version | 34.1 → 41.7 | attaching the GC adds 7.6 ms (129% of the gap, not in the gcc baseline) | | |
| i remove -fno-strict-aliasing | 38.0 | 10% | (under strict aliasing gcc can hoist data out of the inner loop) | |
| everything removed (a+b+h+c′+f) | 31.0 | 129% (1.7 ms faster than Go) | | |
| ideal C (direct translation of main.go, with / without bounds check) | 31.1 / 30.7 | | | |

The individual sum (59+88+17+76 = 240%) is far larger than the 129% of "everything removed": these items are **not additive** — a and h change code near the
same outer branch, and removing either one alone makes gcc choose a different branch layout, so the effects overlap. The percentages in the table only say "how
much removing this one item alone saves". Remaining: after removing everything it's faster than Go; ideal C is also 1.6 ms faster than Go — no remaining gap, gcc
has a slight edge over the Go compiler here.
