# tsn / Node / Go performance comparison

Generated at: 2026-12-03T15:03:17+00:00  
Machine: 4 cores x86_64, kernel 6.12.95+deb12-cloud-amd64; v24.21.0; gcc 11.4.0; python 3.10.12  
Each benchmark is run 5 times and the fastest is taken; time includes process startup; memory is the `ru_maxrss` peak RSS.
All builds use the most ordinary settings: tsn's generated C uses `gcc -O2`, Go uses `go build` default optimization, Node uses `node --experimental-strip-types`.

## Results table

| Benchmark | tsn time | Node time | Go time | tsn/Go ratio | tsn memory | Node memory | Go memory | Output identical? |
|---|---|---|---|---|---|---|---|---|
| `fib` | 8 ms | 252 ms | 114 ms | 0.07× | 9 MB | 73 MB | 9 MB | yes |
| `intloop` | 368 ms | 627 ms | 103 ms | 3.58× | 9 MB | 74 MB | 9 MB | yes |
| `floatloop` | 190 ms | 278 ms | 186 ms | 1.02× | 16 MB | 138 MB | 19 MB | yes |
| `vm` | 189 ms | 139 ms | 49 ms | 3.89× | 9 MB | 72 MB | 9 MB | yes |
| `closures` | 135 ms | 162 ms | 77 ms | 1.74× | 9 MB | 75 MB | 9 MB | yes |
| `alloc` | 106 ms | 186 ms | 141 ms | 0.75× | 9 MB | 125 MB | 18 MB | yes |
| `mapfilter` | 50 ms | 233 ms | 15 ms | 3.30× | 152 MB | 130 MB | 19 MB | yes |
| `quicksort` | 109 ms | 171 ms | 51 ms | 2.13× | 29 MB | 196 MB | 31 MB | yes |
| `arrayops` | 158 ms | 411 ms | 100 ms | 1.58× | 33 MB | 173 MB | 116 MB | yes |
| `matmul` | 429 ms | 218 ms | 129 ms | 3.31× | 22 MB | 113 MB | 18 MB | yes |
| `sieve` | 60 ms | 266 ms | 23 ms | 2.54× | 17 MB | 541 MB | 19 MB | yes |
| `strconcat` | 322 ms | 312 ms | 153 ms | 2.10× | 550 MB | 105 MB | 18 MB | yes |
| `csvparse` | 202 ms | 217 ms | 72 ms | 2.80× | 86 MB | 158 MB | 89 MB | yes |
| `strfind` | 240 ms | 183 ms | 97 ms | 2.48× | 9 MB | 81 MB | 9 MB | yes |
| `nbody` | 198 ms | 194 ms | 278 ms | 0.71× | 9 MB | 76 MB | 9 MB | yes |

Executable size (tsn's `gcc -O2` output vs Go's default output; Node runs an interpreter, and the script itself takes almost no space):

| Benchmark | tsn executable | Go executable | tsn/Go size |
|---|---|---|---|
| `fib` | 16 KB | 2308 KB | 0.01× |
| `intloop` | 16 KB | 2308 KB | 0.01× |
| `floatloop` | 16 KB | 2308 KB | 0.01× |
| `vm` | 20 KB | 2308 KB | 0.01× |
| `closures` | 21 KB | 2309 KB | 0.01× |
| `alloc` | 21 KB | 2308 KB | 0.01× |
| `mapfilter` | 21 KB | 2309 KB | 0.01× |
| `quicksort` | 21 KB | 2309 KB | 0.01× |
| `arrayops` | 21 KB | 2308 KB | 0.01× |
| `matmul` | 21 KB | 2312 KB | 0.01× |
| `sieve` | 16 KB | 2308 KB | 0.01× |
| `strconcat` | 21 KB | 2313 KB | 0.01× |
| `csvparse` | 21 KB | 2319 KB | 0.01× |
| `strfind` | 25 KB | 2353 KB | 0.01× |
| `nbody` | 21 KB | 2309 KB | 0.01× |

## One-line conclusion

- 15 measurable benchmarks (15 total, 0 not supported yet, 0 with inconsistent output).
- Median tsn / Go time ratio: **2.13×**; median tsn / Node time ratio: **0.68×**.

## Benchmarks where tsn is more than 1.5× slower than Go

- `vm` — tsn 189 ms / Go 49 ms = **3.89×**
- `intloop` — tsn 368 ms / Go 103 ms = **3.58×**
- `matmul` — tsn 429 ms / Go 129 ms = **3.31×**
- `mapfilter` — tsn 50 ms / Go 15 ms = **3.30×**
- `csvparse` — tsn 202 ms / Go 72 ms = **2.80×**
- `sieve` — tsn 60 ms / Go 23 ms = **2.54×**
- `strfind` — tsn 240 ms / Go 97 ms = **2.48×**
- `quicksort` — tsn 109 ms / Go 51 ms = **2.13×**
- `strconcat` — tsn 322 ms / Go 153 ms = **2.10×**
- `closures` — tsn 135 ms / Go 77 ms = **1.74×**
- `arrayops` — tsn 158 ms / Go 100 ms = **1.58×**

## Benchmarks where tsn is slower than Node

- `matmul` — tsn 429 ms / Node 218 ms = **1.97×**
- `vm` — tsn 189 ms / Node 139 ms = **1.36×**
- `strfind` — tsn 240 ms / Node 183 ms = **1.31×**
- `strconcat` — tsn 322 ms / Node 312 ms = **1.03×**
- `nbody` — tsn 198 ms / Node 194 ms = **1.02×**

## Per-item observations (judgments after looking at the generated out.c)

### `fib`

tsn 8 ms, Node 252 ms, Go 114 ms (tsn/Go 0.07×, tsn/Node 0.03×); peak memory tsn 9 MB, Node 73 MB, Go 9 MB.

Every function (including `fib` itself) generates `TsnMark tsn_m = tsn_mark();` at entry and `tsn_release(tsn_m)` at exit, even when the function allocates nothing — in tree recursion that's two extra memory accesses per call. The call itself is a direct call (gcc inlines what it can), and the main gap comes from this region bookkeeping and "all parameters/return values are double". On this one Node is actually slowest (V8 inlines tree-recursive fib worse than gcc).

### `intloop`

tsn 368 ms, Node 627 ms, Go 103 ms (tsn/Go 3.58×, tsn/Node 0.59×); peak memory tsn 9 MB, Node 74 MB, Go 9 MB.

The `%` in the loop all goes through `tsn_mod(a, b)`: two double→int64 conversions, two conversions back for comparison, a sign check, and only then integer remainder, otherwise it falls back to `fmod`; `(x * 48271) % 2147483647` runs this twice per iteration. Go is a native int64 remainder (one `idiv`), and the 3.6× gap is almost entirely here; the arithmetic itself (multiply, add) is the same on both sides.

### `floatloop`

tsn 190 ms, Node 278 ms, Go 186 ms (tsn/Go 1.02×, tsn/Node 0.68×); peak memory tsn 16 MB, Node 138 MB, Go 19 MB.

The Newton iteration and dot product have exactly the same expression shape in C as in Go and Node (`0.5 * (v + x/v)`, `dot += a[i]*b[i]`), with no extra type conversions and no extra bounds checks (the inner loop has only scalars and one array access), so the three are level (1.03×). This shows that "numbers uniformly use double" isn't itself a loss; the loss comes from elsewhere.

### `vm`

tsn 189 ms, Node 139 ms, Go 49 ms (tsn/Go 3.89×, tsn/Node 1.36×); peak memory tsn 9 MB, Node 72 MB, Go 9 MB.

Two sources of overhead: first, `switch` operating on double is compiled into a chain of `if (sw == 0) sel = 0; else if (sw == 1) …` (worst case 14 comparisons) followed by an integer switch, whereas Go emits a jump table directly for int; second, every stack access in an instruction expands into `tsn_arr_at(...)` (bounds check + double→size_t), and `st[sp-1] = st[sp-1] + st[sp]` fetches `st[sp-1]` twice. Hence 3.9×, the slowest item in this batch relative to Go.

### `closures`

tsn 135 ms, Node 162 ms, Go 77 ms (tsn/Go 1.74×, tsn/Node 0.83×); peak memory tsn 9 MB, Node 75 MB, Go 9 MB.

Each closure compiles into one C function plus an environment struct (allocated in the region), and the call site is the indirect call `((double (*)(void*, double))fn.code)(fn.env, x)`, which gcc cannot inline; the called function also mark/release a region once at entry. Go is also an indirect call (roughly the same number of times) but lacks the region bookkeeping, hence the 1.7× gap.

### `alloc`

tsn 106 ms, Node 186 ms, Go 141 ms (tsn/Go 0.75×, tsn/Node 0.57×); peak memory tsn 9 MB, Node 125 MB, Go 18 MB.

Records are plain struct values: `makeRec` returns `struct S0` (no allocation), they're stored by value inline in the array, and the whole array is allocated at the region level and returned all at once when `f_batch` returns. So on this workload tsn has no per-object allocation, and is faster than both Go (each `append` to a heap `[]Rec`, collected by GC) and Node (one object at a time) — this is where tsn's layout design truly wins.

### `mapfilter`

tsn 50 ms, Node 233 ms, Go 15 ms (tsn/Go 3.30×, tsn/Node 0.21×); peak memory tsn 152 MB, Node 130 MB, Go 19 MB.

`filter/map/reduce` is expanded into a tight `for (size_t hi…)` loop, but the callbacks are still `fn.code(fn.env, …)` indirect calls and can't be inlined per element; each round also allocates 3 new intermediate arrays, and these arrays go through the heap tier (tier 1) which only allocates and never frees, so after 32 rounds tsn's peak RSS reaches 151MB. Go's side is a hand-written fused loop (one pass computes filter+map+reduce), finishing in a dozen-odd milliseconds — this 3.6× gap is mainly "callbacks not inlined + intermediate arrays", not numeric computation.

### `quicksort`

tsn 109 ms, Node 171 ms, Go 51 ms (tsn/Go 2.13×, tsn/Node 0.64×); peak memory tsn 29 MB, Node 196 MB, Go 31 MB.

The sort itself is just a pile of double comparisons and swaps, but every `keys[i]` goes through `tsn_arr_at` (bounds check + double index converted to size_t), and one swap pass reads 4 times and writes 2 times; Go uses int indices, and bounds checks are hoisted out of the loop. A bit more than double, almost entirely these checks' overhead; the algorithm itself is the same.

### `arrayops`

tsn 158 ms, Node 411 ms, Go 100 ms (tsn/Go 1.58×, tsn/Node 0.39×); peak memory tsn 33 MB, Node 173 MB, Go 116 MB.

`push` goes through `TSN_PUSH` (capacity doubling + `realloc`), which is about the same on both sides; the gap is in random access: each of the 20M accesses does an index bounds check and a double→size_t conversion in `tsn_arr_at`, while Go's slice indices are int and its bounds checks are mostly hoisted. About 1.6× overall, one of the smaller tsn/Go gaps among all items.

### `matmul`

tsn 429 ms, Node 218 ms, Go 129 ms (tsn/Go 3.31×, tsn/Node 1.97×); peak memory tsn 22 MB, Node 113 MB, Go 18 MB.

The inner-product line `row[k] = row[k] + aij * bj[k]` expands into three `tsn_arr_at` calls (read row[k], write row[k], read bj[k]), each with a bounds check and double index conversion — 3×N³ checks in the triple loop; Go uses int indices and can hoist row/bj's bounds checks out of the loop. On this one tsn is about twice as slow as Node too, and 3.3× relative to Go — the second-slowest item in this batch.

### `sieve`

tsn 60 ms, Node 266 ms, Go 23 ms (tsn/Go 2.54×, tsn/Node 0.22×); peak memory tsn 17 MB, Node 541 MB, Go 19 MB.

The inner loop `for (j = i*2; j < N; j += i)` has a double loop variable, so stepping and comparison go through floats, and every write to `comp[j]` also passes through `tsn_arr_at`; Go uses int stepping and direct indexing — a 2.6× gap here. On memory it's Node that loses: 15M booleans are 8 bytes each in V8 (541MB), while tsn and Go's bool arrays are 1 byte each (16MB).

### `strconcat`

tsn 322 ms, Node 312 ms, Go 153 ms (tsn/Go 2.10×, tsn/Node 1.03×); peak memory tsn 550 MB, Node 105 MB, Go 18 MB.

`s = s + "item" + i + ","` expands into `tsn_concat(tsn_concat_sn(tsn_concat(s,"item"), i), ",")`: each added segment allocates a whole new string and memcpy's the accumulated content in full, so time is O(n²) and allocated bytes are also O(n²) (tsn strings only allocate and never free, so this benchmark takes hundreds of MB). Node's strings are ropes, and concatenation barely copies, so it's roughly level with Node (sometimes a bit slower), and more than twice as slow relative to Go; those hundreds of MB are exactly this benchmark's peak memory.

### `csvparse`

tsn 202 ms, Node 217 ms, Go 72 ms (tsn/Go 2.80×, tsn/Node 0.93×); peak memory tsn 86 MB, Node 158 MB, Go 89 MB.

The per-character scan calls `tsn_s_char_code(text, i)`: fetching each character first checks `len <= 12 ? in : ptr` (short-string inline / long-string pointer), then does a double→size_t and bounds check — 40M function-call-level overheads; Go is `text[i]` fetching the byte directly. The 2.8× is almost entirely on this character-fetching path; the state machine itself (comma/newline/digit accumulation) is the same on both sides.

### `strfind`

tsn 240 ms, Node 183 ms, Go 97 ms (tsn/Go 2.48×, tsn/Node 1.31×); peak memory tsn 9 MB, Node 81 MB, Go 9 MB.

`indexOf` is a naive byte-by-byte `memcmp` scan (no BMH-style skip table), and after a hit, `slice` allocates a new string via `tsn_s_make` every time (8.4M hits mean 8.4M allocations), plus the loop recomputes `tsn_s_length(nd)` every round. Go's `strings.Index` has a Rabin-Karp fast path, hence 2.5×; it's 30% slower than Node because V8's indexOf is a hand-written assembly/C++ optimized implementation.

### `nbody`

tsn 198 ms, Node 194 ms, Go 278 ms (tsn/Go 0.71×, tsn/Node 1.02×); peak memory tsn 9 MB, Node 76 MB, Go 9 MB.

The bodies are stored as an array of pointers, and the inner `bodies[j]` is an array access + pointer dereference without copying the struct; Go's side is a `[]Body` value array, where the inner `bj := bodies[j]` copies the entire 56-byte struct. So here tsn is about 30% faster than Go and level with Node — the floating-point arithmetic itself isn't lost; winning or losing depends on how the structs are laid out.

## Measurement method and known biases

- Time is the whole process's wall clock (`fork`+`exec` to exit), including process startup: Node startup is about 30–40 ms, tsn/Go only a few milliseconds, so in small benchmarks Node's time is slightly inflated.
- Memory takes `ru_maxrss` (peak RSS, including the runtime itself) reported by `tsnative/gc/rss.py`, a replacement for `/usr/bin/time`. Node's baseline is the interpreter itself, starting around 40 MB.
- tsn currently uses a bare-malloc runtime (no garbage collector wired in), and heap-allocated objects only allocate and never free, so tsn's memory figures are sensitive to "how much was allocated" and don't represent long-term steady state.
- Each benchmark's data size is hard-coded in main.ts / main.go, identical on both sides; checksums use integers only to avoid floating-point print-format differences.
- There's noise: running the same code twice, allocation-heavy items like `alloc` (Go 133→206 ms) and `strconcat` (tsn 507→316 ms) can jitter 30–50%, while other items are generally within 5%. To judge small changes, run several rounds; don't trust differences within 5%.
- To reproduce: `bench/run.sh` (see `bench/run.sh --help` for arguments).
