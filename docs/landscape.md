# Landscape: systems similar to tsn — what to take, what to avoid

2026-12-06. A survey of ahead-of-time (AOT) compilers for JS/TS, typed-language AOT compilers and Node-compatible runtimes, read against tsn's goals and principles ([README.md](../README.md), [architecture-v2.md](architecture-v2.md), [design-v2-ir.md](design-v2-ir.md)). Every claim links to a source. "Unverified" marks a figure we found only second-hand or could not check. Version numbers and dates are as of December 2026.

## 1. Summary

- **tsn is no longer alone.** Three active projects now compile whole TypeScript/JS programs, npm packages included, to native code:
  - **Bun's experimental `bun compile`** (Nov 2026): whole-program type facts, no JIT, JavaScriptCore runtime. It is the closest relative and the best-documented design.
  - **Vercel's scriptc** (Jul 2026): uses the TS checker, a typed IR and LLVM.
  - **Perry**: SWC parser and LLVM, with no type checker.

  **Porffor** now emits C. **Static Hermes** compiles typed Flow/TS to C, but only by changing the language's semantics.
- **Treat declared types as speculation, not as proof.** Every system that keeps JS semantics and still uses types does one of two things:
  - checks values where they enter a typed location (Bun AOT, scriptc's "checked-dynamic" slots, Static Hermes casts from `any`);
  - or changes the semantics so the types become sound (Static Hermes typed mode, AssemblyScript, Static TypeScript).

  tsn takes "types decide memory" further than any of them that also promises Node-identical behaviour. This is the main tension with our design (§5.1).
- **The performance shape everyone converges on:**
  - unboxed numbers, chosen per storage location;
  - fixed-offset object fields;
  - direct calls where the callee is known, a short guarded cascade or table dispatch otherwise;
  - on a failed speculation, a jump to **another compiled version** of the code, never deoptimisation to an interpreter.

  tsn's perf model (I32/Int/F64 per storage class, with an F64 copy of the function as fallback) is on that path. Bun AOT's "restart the loop iteration in a second loop version" is a finer-grained variant worth copying.
- **Systems that measure Node compatibility use Node's own test suite**, not test262:
  - Deno vendors `test/` unmodified, with an allowlist (76% pass).
  - Bun ported thousands of test files (3,743 passing).

  Both **port Node's own `lib/*.js`** rather than writing the modules themselves. tsn writes most of `lib/node` itself, which contradicts our own "port mature implementations" principle (§5.3).
- **Subset languages have no route to npm compatibility:** AssemblyScript, Static TypeScript, MicroTS, ts2c and Static Hermes's typed mode. **Refcounting** was abandoned by AssemblyScript, Static TypeScript and Kotlin/Native. **Boxed doubles** made Hop and Static TypeScript 20× slower than V8 on numeric code. tsn already avoids all three.

## 2. Comparison table

| System | Input | Numbers | Objects | Untypable dynamism | Memory | Compatibility evidence | Size / speed claims |
|---|---|---|---|---|---|---|---|
| **Bun AOT** ([docs](https://bun.com/docs/compiler/aot.md), [internals](https://bun.com/bun-aot-how)) | whole TS/JS + npm | per value: Int32/Int64/Double/Optional*, unboxed across calls | fixed offsets, no butterfly; field type enforced at store, mismatch moves the property to an "extra" word | types are speculation; versions/diamonds; `eval` → LLInt interpreter; built-in prototypes frozen | JSC GC, stack-allocated cells, barrier elision | same output with types erased, failures injected, extra proof checks; run over test262, Node's and Bun's suites | CLI cold start 1.67 → 0.69 s, −66 MB |
| **scriptc** ([how it works](https://github.com/vercel-labs/scriptc/blob/main/docs/content/docs/how-it-works.mdx)) | TS (checker) → typed IR → LLVM | double | exact native records, **copied** when narrowed to a subset type | "checked-dynamic" native tier; embedded Node "islands" | refcounting + cycle collector + proven arenas | dual run against Node (stdout/stderr/exit) | unverified |
| **Static Hermes** ([TypedLanguage.md](https://github.com/facebook/hermes/blob/static_h/doc/TypedLanguage.md)) | Flow, TS converted to Flow → C | NaN-boxed (HV64) or 32-bit compressed (HV32); unboxed in typed code | nominal classes, exact objects, slot index into hidden class | untyped code → generic runtime calls; casts from `any` checked; interpreter for `eval` | Hades (concurrent old gen), precise shadow frames | documented spec deviations ([SpecIncompat](https://github.com/facebook/hermes/blob/static_h/doc/SpecIncompat.md)) | typed nbody 5511 → 565 ms |
| **Porffor** ([README](https://github.com/CanadaHonk/porffor/blob/main/README.md)) | JS (types used loosely) → IR → C | `{f64 val; u64 type}` in registers, NaN-box in memory | u16 shape, small inline caches | compile-time-constant `eval` only | generational, conservative C stack scan, 4 GB u32 arena | test262 96.2% ([history](https://github.com/CanadaHonk/porffor/blob/main/test262/history.json)) | hello world 84 KB; "alpha" |
| **Perry** ([README](https://github.com/PerryTS/perry)) | TS via SWC, no checker → LLVM | NaN-box with int32 tag | — | dynamic | generational GC | claims ~97% of Node tests across 53 modules (unverified) | loses to Node on method calls, JSON |
| **Hop/hopc** ([ICFP'21](https://www.cs.tufts.edu/~nr/cs257/archive/manuel-serrano/aot-js.pdf)) | JS → Scheme → C | fixnum by range, **boxed doubles** | hidden classes, pre-allocated inline caches, pre-sized by analysis | two versions per function on type "hints" | Boehm | — | nbody 5.31 s vs V8 0.23 s; C output grows 50–100× |
| **Static TypeScript** ([MPLR'19](https://mmoskal.github.io/pdf/static-typescript.pdf)) | TS subset | 31-bit tagged ints, boxed doubles | vtable + fields; interface access via per-class member hash | rejected | mark-sweep (replaced refcounting) | — | ~20× slower than Node on nbody |
| **AssemblyScript** ([status](https://www.assemblyscript.org/status.html)) | TS-like → Wasm | explicit i32/i64/f64 | 20-byte header, nominal | rejected (no `any`, unions, closures, exceptions) | refcounting removed in 0.18 → incremental tri-colour | — | "not always faster than JS" |
| **QuickJS qjsc / Javy** ([quickjs.texi](https://github.com/bellard/quickjs/blob/master/doc/quickjs.texi)) | JS → bytecode embedded in C/Wasm | tagged/NaN-boxed | shapes | interpreter (full) | refcount + cycle removal | "nearly 100%" test262 | ~210 KB; 10–40× slower than V8 |
| **Kotlin/Native** | Kotlin | unboxed primitives | TypeInfo + searched itables | — | tracing (refcounting removed in 1.7.20) | — | slow builds are the main complaint |
| **Dart AOT** ([mrale.ph](https://mrale.ph/dartvm/)) | Dart (sound) | Smi + unboxed fields | class ids, global dispatch table | `dynamic` → switchable calls | generational | — | sound null safety: 26 → 3 instructions on an example |
| **GraalVM native-image** ([basics](https://www.graalvm.org/latest/reference-manual/native-image/basics/)) | Java, closed world | — | — | missing reflection metadata → `Error` | Serial/G1 | — | PGO peak ≈ JIT; 97% faster start |
| **Go** | Go | int/float | structs; `iface{itab,data}` | — | concurrent non-moving mark-sweep, Green Tea | — | the perf target |

## 3. Systems, one by one (only what is not already in the table)

### 3.1 Bun AOT (`bun compile`) — closest to tsn

**Pipeline** ([internals](https://bun.com/bun-aot-how)):
1. Type-check, then lower to SSA.
2. **Scan**: per-function summaries, computed in parallel.
3. **Link**: an interprocedural fixpoint over parameters, results, captures, module variables, each layout's fields, and container Element/Key/Value contents. A lattice value holds primitive bits plus an integer range, a set of layouts and a set of functions.
4. **Plan**, then **Walk** (the optimiser), then Bun's own instruction selection and register allocation.

Link is nearly what we call the "Program facts" layer (architecture-review) and "classes of storage locations" (perf-model §2). Escape is tracked **per layout**: a layout that escapes to code the build cannot see gets `anything` fields.

**Types are speculation.** "A declared type never removes a check." A type is proven only by its definition, a dominating check, Link, or what all direct callers proved. A failed check jumps to other compiled code:
- a **diamond** (the generic arm loses unboxed facts);
- a **loop version** (the *current iteration* restarts in a generic copy of the loop, undoing the last store);
- a **function version** (`ParameterGuard → Body/SlowBody`; callers that proved the argument types enter `Body` with unboxed arguments).

Every build checks values where they enter proven locations; `--aot-harden` also checks at reads.

**Objects and values.** An object has an order word and a program-wide shape number at offset 8. The layouts of a union are numbered consecutively, so a membership test is a range check. A store that does not match a field's proven type moves that property to an extra word. OptionalDouble encodes undefined/null/absent as NaN payloads, like tsn's nil bit patterns.

**Other mechanisms.**
- `CallTable` dispatches on the shape: one load plus an indirect call.
- `s +=` loops become a stack string builder.
- A generator that does not escape is inlined into its `for…of`.
- Built-ins are described in TS tables (types, effects, inline form, symbol) that generate C++ and Rust.
- Node's JS modules are compiled with the program.

**Policy.**
- Built-in prototype members are frozen; writing one throws a TypeError, and the build fails if the write is on every path. Commonly patched functions (`Date.now`, `Math.random`, timers) stay writable when the write is visible.
- `eval` runs in the LLInt interpreter, except constant strings, which are compiled.

**Testing.** Every program must give the same output in four modes: as written, with types erased, with speculation failures injected, and with extra proof checks.

**Differences from Node** ([compat](https://bun.com/docs/compiler/compatibility.md)): `process.env.NODE_ENV` and `process.platform` are fixed at build time, error wording differs, `fn.toString()` shows types, and `sideEffects:false` is honoured.

**Gaps.** No published comparisons against Node or Go. `--explain` ranks the lines that compiled to by-name lookups.

### 3.2 scriptc, Perry, Porffor
- **scriptc** ([how it works](https://github.com/vercel-labs/scriptc/blob/main/docs/content/docs/how-it-works.mdx)):
  - TS checker → validated, serialisable typed IR (generics specialised, unions tagged, captures explicit) → LLVM 22, partitioned for parallel builds.
  - `any`/`unknown`/`JSON.parse`/untyped JS go to "checked-dynamic" slots with a native dynamic tier. What it cannot compile runs in an embedded Node "island".
  - Narrowing a record to a structural subset **copies** it ([limitations](https://github.com/vercel-labs/scriptc/tree/main/docs/content/limitations/types-and-class-definitions)).
  - Number formatting is fuzzed against Node's `String(x)`; RegExp and Unicode are ported from QuickJS.
  - Out-of-range reads of typed arrays trap, which Node does not do.
- **Perry** and **Porffor** have no type checker, so types serve only as hints. Porffor writes its Node modules in TS. Its site claims 76.8% of 1,295 popular npm packages match Node's output ([porffor.dev](https://porffor.dev/), unverified). Perry's own table loses to Node on method calls and large JSON.

### 3.3 Static Hermes / Hermes
- **C output** ([SH.cpp](https://github.com/facebook/hermes/blob/static_h/lib/BCGen/SH/SH.cpp)):
  - precise frames registered with `_sh_enter`;
  - one `setjmp` per function;
  - untyped operations call `_sh_ljs_*` helpers;
  - typed property reads are `_sh_prload(obj, idx)`, inline for the first 6 slots.
- **Typed mode is a different language:** nominal classes, exact objects, hole-free arrays whose out-of-range reads throw, checked casts from `any`.
- **Untyped code compiled natively was slower than the interpreter** (2388 vs 2086 ms), because every `*` became a runtime call covering BigInt. A `+x` hint brought it to 278 ms, and inlining to 6 ms ([blog](https://tmikov.blogspot.com/2023/09/how-to-speed-up-micro-benchmark-300x.html)).
- **Hades GC** ([Hades.md](https://github.com/facebook/hermes/blob/static_h/doc/Hades.md)): copying young generation; concurrent, non-compacting old generation.

### 3.4 Hop, Static TypeScript, AssemblyScript, MicroTS
- **Hop** ([ICFP'21](https://www.cs.tufts.edu/~nr/cs257/archive/manuel-serrano/aot-js.pdf)):
  - Analysis pre-sizes objects per constructor; inline caches are pre-allocated; functions get two versions on type hints.
  - It failed on boxed doubles, on Boehm GC, and on C output 50–100× the source (files over ~10–15k lines impractical; moment.js took 5 minutes).
- **Static TypeScript**: interface access goes through a per-class member-index hash, and casts emit no code. Refcounting was dropped for its "dramatic time overheads".
- **AssemblyScript**: closures that capture locals have been missing for 7 years ([#798](https://github.com/AssemblyScript/assemblyscript/issues/798)). Its refcounting "haunted us for a long time" and was removed in 0.18 ([#1559](https://github.com/AssemblyScript/assemblyscript/pull/1559)).
- **MicroTS** ([docs](https://github.com/pocket-nexus/pocketjs/blob/main/site/content/docs/typescript-support.md)) rejects `any`/`unknown`/`null` with "no fallback".
- **ts2c** covers ~70% of ES3.

### 3.5 Interpreter embedding: qjsc, Javy, LLRT
They trade speed for compatibility: 10–40× slower than V8, per the Hop paper. LLRT says it is "NOT a drop-in replacement for Node.js" ([repo](https://github.com/awslabs/llrt)). For tsn the only use is as a possible `eval` fallback (T11).

### 3.6 Bun and Deno as Node-compatible runtimes
- **Deno** ([node_compat](https://github.com/denoland/deno/blob/main/tests/node_compat/README.md)):
  - vendors Node's `test/` **unmodified**, with an allowlist where every ignore has a reason, enforced in CI;
  - 76.4% pass (3,405/4,457, [docs](https://docs.deno.com/runtime/reference/node));
  - `ext/node/polyfills` is largely **copied from Node's lib** (inspect, streams) over Rust ops.
- **Bun** ([1.2](https://bun.com/blog/bun-v1.2), [1.4](https://bun.com/blog/bun-v1.4)):
  - ported test files (3,743 passing), but loosened exact-message assertions;
  - `src/js/node/*.ts` are ports of Node's `lib/*.js`.
- Neither runs the ~8–9% of `test/parallel` that needs `--expose-internals` or `internalBinding`.
- Binaries: Bun 77 MB, `deno compile` ~58–70 MB.

### 3.7 Node type stripping, tsgo, tsrs
- **Node type stripping** ([docs](https://nodejs.org/api/typescript.html)) rejects enums, namespaces, parameter properties and `import =`, so `bench/`'s `node --experimental-strip-types` cannot run tests that use them.
- **tsgo** ([testdata](https://github.com/microsoft/typescript-go/tree/main/testdata)): its conformance method pins upstream, re-runs every baseline, and records each difference as a reviewed `.diff`, with ~1,500 accepted.
- **tsrs** ([COMPATIBILITY.md](https://github.com/oxc-project/tsrs/blob/main/docs/COMPATIBILITY.md)): matches all 13,700 error baselines against the TS 7.1 beta pin; pre-stable and closed to outside pull requests. Our branch's extra exports are a merge risk.

### 3.8 Typed-language AOT references
- **Kotlin/Native:**
  - VTA devirtualisation: 1 target → direct call, ≤3 → type-check cascade ([DevirtualizationAnalysis.kt](https://github.com/JetBrains/kotlin/blob/master/kotlin-native/backend.native/compiler/ir/backend.native/src/org/jetbrains/kotlin/backend/konan/optimizations/DevirtualizationAnalysis.kt)).
  - Itables are searched on every call, with no cache.
  - Escape analysis computes Parameter/ReturnValue lifetimes, then **pulls them up to Global** ([EscapeAnalysis.kt](https://github.com/JetBrains/kotlin/blob/master/kotlin-native/backend.native/compiler/ir/backend.native/src/org/jetbrains/kotlin/backend/konan/optimizations/EscapeAnalysis.kt)). That is exactly the precision caller-owned regions would keep.
  - Builds give up after 3 attempts.
- **Dart AOT:**
  - TFA does reachability and devirtualisation without speculation.
  - Calls it cannot devirtualise use one **global dispatch table** indexed by `classId + selectorOffset`, with rows only for selectors seen to be polymorphic ([generator](https://dart.googlesource.com/sdk/+/stable/runtime/vm/compiler/aot/dispatch_table_generator.cc)).
  - Class ids are assigned depth-first, so a subclass test is a range check.
  - Unboxed fields come with a per-class pointer bitmap.
  - Compressed pointers save 20–30% of heap ([doc](https://dart.googlesource.com/sdk/+/stable/runtime/docs/compressed-pointers.md)).
- **GraalVM:**
  - saturation bounds points-to cost at pi scale ([PLDI'24](https://dspace.vut.cz/items/17a43eb2-0bd4-4884-8ba5-7d3cce7c9169));
  - build-time initialisation was **reverted** as a default because of snapshotted seeds, timestamps and ordering ([post](https://medium.com/graalvm/updates-on-class-initialization-in-graalvm-native-image-generation-c61faca461f7));
  - with PGO, peak about matches the JIT in vendor numbers, ~80% in independent ones ([InfoQ](https://www.infoq.com/news/2023/07/graalvm-java-17-20)).
- **Go:**
  - per-function escape analysis with leak tags; interface and function-value calls make their arguments escape unless inlined ([escape.go](https://github.com/golang/go/blob/master/src/cmd/compile/internal/escape/escape.go));
  - `itab` per (type, interface), emitted statically when known ([iface.go](https://github.com/golang/go/blob/master/src/runtime/iface.go));
  - PGO hot-type devirtualisation gives 2–14% ([pgo](https://go.dev/doc/pgo));
  - the `prove` pass removes bounds checks;
  - Green Tea cuts GC CPU by 10–40% ([blog](https://go.dev/blog/greenteagc)).
- **Swift** carries one witness table per protocol in an existential, so intersections make fat pointers grow ([TypeLayout](https://github.com/swiftlang/swift/blob/main/docs/ABI/TypeLayout.rst)).
- **MLKit** ([retrospective](https://elsman.com/mlkit/pdf/retro.pdf), [PLDI'02](https://elsman.com/pdf/pldi2002.pdf)):
  - Region inference is excellent for stack-like code and poor for non-nested or higher-order code: from 8% to over 3000% of SML/NJ's space.
  - Tuning needed experts and a profiler.
  - With a tracing GC, **dangling-but-unused pointers are forbidden**, which costs little precision. Untuned programs used far less space once GC was added.

## 4. Take — ranked by expected value for tsn's goals

Effort: S = days, M = 1–3 weeks, L = more than a month.

**T1. Treat checker types as speculation where values enter from unsoundness; check at the boundary, never trust silently.** (Bun AOT, scriptc, Static Hermes casts.)
- *What.* A value of type T whose producer is `any`, `as`, `JSON.parse`, an index read beyond `noUncheckedIndexedAccess`, `!`, a bivariant parameter, or untyped npm JS gets a checked `Conv` from dynamic to T.
  - On mismatch: either jump to a generic version (T2), or throw the same TypeError Node would throw where the value is *used*.
  - Never reinterpret bits.
- *Where.* `conv.rs` / TIR `Conv` (architecture-review step 1). The producer set comes from the facts layer.
- *Effort.* M. *Why first.* It is the only way "types decide memory" and "Node-identical or explicitly unsupported" can both hold (§5.1).

**T2. Differential test modes, run on every case** (Bun AOT's testing).
- *What.* Every case must give the same output in each of these modes:
  - as written;
  - **every guard forced to fail**, so fallback and F64 versions run;
  - **declared types widened to their dynamic representation** where tsn can do so;
  - **hardened**: checks at every read and index.
- *Where.* `tests/run-same.sh` plus switches in TIR emission.
- *Effort.* S–M.
- *Why.* Fallback paths otherwise go untested: the lost "shadow subscript" (perf-model) was exactly an untested path. This makes speculation safe to add.

**T3. Measure Node compatibility with Node's own test suite, Deno-style.**
- *What.*
  - Vendor `nodejs/node` `test/` at the pinned Node version as a submodule.
  - Keep a `node-compat.jsonc` allowlist with a reason on every ignore.
  - Keep exact-message assertions (byte-identical is our promise; Bun loosened them).
  - Publish one number with a fixed denominator.
  - Start with `path`, `url`, `querystring`, `string_decoder`, `events`, `util`, `buffer`, `fs`, `stream`.
- *Where.* A dedicated Node compatibility runner integrated into the regression gate (`tools/v2-gate.sh`).
- *Effort.* M (a `../common` shim compiled by tsn is the hard part).
- *Why.* Hand-written cases (1,314) cannot show coverage, and Node's suite also becomes a prioritised work list.

**T4. Port Node's `lib/*.js` instead of writing modules; make Node's lib a primary compile target.** (Bun and Deno both did this.)
- *What.* Replace hand-written `lib/node/*.ts` modules with Node v24's `lib/` sources:
  - `primordials` → direct built-ins;
  - `internalBinding` → `rt/` C or `lib/` TS ops.
- *Where.* `lib/node`, `src/nodelib.rs`.
- *Effort.* L, done incrementally per module. `stream` and the `inspect` layout are already ported.
- *Why.*
  - It is the only realistic route to byte-identical `util.inspect`, error text and edge cases.
  - It applies principle 3.
  - Node's untyped, dynamic JS is exactly the npm-style code tsn must handle anyway.

**T5. Loop-iteration restart and three-version functions as the standard speculation shapes.** (Bun AOT, Hop.)
- *What.* Keep perf-model's F64 copy of a function. Add:
  - a **loop version** that re-runs the current iteration in a generic loop when no observable effect has happened since the loop header, writing the last store back first;
  - `Guard → Body(unboxed params) / SlowBody`, so callers that proved the argument types call `Body` with unboxed arguments.
- *Where.* TIR step 6, the "dynamism policy" layer.
- *Effort.* M.
- *Why.* It is cheaper than whole-function copies, keeps hoisted checks valid in the typed loop, and removes the cost of `number` parameters passed as double (perf class e).

**T6. One whole-program fact solver with per-layout escape and saturation** (Bun's Link, Dart's TFA, GraalVM's saturation).
- *What.* Scan per-function summaries in parallel, then Link to a fixpoint over parameters, results, captures, fields and container element/key/value. Each lattice part (primitive bits plus interval, layout set, function set) widens to top on its own once a set exceeds N entries.
- *Where.* The architecture-review "Program facts" layer. It replaces the ≥9 freshness and ≥5 retention re-derivations and the two integer analyses.
- *Effort.* L, but it is already planned; this is the design to copy.
- *Why.* It keeps pi-scale analysis time bounded, and its results drive representation, devirtualisation and region inference together.

**T7. String-builder lowering for accumulator strings.** (Bun AOT.)
- *What.* When a local string is only appended to in a loop, turn it into a growable buffer in the frame and materialise the string on loop exit or on a read.
- *Where.* A TIR pass, plus `rt/tsn_str.h` (`tsn_s_buf`/`tsn_s_fin` already exist).
- *Effort.* S–M.
- *Why.* In `bench/RESULTS.md`, `strconcat` uses **550 MB** for tsn, against 105 MB for Node and 18 MB for Go. That is the worst memory number we have.

**T8. Precise heap tracing from type layouts.** (Kotlin/Native `objOffsets_`, Dart's pointer bitmap, Static Hermes precise frames.)
- *What.* `tools/cc-gc.sh` builds Whippet as `heap-conservative-mmc` with `GC_CONSERVATIVE_TRACE=1`, so heap objects are traced conservatively even though tsn knows every field's representation.
  - Emit a pointer map per struct or class record, and switch to precise heap tracing; conservative *stack* roots can stay.
  - In integer-heavy data (int64 fields, after the perf model lands), conservative tracing retains garbage and scans every word.
- *Where.* Declaration registry (TIR step 1), `rt/gc` configuration.
- *Effort.* M.
- *Why.* The GC overhead (+79 ms, "cause not identified" in perf-model) is a likely place to look, and memory is a headline goal.
- *Status.* Done in the current collector (`rt/tsn2_gc_impl.h`): conservative C stack roots combined with precise heap tracing driven by per-hidden-class slot-kind bitmaps.

**T9. Built-ins as declarative tables generating the call glue.** (Bun AOT's TS built-in tables, Static Hermes's typed FFI.)
- *What.* One TS table per built-in: argument and result representations, effects (pure, may throw, may allocate), inline form, C symbol. It generates the `CallDesc` entries and the TIR effect facts.
- *Where.* `builtin.rs`/`call.rs` (architecture-review step 5, R4).
- *Effort.* M.
- *Why.* It replaces two call frameworks and the duplicate `in` / `hasOwn` / `assign` paths, and gives purity facts for free.

**T10. Explicit, Node-shaped policy for patching built-ins and for code from strings.** (Bun AOT.)
- *What.* Built-in prototype members are read-only. A build-time-visible write to `Array.prototype.x` (an existing member) is "not supported" at compile time. Commonly patched functions (`Date.now`, `Math.random`, `JSON.parse`, timers, `console`) stay replaceable when the write is visible.
- `eval` / `new Function` with a string that can be evaluated at compile time are compiled. This generalises the typebox-only `tbeval`: one evaluator, as architecture-review step 2 already asks.
- *Where.* Facts layer plus the constant evaluator.
- *Effort.* S–M.

**T11. Option: an embedded interpreter as the last tier for `new Function` with strings known only at run time.**
- *What.* Interpreters already embedded this way: QuickJS-ng (~210 KB, near-100% test262), Hermes's interpreter, Bun's LLInt. Bridging only through `TsnDyn` is a large project.
- *Effort.* L.
- *When.* Only if pi or a target library (ajv-style validators, compiled templates) needs it. Until then, "not supported" is the honest answer.

**T12. A `--explain` report: where the program went dynamic or slow, worst first.** (Bun AOT.)
- *What.* List the sites that got `TsnDyn`, F64 fallback copies, guarded dispatch or by-name lookups, each weighted by loop depth.
- *Where.* The emission side of TIR.
- *Effort.* S.
- *Why.* It turns perf work on pi into a ranked list instead of ablation studies.

**T13. Contiguous ids for union layouts and class hierarchies.** (Bun AOT, Dart.)
- *What.* Number the members of a union group, and a class with its subclasses, consecutively, so `instanceof` and union membership become one range check.
- *Where.* `rep.rs`, union groups (R2 "tag as structural part").
- *Effort.* S.

**T14. Devirtualisation ladder with caps.** (Kotlin/Native, Go PGO.)
- *What.* One target → direct call (inlinable). 2–3 targets → class-id cascade. More → table dispatch: per-(producer, interface) tables, as decided, or a Dart-style selector table if the tables multiply. Later, a PGO input for the hot-type guard.
- *Where.* TIR `Call` target selection.
- *Effort.* S–M.

**T15. Conformance bookkeeping in the style of tsgo and tsrs for every port.**
- *What.* Every ported component (Node lib modules, the inspect layout, ICU-based Intl, RegExp) gets a pinned upstream version plus a reviewed list of accepted differences.
- *Where.* `docs/` and the test data.
- *Effort.* S.

**T16. Split the C output into partitions for parallel C compilation.** (scriptc; Hop's warning.)
- *What.* Emit N translation units by call-graph clusters, keeping LTO so cross-unit inlining survives.
- *Effort.* M.
- *When.* Once pi's C build time matters: Hop's C grew 50–100× the source, and moment.js took 5 minutes.

Lower value, noted only:
- **Pointer compression** (Cell32 / HV32 / Porffor u32 offsets / Dart, 20–30% heap): L effort, and it conflicts with plain C pointers. Revisit after the GC work.
- **Page-granular marking** (Green Tea): belongs to Whippet upstream, not tsn.

## 5. Avoid — and where our design is contradicted

### 5.1 Contradiction: "types decide memory" assumes types are true; in TypeScript they are not

The systems that lay out memory from declared types fall into three groups:
- **They change the language** (Static Hermes typed mode, AssemblyScript, Static TypeScript, MicroTS). That is incompatible with Node.
- **They check at entry** (Bun AOT: "a declared type never removes a check"; scriptc checked-dynamic).
- **They copy** (scriptc's narrowing copies).

tsn currently derives representations from checker types and trusts them. Where TS is unsound, a value can arrive in the "wrong" representation:
- `as`,
- `any`,
- `JSON.parse`,
- array index reads,
- method parameter bivariance,
- untyped JS in npm packages.

What happens then depends on which special-case hook catches it (R3's ~8 `as` files). Generated code must never treat the declared type as proven when its producer is unsound. That requires T1 and makes the facts layer the authority, not the declared type.

This does not overturn "types decide memory". It changes the input to `rep()` from *declared type* to *declared type, confirmed by facts or by a check*.

### 5.2 Possible conflict: `conv(from, to)` "objects field by field"

scriptc copies records on narrowing and loses identity: `===`, and mutations visible through other aliases. architecture-review's target conversion is "objects field by field", and `ir.md` limits copying to sources proven free of aliases. Keep that limit strict.

For aliased values, use the view representation the 2026-12-06 addendum already chose for object types with methods: a receiver pointer plus a per-(producer, interface) table. Extend it to plain data interfaces: the table holds field offsets (Static TypeScript's member-index idea, Go's itab).

A copy is legal only when the facts layer proves the source fresh and unaliased.

### 5.3 Contradiction: writing `lib/node` ourselves versus "port mature implementations"

Both Node-compatible runtimes that achieved high compatibility ported Node's `lib/` code. LLRT rewrote its modules and declared itself "not a drop-in replacement".

`lib/node` today: hand-written modules with explicit "not done" lists (`util.inspect` without class instances, Map/Set or errors), and `name__suffix` overloads chosen by parameter shape. That is the rewrite route. T4 is the fix. It also turns Node's dynamic JS into a forcing function for the mechanisms in architecture-review, instead of more hooks.

### 5.4 Regions plus a tracing GC: keep the MLKit invariant explicit

MLKit's experience:
- Regions and a tracing GC can coexist only if no reachable location ever holds a pointer into a freed region.
- Pure region inference produces space leaks in non-nested and higher-order code, and needed a profiler and expert tuning.

tsn's lifetime invariant (I) is the right one. Two things to watch:
1. Conservative scanning of stacks or the heap must never treat a stale word as a reference into recycled region memory. Whippet ignores addresses outside its own heap, but region pages are reused, so a region allocator must not live in pages the GC considers heap.
2. Ship a region profiler — bytes per region site, per scope — before trusting regions on pi. MLKit's 8%–3000% space spread came from programs nobody had tuned.

### 5.5 Other failure modes to avoid

- **A subset language or semantic changes for speed** (AssemblyScript, Static Hermes typed mode, MicroTS, ts2c): permanent incompatibility with npm. Our "explicitly unsupported" list must stay a list of *features*, not a different language.
- **Boxed doubles, or tagged ints that box on overflow** (Hop, Static TypeScript, OCaml): 20× losses on numeric code. The perf model's Int/F64 split is right. Never let F64 become a heap object.
- **Generic dynamic operations as opaque calls** (Static Hermes's untyped native, slower than its interpreter): the `TsnDyn` tier needs inline fast paths for number and string, and calls only for the rare cases. Otherwise "dynamic last" costs more than an interpreter would.
- **Refcounting** (AssemblyScript, Static TypeScript and Kotlin/Native all removed it; scriptc still uses it): cycles and per-copy overhead. Stay with regions plus tracing.
- **A closed world that errors at run time** (GraalVM's `MissingReflectionRegistrationError`, Dart's `@pragma` entry points): missing dynamic support must be a compile-time "not supported", or a working dynamic path. Never a crash at run time.
- **Snapshotting the environment at build time** (GraalVM's reversal; Bun fixes `process.env.NODE_ENV` and `process.platform`): it breaks byte-identical behaviour. Evaluate module tops at build time only when the facts layer proves them pure and independent of the environment.
- **Honouring `sideEffects: false` or tree-shaking modules with observable top-level effects** (a Bun AOT difference): module evaluation order is observable in Node.
- **Huge single C files** (Hop, Kotlin/Native build times): plan partitioning (T16) before pi's C output grows.
- **Sizing the analysis on micro-benchmarks**: Kotlin/Native gives up after 3 attempts with a growth factor of 25, and GraalVM saturates. Bound every whole-program analysis explicitly and report when a bound is hit.
- **Loosening message assertions to pass the Node suite** (Bun): it hides exactly the differences our byte-identical promise covers.

### 5.6 Where the evidence supports current choices

- Per-(producer, interface) method tables match Go's itabs, and beat Kotlin/Native's searched itables.
- WTF-8 strings with a cached UTF-16 count avoid AssemblyScript's fight over UTF-16.
- Nil bit patterns match Bun's OptionalDouble.
- TIR as a structured, typed IR matches scriptc's typed IR and Bun's single schema-driven IR.
- An F64 copy instead of deoptimisation matches every AOT system surveyed: none deoptimises to an interpreter.
- Region inference plus GC is backed by MLKit, provided §5.4 holds.
- Porting tsgo to Rust (tsrs) gives a front end that matches the TS baselines.
