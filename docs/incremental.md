# Incremental and parallel compilation: the architecture it requires (2026-12-06)

tsn is a whole-program compiler: it monomorphizes generics, decides representations from whole-program facts (escape, writes,
"read by computed key"), and devirtualizes using the set of producers that reach a site. Today every build redoes everything, and
some steps even re-run the whole compile with presets until representations settle. This note derives, from first principles, what
the compiler must look like for an edit to cost work proportional to its real effect, and makes it a requirement of the target architecture.

## First principles

1. **Work must be a pure function of its inputs.** A step whose result depends on hidden state, order, or "what happened in the
   previous pass" cannot be reused. So every step is a query: `output = f(inputs)`, memoized by a fingerprint of the inputs.
2. **Dependencies must be recorded at the granularity of use.** If a function's code depends on "the representation of type T",
   it must depend on exactly that, not on "the whole program". The query engine records which queries each query read.
3. **Early cutoff.** After an edit, recompute a query; if its *output* fingerprint is unchanged, nothing that depends on it reruns.
   This is what makes whole-program facts compatible with incrementality: most edits change a function body but not its *summary*
   (its effect on escape/writes/producers), so the global facts, the representations and the other functions' code stay cached.
4. **Global facts must be computed from local summaries.** A whole-program analysis = (a) a summary per function, computed from that
   function alone plus the summaries of its callees; (b) a fixpoint over strongly connected components of the call graph. Each
   summary is a query; an edit invalidates one summary, and the fixpoint only re-runs where summaries actually changed.
5. **Names must be stable.** Generated symbols are derived from declaration identity (module path + declaration path + instance
   type arguments), never from counters, byte offsets or generation order (today: K1 temporaries named by source byte offset,
   `tsn_litN` / struct numbering by encounter order). Otherwise an unrelated edit renames everything and defeats caching of the
   C compiler too.
6. **No feedback loops through code generation.** "Generate, observe a failure, re-run with a preset" (pi2 / valrec presets,
   `note_order_dict`) is a fixpoint hidden in the driver; it is order-dependent and invalidates everything. Such facts must become
   summaries computed before representation (principle 4).
7. **The unit of C output is small and independent.** One C translation unit per module (or per function instance group), each
   compiled to an object file cached by the fingerprint of its C text; declarations shared through generated headers. Cross-unit
   inlining comes from ThinLTO (clang) — incremental by design — instead of one giant C file.

## Parallelism comes from the same structure

The same properties make the compiler parallel (project lead: "parallel-friendly, incremental-friendly"):
- Pure queries with recorded dependencies can run on any thread; the engine schedules independent queries concurrently
  (per-file check, per-function summary, per-function lowering, per-unit emission, per-object C compile).
- Summaries are per function and the global fixpoint runs per SCC: independent SCCs in parallel, bottom-up (Bun AOT's Scan step is
  per-function and parallel for the same reason).
- No shared mutable compiler state across units: today's `Gen` (100+ fields) and `Mods` mix per-function and per-program state;
  per-program state becomes read-only query results, per-function state lives in the query's own context.
- Type interning in the front end must be thread-safe (or the checker runs first, single-threaded per file, then becomes read-only).
- C compilation of per-unit translation units parallelises trivially (one gcc/clang per unit; ThinLTO's backend is parallel too).
- The census becomes "many roots in one engine" instead of re-generating each file's module closure separately (today ~20% of census
  time is per-closure integer preparation).

## The shape

| Layer | Query and its inputs | Cutoff |
|---|---|---|
| Front end (tsrs) | parse + bind + check per file; types interned by identity | file text |
| Semantic model | declarations, class hierarchy, generic instances requested | per module |
| Summaries | per function instance: effects, escape/retention per parameter, written locations, producers stored/returned, call targets | summary value |
| Program facts | SCC fixpoint over summaries | changed summaries only |
| Representation | `rep(type identity, facts relevant to that type)` | rep value |
| Lowering to TIR | per function instance: body + reps of the types it touches + callee signatures | TIR value |
| Optimization on TIR | per function: devirtualization (producer sets), speculation, integer specialization, AGO guide entries for this function | TIR value |
| Emission | per translation unit: C text | C text hash |
| C compile | object file per unit; ThinLTO link | object hash |

Census and `tsn build` become the same engine with different roots, so a census after an edit only recomputes what changed —
the current 20–26 minute census becomes seconds for a typical edit.

## Modules: the unit of reuse (2026-12-06, the "header problem")

Today every entry point (each `tsn build`, each of the ~1226 census entries) re-processes its whole dependency closure from source:
the C header problem. The answer is a module artifact, but not "compile each package once and freeze it" (C++ modules, Go): tsn
decides representations from whole-program facts, so a module cannot fix its own storage. Split the work in two:

1. **Module artifact** — computed once per module, keyed by the fingerprint of its source and of the artifacts it imports
   (interfaces only), persisted. Contents:
   - checker results the rest of the pipeline needs: exported declarations and types (interned by declaration identity), class
     hierarchy, generic instances the module requests;
   - **per-function summaries** (src/summary.rs today: throws, leaks, writes, grows; plus escape/retention per parameter, producers
     stored/returned, call targets);
   - **representation events as data** — the facts the driver's retry loop discovers today, recorded per site instead of discovered
     by failing: values boxed into dynamic (`Val→Dyn`) with the static type, values flowing into dictionary / JSON / enumeration views,
     conversion edges between object types (source type → target type at assignments, arguments, returns), computed-key writes,
     identity uses of small objects. These are local to a function body and need no other module's source.
   Dependents read only artifacts, never another module's source.
2. **Program link** (cheap, per root): load the closure's artifacts, run the fixpoints on summaries over the call graph (SCCs), and
   decide representation from the events: `rep(type) = f(type identity, events on that type)`; struct merges are a union-find over the
   conversion edges, iterated to a fixpoint; identity/erase/dictw flags come from the boxing and view events. No source, no retry.
3. **Per-function lowering and emission**, cached by (function body fingerprint, reps of the types it touches, callee signatures);
   parallel per function; per-module translation units to gcc (step 2 below, done).

Consequences: a body edit whose summary and events are unchanged (most edits) cuts off at the artifact: no rep change, only that
function is re-lowered. The census shares all 1226 artifacts and runs one link per entry. Library modules (lib/, npm stubs, typebox,
zod) are artifacts like any other and are cached across programs.
Ownership: the artifact format (summary + events) is fixed here; downstream passes produce the events and consume them in
rep; the census speed-up shards by entry today and switches to shared artifacts when step 4 lands.

## Consequences for current work

- **The facts layer** is already "summaries + queries" in spirit; make each summary a memoized query
  with an output fingerprint.
- **Representation in one place** is a prerequisite: rep must be a pure query, not something discovered while
  generating code.
- **Typed errors and no reading of generated C** are prerequisites too: a step must not depend on the text another step
  produced.
- **Interface values / devirtualization**: producer sets are a program fact computed from summaries; the method tables and
  slot functions are per-(producer, interface) queries.
- **Stable names**: fix K1 temporaries, literal numbering and struct numbering to derive from declaration identity.
- **Engine**: a small query engine in the style of salsa / rustc's query system (memo table, dependency recording, revision counter,
  early cutoff); persisted to disk between runs so `tsn build` after an edit reuses the previous build.

## Order

1. Stable names (small, unlocks C-level caching and makes snap-c diffs meaningful).
2. Split C output into per-module translation units + generated headers; cache object files; ThinLTO for release builds.
3. Remove the generate-and-retry presets by turning them into summaries and representation events (WS1/WS2, see "Modules").
4. Module artifacts (summaries + events, persisted) and the program link; then the query engine for lowering/emission per function.
5. Persist the memo tables; measure: time of a one-line edit in pi's coding-agent, census after a one-line edit.
