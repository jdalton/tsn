# Writing AGO hints (for an agent)

You give the compiler facts about a typical run of a program, in a hint file (format: docs/ago-v2.md). The user does not run
anything for you. A wrong hint costs speed or size, never correctness, so prefer a hint you are fairly sure of over none — but
a hot hint on code that does not run makes the program larger, and a cold hint on code that does run makes it slower.

## 1. With a workload you can run (preferred)

Any input that exercises the code the way the user will: the package's own tests, an example, a smaller copy of a benchmark.
It need not be the user's input; it must not be a corner case (a test suite of error paths only teaches the wrong heat).

```
tools/ago-profile.sh <out> <project dir> <tsconfig> <command that runs $TSN_PROG ...>      # any project
TSN_BENCH_MACHINE=<m> tools/ago-profile.sh <out> --libs <lib>...                          # bench/compare libraries
```

Then read `<out>/summary.txt` and the top of `<out>/points.tsv`, and check `<out>/hints/*.tsn-hints`:

- Every `@hot` function should be one you can explain (a parser's per-character loop body, a hash round, a comparator). Drop
  `@hot` on a function that is hot only because the workload is odd.
- `@cold` = never entered by the workload. Keep it on error, validation, initialization and rarely used API paths; drop it on
  a branch of the API the workload happened not to use but users will (a sibling of a hot function: `parseHsl` when the
  workload only parsed `rgb(...)` — make those `@warm` by deleting the tag).
- `@shape` / `@target` come from the hottest dynamic points (≥ 90% one class / target). They are the work list for 2(c).

Build with the hints: `TSN_V2_HINTS=<out>/hints tsn build ...`. `TSN_V2_STATS=1` prints `v2 hints: … hot / … cold functions,
… matched by name only, … ignored` and every note.

## 2. Without a workload: read the code

Order of work: entry → main loop → what the loop calls → everything else.

**Hot** (`@hot`):
- The body of the program's or library's main loop and the functions it calls per item: tokenizer / lexer state functions,
  `next()`/`peek()`, per-element visitors, comparators handed to `sort`, hash / cipher rounds, `get`/`set` of a cache or map
  class, the methods a benchmark-style loop calls.
- Small accessors and helpers (≤ 10 lines) called from those.
- Not: a function that contains a loop but is called once (the loop's body functions are hot, it is warm).

**Cold** (`@cold`):
- Functions that only build and throw errors (`throw new TypeError(...)`, `fail`, `invalid`, `assert*` failure branches),
  that format messages, warnings or debug output, that handle deprecated options.
- Setup run once: option normalization, `configure`, `init`, registration of plugins / languages / locales (highlight.js
  `registerLanguage`), building lookup tables, `static` initializers, module top level without loops.
- Fallbacks for environments the program does not run in (`typeof window !== "undefined"` paths, polyfills, browser-only APIs).
- Rare API surface: `toJSON`, `inspect`, `[Symbol.for('nodejs.util.inspect.custom')]`, `clone` / `dispose` / `reset` when the
  usual use does not call them.

**Warm** (no tag): everything else. When unsure, write nothing.

**Points inside a hot function** (line offsets from the function's first line):
- `@unlikely +l`: an `if` whose body throws, returns an error value, or logs; `@likely +l` for the fast path of a
  `if (cache hit)` style check you are sure of.
- `@loop +l n`: a loop over the input (n = typical input size: characters of a line, elements of a batch).
- `@shape +l:c Class`: `x.prop` where `x` is in practice always an instance of `Class` (a parser's `this.state`, a token
  object made by one constructor).
- `@target +l:c path`: a call through a variable / property that in practice always calls one function (a strategy object
  set once at construction, a `this.handler` assigned in the constructor).
- Parameter kinds: `function f(x: number)` when a wide-typed parameter (`any`, `unknown`, a union) is in practice a number.

## 3. Check

- `TSN_V2_STATS=1`: every hint must resolve (`ignored` = 0). A hint naming nothing is dropped silently otherwise.
- Measure: `HINTSB=<hints dir> tools/v2-libab.sh <lib>` (A without, B with) — time and `.text`. Keep a hint only if the
  program gets faster or smaller; `@hot` on many functions makes code larger.
- Store the file as `<store>/<name>@<version>.tsn-hints` with the `@source` hashes of the modules it names (tools/ago-profile.py
  writes them); a later version of the package gets new hints (old ones are matched by name and parameters, then dropped).
