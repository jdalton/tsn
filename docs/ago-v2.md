# AGO: an agent's facts about a typical run instead of a training build

Design goal: the user does not run a training build (PGO); an agent may write the facts a profile would give (AGO). The
measured value of those facts: gcc's own `-fprofile-generate/-use` on our C gives the library table a geometric mean of 0.828
and .text −30%. JIT engines get them by watching the program; we get them from a hint file.

**Principle: a hint is a guess, never a proof.** Every hint only picks which correct code is
emitted or where it goes. A wrong or stale hint makes the program slower or larger, never different.

Implementation: src/hints.rs (format, files, matching), src/hir_declpath.rs (declaration paths), src/heat.rs (the one
heat source and the switches), consumers listed below. Tools: tools/ago-profile.sh / .py (hints and the dynamic-point list from
a counting run), docs/ago-agent.md (writing hints by reading code).

## The file

TypeScript declaration syntax (an editor parses it; return types are ignored, write `void`). Functions are addressed by their
**declaration path**, never by a line; points inside a function by a line offset from the function's first line.

```ts
// tsn-hints v2
/** @source fnv64:9a3c0e5d1b7f2468 */            // FNV-1a 64 of the module's bytes when the hints were written
declare module "src/colorModels/rgb.ts" {        // path relative to the package root
  /** @hot @calls 1e6 */ function parseRgba(s: string): void;     // heat, entries per run, parameter kinds
  /** @cold */ function throwInvalid(msg): void;
  class Colord {
    /** @hot @loop +4 1e3 @unlikely +9 */ lighten(amount): void;   // a loop / a branch, lines after `lighten`'s first line
    /** @shape +2:13 Colord @target +5 clamp */ mix(c, w): void;   // the usual receiver class / the usual callee
    get rgba(): void;
    static parse(s): void;
    constructor(input);
  }
  namespace parseRgba { /** @cold */ function $0(): void; }      // inside parseRgba: its first unnamed function
}
```

Declaration paths (hir_declpath.rs): `f`; `C.m`, `C.static m`, `C.get x`, `C.set x`, `C.constructor`; `outer.inner` (a function
declared or bound inside `outer`); `obj.m` (a method of an object literal bound to `obj`); `$k` = the k-th unnamed function, class
or object literal (source order) among the unnamed scopes of its parent. A `const f = () => …` is `f`. In the file, `namespace X`
and `class X` both open segment `X` (a class body may list methods without `function`).

| tag | meaning | consumer |
|---|---|---|
| `@hot` / `@warm` / `@cold` | where the time goes / runs / does not run in a typical run (cold ≈ never or once) | heat.rs |
| `@calls <n>` | entries per run, order of magnitude (`1e6`); without an explicit heat: ≥ 1e4 hot, < 1 cold, else warm | heat.rs |
| `@loop +l[:c] <n>` | the loop at that line runs about n iterations per entry | (recorded; block heat) |
| `@likely +l[:c]` / `@unlikely +l[:c]` | the branch at that line is usually taken / not taken (error paths) | (recorded) |
| `@shape +l[:c] <Class>` | the access / call at that point usually sees an instance of Class (or `number`, `string`) | 2(c) |
| `@target +l[:c] <path>` | the call at that point usually calls that function | 2(c) |
| parameter types `x: number` | calls usually pass that primitive kind (number/boolean/string/undefined/null, unions) | predict.rs clones |

A line or tag the parser does not understand is a note (`TSN_V2_STATS=1` prints them with `v2 hint:`), never an error.

### Files and lookup (distribution)

1. Next to a module: `<module without .ts>.tsn-hints`, the module's own declarations (no `declare module`); a `@source` tag
   anywhere in it is the module's hash.
2. Per package: for each directory of `TSN_V2_HINTS` (colon-separated, searched in order), `<name>@<version>.tsn-hints` or
   `<name>@<version>/index.tsn-hints` (a scoped name's `/` written `__`). The package of a module is the nearest package.json
   with a name and a version; `declare module` paths are relative to its directory. Layout of a shared hint store:
   `<store>/<name>@<version>.tsn-hints`, one file per package version, carrying the hash of every module it names.

### Matching (stale hints)

A module whose bytes still hash to its `@source` (or has no `@source`) is matched **exactly**: by declaration path. A changed
module (hash differs) is matched **fuzzily**: by the last path segment and the parameter names, only when exactly one function
of the module has both; anything else is dropped (counted in `TSN_V2_STATS`: "matched by name only", "ignored"). Line offsets
inside a fuzzily matched function are kept (a changed body makes them point elsewhere: only speed).

## Heat (src/heat.rs): one source for every size / speed decision

`heat::func(d, static) → (Cold | Warm | Hot, Hint | Static)`: the hint first, else the static estimate (predict_hot.rs:
no loop may run it → cold, a loop calls it directly → hot, else warm). `heat::block(f, fheat, loop depth)` for blocks and calls.
`heat::c_attr(d)`: gcc's attribute. Consumers so far:

- **2(b) gcc** (`attr`): hinted hot functions `__attribute__((hot))` (gcc puts them in `.text.hot`, together), hinted cold ones
  `__attribute__((cold))` on the direct and the generic entry (gcc: optimized for size, placed in `.text.unlikely`, every path
  that calls them predicted not taken — that is the `__builtin_expect` of all the error paths that end in them). Module inits
  keep their own section.
- **2(a) the compiler's own decisions** (`heat`): the driver's per-function heat (driver.rs `heat`: emit_c_cold.rs's out-of-line
  fast paths — cold functions get every fast path out of line, hot ones the loop-callee set).
- **2(c) specialization** (`spec`): hinted parameter kinds → clone + entry check (predict.rs, as before).

Switches: `TSN_V2_AGO=<list>` (default `attr,expect,heat,spec`; `-attr` drops one; `off` none). With no hint file nothing changes.

## Tools

- `tools/ago-profile.sh <out> --libs [names]` (bench machine) / `tools/ago-profile.sh <out> <project> <tsconfig> <command…>`:
  one counting build (`TSN_V2_FN_COUNT=1` entry counts, `TSN_V2_ACC_COUNT=1` access census extended to generic arithmetic and
  parameters, `TSN_V2_DECLS` paths, `TSN_V2_OPT=-inline`), one training run (libraries: `TRAIN=small`, the benchmark with its
  loop bounds divided by 10), then tools/ago-profile.py writes `hints/<pkg>@<ver>.tsn-hints`, `points.tsv`, `summary.txt`.
- `tools/v2-libab.sh` with `HINTSB=<dir>` (and `AGOB=` for TSN_V2_AGO): the library table with hints on one side; prints the
  .text totals too.

## The dynamic-point list (`points.tsv`)

One row per point of the program that ran without a static fact: property reads / writes / method loads and calls answered by
an inline cache or the generic path (`access`, `call`), generic arithmetic / comparison / ToNumber / ToBoolean / ToString on
tagged values (`arith`), tagged parameters and `this` at function entry (`param`). Columns: estimated ns (executions × the cost of
what answered, tools/v2-acc.py's table), executions, dynamic executions, kind, op, key, `module:line:col`, the function's
declaration path, the receiver classes seen (`count*Class{keys}cap`), the call targets seen. `summary.txt`: per kind, the share
of executions that were dynamic. This is the agent's work list (one point ↔ one `@shape` / `@target` / parameter hint) and the
measure of how much dynamic execution is left.

## Runtime heat and runtime PGO

gcc PGO on the library table splits (tools/v2-libab.sh PGOB=rt|prog, PGOPART=1): profile of the runtime only 0.853 on 25
libraries where the full profile gives 0.816; of the program only 0.924. The runtime holds ~80% of PGO's gain, and it is our
code: trained once, shipped with the compiler, nothing for the user to do. Ways measured:

- **A. source marks** (tools/ago-rtheat.py from `FCNT=1` runtime entry counts): `TSN2_RCOLD` / `TSN2_RHOT` on the definitions
  (tsn2_linkage.h; -DTSN2_NO_RTHEAT off), or per program the never-entered runtime functions redeclared cold at the end of the
  C (`TAILB=`). Size only (.text −3% / −13%), speed ±1%: not pursued.
- **B. prebuilt PGO runtime unit** (`RTM=`): the program is one unit of a multi-unit program (-DTSN2_MULTI, as
  tools/v2-rt-obj.sh) linked with rt/tsn2_rt.c compiled once per runtime configuration (the program's `#define TSN2_<X> 1`
  lines) with -fprofile-use, -ffunction-sections, --gc-sections. -DTSN2_MULTI_INLINE in the program unit makes the runtime's
  TSN2_FN plain C99 inline definitions there (the program may inline them as in one file; rt.o keeps the external copy).
  Training: tools/v2-rtm-train.sh (tests/v2 with V2_RTPGO_GEN: tools/v2-rt-obj.sh builds the instrumented unit per
  configuration, every program adds to its profile), or `RTM=same GATE=1 GATEONLY=1 RTMKEEP=<name>` (the bench/ programs).
  The user's compile no longer includes the runtime (small programs ~13.5 s → ~1.2 s at -O2).
- **C. a shipped runtime profile in the one translation unit** (`RTPROF=`): only the runtime's functions instrumented, the
  profile merged across programs and used for every program (gcc matches the runtime's functions: they precede the program's
  in the unit). Works, but helps less than B.

### Runtime PGO as the default compile path (B)

`tsn run x.ts` / `tsn build x.ts -o exe` (src/driver.rs) and tools/v2-libbench.sh compile the generated C with
**tools/v2-rtpgo-cc.sh `<out.c> <exe> [gcc flags]`** — by hand: `tsn build tsconfig.json` (writes out.c), then that
script. It builds the program as one unit (-DTSN2_MULTI -DTSN2_MULTI_INLINE) and links the runtime unit compiled with the
shipped profile rt/prof/rt.gcda:

- **The profile** is one file for every runtime configuration (link sets), trained only on workloads outside the library
  table (bench/train, libtry benches): rt/prof/README.md says how it is made (per-program profiles, merged by
  tools/v2-gcda.py) and what happens when the runtime changes.
- **The runtime unit's flags**: `-O2 -fprofile-use -fprofile-correction -falign-functions=64`, no
  -fprofile-partial-training: the functions no training workload entered are compiled for size and are not aligned, the
  others are aligned to 64 (0.98 of the time with partial training, .text 1.024 of the one-file
  build's). `V2_RTBASE` replaces the flags after the profile's, `V2_RTOPT` adds.
- **The runtime unit is cached**: `$TSN_CACHE_DIR/rtpgo`, else `${XDG_CACHE_HOME:-~/.cache}/tsn/rtpgo` (the driver's cache;
  V2_RTCACHE overrides), one object per (runtime text, profile, gcc version, configuration). The first program of a
  configuration compiles it (the runtime at -O2 with the profile, about what one one-file build takes); after that a
  program's C compile no longer includes the runtime (0.62–0.76× of the one-file compile over the library table; a small
  program ~13 s → ~1 s).
- **Fallback to the one-file build** (exactly the build before: `gcc -O2 -I rt out.c $(tools/v2-libs.sh out.c) -lm`): gcc
  is not the release that wrote the profile (14.2: gcc reads only its own release's profiles), `V2_RTPGO=0`, a diagnostic
  configuration (TSN2_VERIFY, counting builds), TSN_V2_STACKS=full, or gcc flags that change the whole program's code
  generation (`-m…`, `-fsanitize…`, `-flto`, `-pg`, `-O0`).
- **Split builds** (`TSN_V2_SPLIT`: large applications such as `pi` or a production Node.js daemon) keep their Makefile; `make RTGEN=1` builds the runtime unit instrumented, `make
  RTPROF=<file.gcda>` with a profile, `RTPART=` without -fprofile-partial-training (`tools/pi/v2-rtpgo-pi.sh`;
  `rt/prof/split.gcda` is the profile trained on split workloads, not used by default).
- **The training set may not load a table library**: tools/v2-rtprof.sh refuses a set in which a workload's program holds a
  file of one (rt/prof/README.md).
- Measuring variants (profile, flags) in one table against the one-file build: tools/v2-rtvar.sh.

Two things the training needs (found 12-09): the runtime's naked functions must not be instrumented
(`no_profile_instrument_function`: -fprofile-generate put its entry calls before the pcall trampoline's register saves, the
slow paths then ran on clobbered arguments), and the runtime unit must be compiled under the same file and output names in
training and in use (gcc's id of a static function includes both; external functions are found by name).

### Runtime heat marks: the release path's one-file fallback (rt/tsn2_rtheat.h)

rt/tsn2_rtheat.h (included at the end of rt/tsn2_node.h) holds the shipped profile's verdict on each runtime function, as
attributes on redeclarations under the link-set conditions that define them. **Only with -DTSN2_RTHEAT**: it is derived from the
training, so the strict build without a profile (`V2_RTPGO=0`, the contract column) leaves it out; tools/v2-rtpgo-cc.sh
sets it when the release path falls back to one file. Then the functions some training workload entered are aligned to 64 bytes
(0.990 of the time over the library table, .text +1.5%). `TSN2_RTH_COLD=1|2` adds `cold` / a
separate section on the never-entered ones (not worth it: 1.004 / 0.992), `TSN2_RTH_ALIGN=<n>`, `TSN2_RTH_HOTATTR=1`. Off in
multi-unit builds and diagnostic configurations. Regenerate after every retraining of rt/prof/rt.gcda:
`TSN_BENCH_MACHINE=<m> tools/v2-rtheat.sh` (gcc 14.2 on the machine; ~2 min).
