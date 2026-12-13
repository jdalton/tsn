# Language & semantics

tsn aims for byte-identical behavior with Node for ordinary TypeScript programs. This page collects the places where a compiled program can behave differently, and says why.

The authoritative lists are [docs/deviations.md](../deviations.md), which covers deliberate semantic deviations with their switches, and [docs/known-differences.md](../known-differences.md), which covers differences accepted explicitly. As `known-differences.md` puts it, "a difference not listed is a bug". This page explains those entries, plus the closed-world rules and implementation choices that a program can run into. Constructs that are refused outright are in [docs/unsupported.md](../unsupported.md) (`tsn explain <code>`).

---

## 1. Module initialization

### 1.1 Static modules in import cycles (deviation D1, on by default)

- **What happens:** some modules have a top level that only defines things: functions, classes, literals, re-exports, and reads of other static modules. tsn evaluates these at build time and emits them as static data ([design-v2-ir.md](../design-v2-ir.md) §10.2, `src/modeval.rs`). This is also done for a module inside an import cycle. In Node, when another module of the cycle runs first and reads such a module's `let` / `const` / `class` / `export default` binding, it gets `ReferenceError: Cannot access 'x' before initialization`. Under tsn it gets the value.
- **`var` is unchanged:** in Node, an early read of a `var` gives `undefined`. A module whose `var` bindings are used elsewhere stays dynamic.
- **Who can observe it:** only a program that hits that ReferenceError, either catching it or failing with it.
- **Switch:** `TSN_V2_MODULE_INIT=strict` at build time gives Node's order exactly (`src/compile.rs`). `TSN_V2_STATIC=0` turns static modules off altogether.
- **Source:** [deviations.md](../deviations.md), row D1.

### 1.2 First-use initialization of other modules (D2–D4): designed, not implemented

- **Status today:** D2–D4 (first-use initialization, [design-v2-ir.md](../design-v2-ir.md) §10.4) are not implemented ([deviations.md](../deviations.md)). **Today, every module that is not static runs at start-up, in Node's order.**
- **The design** ([design-v2-ir.md](../design-v2-ir.md) §10.4) would defer a non-static module whose top level, as far as effect analysis can prove, only writes its own new objects and bindings. Such a module would run when one of its exports is first used. The entry module, side-effect imports (`import "x"`), and modules with top-level `await` always run at start-up. CommonJS `require()` and dynamic `import()` are unchanged.

---

## 2. Built-in objects are sealed

- **What happens** (`TSN_V2_OPT` option `seal`, on by default):
  - Sealed objects: the built-in prototypes, the built-in constructors, and the built-in global objects. `process` and `console` are not sealed.
  - While the program's modules run, these objects cannot be written. The following stop the program with exit status 70 and a message naming the object, the key and the kind of write:
    - an assignment;
    - `Object.defineProperty` / `defineProperties`;
    - `delete`;
    - `setPrototypeOf`;
    - being the target of `Object.assign`;
    - `Reflect.set` / `Reflect.defineProperty` and `__defineGetter__` (these take the same write paths).
  - Reads are always allowed.
- **Allowed writes:**
  1. Patches written in plain sight, which the compiler collects at build time and leaves writable: `X.prototype.k = …`, `X.k = …` (including `X.k ??= …`), and `Object.defineProperty(X.prototype, "k", …)` / `defineProperties(X.prototype, {k: …})` (and the `Reflect` forms), where `X` is a global name.
  2. A fixed whitelist: `Error.stackTraceLimit`, `Error.prepareStackTrace`, the legacy `RegExp` statics, and `Symbol.*` polyfills (`src/predict_seal.rs`, `WHITELIST`).
- **Why:** with sealed built-ins, the facts about built-in prototypes hold in every library, and compiled code needs no guard against monkey-patching.
- **Switches:**
  - Build with `TSN_V2_OPT=-seal` to go back to whole-program inference about patches.
  - Run with `TSN2_CLOSED_COUNT=1` to list every such write at exit instead of stopping at the first (`rt/tsn2_closed.h`).
- **Sources:** [design-v2-ir.md](../design-v2-ir.md) §11.4; `rt/tsn2_closed.h`, `tsn2_seal_write` / `tsn2_seal_start`; `src/predict.rs`, `Opts::ALL` (`seal: true`).

Related switches:

- **`ckeys` (off by default).** `TSN_V2_OPT=ckeys` adds a stronger assumption: a computed-key read (`o[k]`, where `k` is not a literal) never yields a built-in prototype, the global object or a defining built-in, and a computed-key write never reaches a built-in global object. A program that breaks this stops with status 70 and is told to build with `TSN_V2_OPT=-closed` ([design-v2-ir.md](../design-v2-ir.md) §11.4; `Opts::ALL` has `ckeys: false`).
- **Replaced Node globals (D5, fixed).** A global of Node's that the program replaces takes the new value. A replacement the compiler cannot see, made through a computed property name on an alias of the global object, stops the program with an unsupported error ([deviations.md](../deviations.md)).

---

## 3. Entry contracts: when a check fails, the generic body runs

- **What happens:** a class method gets a `this` contract ([design-v2-ir.md](../design-v2-ir.md) §11; `src/predict_contract.rs`, on by default). The contract requires that `this` is an instance of the class or a subclass, with the keys the constructor chain gives every instance in their slots. The method's entry checks this once. The contract body then reads those fields at fixed slots and calls the known methods directly.
- **When the check fails:** for example, a Proxy, a `.call` with another object, or `Reflect.apply`. The function then runs its **generic body**, which has the full JavaScript semantics. A `this` that is not an instance is legal JavaScript, so this is **not an observable difference**, only a slower path (`on_fail_generic` in `src/predict_contract.rs`).
- **Declared types follow the same idea:** a parameter is checked at entry, and a value that does not match runs the generic body, never undefined behavior ([design-v2-ir.md](../design-v2-ir.md) §14.7, item 1).
- **Switches:**
  - `TSN_V2_CONTRACT=off|on|count` (default `on`).
  - `TSN_V2_CONTRACT_FAIL=throw` makes a failed contract check throw a `TypeError` instead of falling back to the generic body.

---

## 4. `String.prototype.matchAll` collects all matches at once

- **What happens:** `str.matchAll(re)` on an ordinary RegExp finds **all** the matches when it is called. It returns an iterator over that finished list, where Node finds one match per `next()` (`rt/tsn2_regex.h`, `tsn2_re_matchall_core`). The matcher is a private copy and strings are immutable, so the matches themselves are the same.
- **Who can observe it:**
  - A program that reads the legacy statics (`RegExp.$1`, `RegExp.lastMatch`, …) inside a `for (const m of s.matchAll(re))` loop sees the **last** match's values on every iteration.
  - The time and memory for all matches are spent at the call, even if the loop stops early.
- **Not followed:** a RegExp subclass that overrides `exec`, which `matchAll` (and `split`) do not call.

---

## 5. Code from strings: `new Function`, `eval`

- **What happens:**
  - `eval` is refused at compile time (`TSN1003`).
  - `new Function(…)`, `Function(…)` and `globalThis.Function(…)` with strings not known at compile time are runtime-unsupported: they evaluate their arguments, then throw an `Error` with `code` `"ERR_TSN_UNSUPPORTED"`.
  - So a probe such as `try { new Function("…") } catch { … }` takes its `catch` path. typebox's `Environment.CanEvaluate()` returns `false`, so `Compile(…).IsAccelerated()` prints `false` where Node prints `true`. zod's `util.allowsEval` is `false`. The library's non-eval path gives the same results as its eval path.
- **Why:** no JavaScript engine is embedded.
- **Status:** accepted until `new Function(args, body)` with strings known at compile time is compiled by tsn itself.
- **Source:** [known-differences.md](../known-differences.md), row 1; [unsupported.md](../unsupported.md).

---

## 6. `Function.prototype.toString`

- **What happens:**
  - Functions in **JS files** return their exact source slice. As in V8, leading modifiers other than `async` are skipped.
  - Functions in **TS files** return the text after Node-style type stripping. The erased syntax is replaced by spaces of the same length, so offsets do not move. A function whose text contains TypeScript that cannot be erased (`enum`, `namespace`, parameter properties, decorators, `<T>x` assertions) is refused, never returned unstripped ([design-v2-ir.md](../design-v2-ir.md) §1.6; `src/hir_src.rs`).
  - Built-in module classes and functions that are JavaScript in Node too (`Blob`, `File`, `Headers`, `Buffer`, streams, `EventEmitter`, …) return **tsn's own implementation text** from `lib/node`, stripped, not Node's lib source. Everything in `lib/js`, and `lib/node` files marked `// @native`, return `function name() { [native code] }`.
- **Why:** function source text is the module text, embedded once per module. tsn's built-in modules are its own TypeScript files.
- **Status:** permanent. These texts are implementation details in Node too ([known-differences.md](../known-differences.md), row 2).
- **Switch:** `TSN_V2_FN_SOURCE=none` embeds no source text. `toString` on a user function then throws, naming the flag (`src/hir_src.rs`).

---

## 7. Runtime type checks (`TSN_V2_TYPES`, off by default)

With `TSN_V2_TYPES=debug` (or `on`), a value that does not match its TypeScript type throws a `TypeError`, although Node never looks at types. `report` only writes to stderr. `trust` is for measurements only and makes such a program's behavior undefined. Off is the default ([deviations.md](../deviations.md), "Type checks"; [Debugging](../guide/debugging.md#finding-type-lies-at-run-time-tsn_v2_types)).

---

## 8. Deliberately unsupported constructs

The following are design decisions, not a backlog. Each has a `TSN1xxx` code; see [docs/unsupported.md](../unsupported.md) for the reason and the rewrite:

| Code | Construct |
|---|---|
| `TSN1001` | modifying a built-in prototype (see §2 for what is allowed) |
| `TSN1002` | changing an object's prototype at run time (supported on tsn's slow path; [design-v2-ir.md](../design-v2-ir.md) §1.5) |
| `TSN1003` | `eval` / `new Function` (see §5) |
| `TSN1004` | `with` |
| `TSN1005` | sloppy-mode `arguments` (aliasing, `arguments.callee`) |
| `TSN1006` | `import()` / `require()` of a module unknown at compile time |
| `TSN1007` | replacing members of a built-in module (`fs.readFileSync = …`) |
| `TSN1008` | dynamic runtime WebAssembly (static `.wasm` modules known at build time are compiled ahead of time by `src/wasm.rs`) |
| `TSN1009` | V8-specific details (`Error.prototype.stack` text, `%Debug` intrinsics, `v8` heap internals) |
