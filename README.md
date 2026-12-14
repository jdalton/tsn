<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-banner-dark.svg">
    <img alt="tsn — TypeScript compiled ahead-of-time to native executables" src="docs/assets/hero-banner-light.svg" width="100%">
  </picture>
</p>

<p align="center">
  <a href="#benchmarks">Benchmarks</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#use-with-ai-coding-agents-skill">Agent Skill</a> ·
  <a href="#design-philosophy">Design Philosophy</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="docs/guide/README.md">Docs</a>
</p>

Write expressive TypeScript — without paying the JavaScript VM runtime tax or rewriting your application in a systems language.

`tsn` is a static subset of TypeScript and an ahead-of-time compiler written in Rust. Its front end is [tsrs](https://github.com/typenoon/tsrs) (our fork of [oxc-project/tsrs](https://github.com/oxc-project/tsrs), the Rust port of the TypeScript 7 checker); by default `tsn run` / `tsn build` compiles straight to native machine code in-process via the zero-LLVM [0xtlt/forge](https://github.com/0xtlt/forge) backend for sub-second to few-second builds, while `--release` lowers whole-program typed IR to portable C (`gcc`/`clang -O2`) for maximum runtime speed and smallest binaries.

---

## Why tsn?

- **Fast zero-LLVM native builds.** Default `tsn build` (powered by `0xtlt/forge`, precompiled runtime headers, and parallel glue compilation) compiles `hello.ts` in **0.36 s**, `marked` in **0.43 s** warm (`2.68 s` cold, up to **35× faster** than `v0.1.0`), and `oxipng-ts` in **4.09 s** (**18× faster** than `v0.1.0`).
- **Tiny, instant-start native executables — with PIE/ASLR kept on.** `tsn build --release --strip hello.ts -o hello` produces a **0.68 MB** (Debian) / **0.84 MB** (Ubuntu 26.04) stripped Hello World PIE binary (**79× smaller** than unreleased Bun 1.5 canary AoT's 66.0 MB, **29× smaller** than `bun --trim`'s 24.7 MB on the same Ubuntu host) that boots in **0.87 ms** (**5.9× faster** than Bun AoT, **48× faster** than Node 24).
- **Faster than Node and lower memory across real workloads.** Across 41 real-world benchmark programs (28 unchanged upstream npm libraries, no PGO), `tsn` runs in **0.69×** Node's time and **0.85×** Bun's time with byte-identical stdout. The new **Bartlett adaptive copying nursery GC (up to 64 MiB)** (`v0.3.0`) cuts 200-turn production server peak HWM by **59%** to **0.70× Node 24** (**0.63×** final RSS, **0.36×** rotated HWM).
- **Compiles real-world Node projects as they are — with zero-config `node:*`.** Prebuilt releases bundle `@types/node` so `tsn run app.ts` with `node:fs`/`node:util`/`Buffer` works in an empty directory, and a standalone `.ts` file is an ES module (as in Node 24), so `import.meta.url` and `import.meta.dirname` work with no `tsconfig.json`; `tsn` also compiles the unmodified [`pi` coding agent](bench/results/pitable-2026-12-13.txt) into a **67.8 MB** native binary matching Node on **40/40** end-to-end tests while cutting CPU time by **10–38×** and peak memory by **3–4×**.
- **Built for both humans and AI coding agents.** Deterministic JSON diagnostics (`--format json`), exact auto-fix edits, built-in `tsn explain TSNxxxx` rewrite guides, and a ready-to-install [Agent Skill](skills/tsn/SKILL.md).

---

## Benchmarks

Every chart below is generated from the committed result files in [bench/results/](bench/results/). All programs must match Node's stdout (and output files) byte for byte.

### What's new in `v0.3.0`: `v0.2.0 → v0.3.0` vs Node 24 & unreleased Bun 1.5 AoT ([v030-2026-12-14.txt](bench/results/v030-2026-12-14.txt))

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/bench-v030-dark.svg">
  <img alt="tsn v0.2.0 to v0.3.0 benchmark vs Node 24 and Bun 1.5 canary AoT" src="docs/assets/bench-v030-light.svg" width="100%">
</picture>

- **Setup:** Same-host Linux x86_64 comparison of official `tsn v0.2.0`, `tsn v0.3.0`, Node v24.22.2, and unreleased **Bun 1.5.0-canary.1 AoT** (`bun build --compile --aot` & `--trim`); Panel 1 measures default zero-LLVM Forge builds (`--no-cache`), while Panels 2–4 measure `--release` (C `-O2`); 100% byte-identical output verified on every passing workload (including 8/8 byte-identical PNGs on `oxipng-ts`).
- **Highlights & honest trade-offs:** Up to **6.6× faster** default Forge builds vs `v0.2.0` (`hello.ts` `0.36 s`, `oxipng-ts` `4.09 s`, `marked` `0.43 s` warm = **35× faster** than `v0.1.0`), **79× smaller** stripped PIE binaries than Bun AoT (`0.84 MB` Ubuntu / `0.68 MB` Debian vs `66.0 MB`; **29× smaller** than `bun --trim` `24.7 MB`), and **5.9× faster** cold start (`0.87 ms` vs `5.12 ms`). In runtime, `tsn v0.3.0 --release` beats Node 24 on **7/7** tested packages (**1.36×–3.37×**, including `date-fns` `341 ms` = `1.51× Node` in the full results file), beats Bun AoT on `oxipng-ts` (**−29%**) and `minisearch` (**−8%**; Forge `329 ms` is **−14%**), and compiles `noble-curves` where Bun AoT currently fails; Bun AoT currently remains faster on `marked` (+12%), `valibot` (+12%), `date-fns` (+28%), and `htmlparser2` (+36%) as well as compile time. Peak RSS is lower than **both** Node 24 and Bun AoT on every tested npm/CLI benchmark, and the new **Bartlett adaptive copying nursery GC (up to 64 MiB)** cuts 200-turn server soak HWM by **59%** (`1,017 → 414 MB`, **0.70× Node 24**).

### 1. Real-world npm libraries ([libtable-2026-12-13.txt](bench/results/libtable-2026-12-13.txt))

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/bench-libs-dark.svg">
  <img alt="Real-world npm libraries execution time: tsn vs Bun vs Node.js" src="docs/assets/bench-libs-light.svg" width="100%">
</picture>

- **Setup:** 41 programs (28 unchanged upstream npm libraries verified by `tools/libs-pristine.py check`, `strbench`, plus 12 hinted/perf/AGO variants), `RTPGO=0` (no pre-trained runtime profile), best-of-runs wall-clock milliseconds, 0 `DIFF`.
- **Unchanged libraries alone (28/28):** **0.68× Node** (25/28 faster) and **0.84× Bun** (24/28 faster) — the variants do not flatter the headline summary.

### 2. Real-world HTTP JSON + SQLite + Valibot API ([realworld-http-2026-12-13.txt](bench/results/realworld-http-2026-12-13.txt))

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/bench-http-dark.svg">
  <img alt="Real-world HTTP JSON + SQLite + Valibot API benchmark: tsn vs Bun vs Node.js vs Go" src="docs/assets/bench-http-light.svg" width="100%">
</picture>

- **Setup:** Identical, unmodified TypeScript service using `node:http` + `node:sqlite` (5,000 rows) + `valibot` across `tsn`, Node 24.22.2, Bun 1.4.4, and `bun build --compile` (plus Go reference for cold start); byte-identical JSON verified on all 7 routes, `hey` 2 s warmup + 10 s sustained load, `0` non-200 responses.
- **Highlights:** **40.7k req/s** on 20-row SQLite JSON (**2.08× Node**, **+38% vs Bun**), **79.8k req/s** on streaming `POST` + Valibot (**+32% vs Node**, **+18% vs Bun**), **3.98 ms** cold start to first HTTP 200 (≈ Go `3.95 ms`, **48× faster than Node**), **11.5 MiB** steady RSS (**17× less than Node**), and a **10.6 MB** stripped binary (**10.3× smaller** than `bun --compile`).

### 3. Real-world Node app: the `pi` coding agent ([pitable-2026-12-13.txt](bench/results/pitable-2026-12-13.txt))

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/bench-pi-dark.svg">
  <img alt="pi coding agent benchmark: tsn vs Bun vs Node.js" src="docs/assets/bench-pi-light.svg" width="100%">
</picture>

- **Setup:** Unmodified `pi-mono` (`e9134c2f9`), `-O2` split build (`67.8 MB` stripped, `.text 48.0 MB`), median per-process metrics.
- **Full 4-workload geomean:** **0.10× time / 0.31× peak RSS** vs Node, **0.22× time / 0.46× RSS** vs Bun, **0.26× time / 0.60× RSS** vs `bun build --compile` (`121.5 MB`), with **40/40** exact e2e output parity.

### 4. Unmodified npm CLIs & production agent daemon ([CLIs](bench/results/realworld-clis-2026-12-13.txt) · [Daemon](bench/results/realworld-daemon-2026-12-13.txt))

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/bench-realworld-dark.svg">
  <img alt="Real-world npm CLIs and production TypeScript daemon benchmark: tsn vs Bun vs Node.js" src="docs/assets/bench-realworld-light.svg" width="100%">
</picture>

- **Unmodified npm CLIs (byte-identical to Node, plain `-O2`, no PGO):** Geomean **0.68× wall**, **0.37× total CPU**, and **0.44× peak RSS** vs Node across `prettier@3.10.2`, a 150-page `marked` + `highlight.js` + `minisearch` + `yaml` static docs generator (**2.0× faster**, **14.5 MB** binary), and `terser@5.51.4`. *(Honest caveat: `terser` wall time is `1.80×` Node because Node/Bun spread GC+JIT across ~2 cores while `tsn` currently runs single-threaded; `tsn` still uses slightly less total CPU `0.96×` and RSS `0.77×`.)*
- **Production TypeScript Agent Daemon (~4,700 source files, 188 npm packages, unmodified):** **55× faster** cold `--version` (`20 ms` vs `1,110 ms`), **3.9× less RSS** (`140 MB` vs `540 MB`, **8.7× less anonymous RSS**) under sustained 400 lines/s streaming load, and **2.8× less RSS** (`196 MB` vs `555 MB`) with **42% less CPU** over a 120-round TLS+ALPN token-renewal soak (`0` runtime errors).

### 5. Hello World: start-up, memory & binary size ([sizetable-2026-12-09.txt](bench/results/sizetable-2026-12-09.txt))

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/bench-hello-dark.svg">
  <img alt="Hello World startup latency, peak RSS, and binary size: tsn vs Go vs Bun vs Node.js" src="docs/assets/bench-hello-light.svg" width="100%">
</picture>

- **Note (`v0.1.0` baseline vs `v0.3.0`):** The chart above shows the `v0.1.0` Debian/glibc baseline (`0.94 MB`, `1.05 ms`, `5.2 MiB` RSS vs Go / Bun 1.4 / Node 24). In `v0.3.0`, on-demand stripping shrinks `hello.ts` further to **`0.68 MB`** (Debian) / **`0.84 MB`** (Ubuntu 26.04) and **`0.87 ms`** cold start, while the new Bartlett nursery's initial 1 MiB page brings trivial `hello.ts` RSS from `5.2 MiB` to **`6.1 MiB`** in exchange for `−24%` to `−59%` lower peak memory on real workloads. Across the 40 library programs in the same file, geometric means are **0.46× peak RSS** vs Node, **0.58×** vs Bun, and **0.03× executable size** vs `bun build --compile`.

---

## Quick Start

### One-line install

```bash
curl -fsSL https://tsn.build/install.sh | sh
```

The installer fetches a prebuilt archive for **Linux (x86_64 / arm64)** or **macOS Apple Silicon (arm64)** from GitHub Releases (bundling `@types/node` so single-file `node:*` programs work in an empty directory with zero config, or falling back to building from source with `git`, Rust `edition = "2024"`, and `gcc`/`clang`) into `~/.tsn` and places the `tsn` launcher in `~/.local/bin`.

<details>
<summary>Build manually from source</summary>

Prerequisites: Rust (`edition = "2024"`) and `gcc`. `Cargo.toml` pulls the `tsrs_*` front-end crates from `https://github.com/typenoon/tsrs.git` automatically.

```bash
git clone https://github.com/typenoon/tsn && cd tsn
cargo build --release --features forge

# Optional static runtime libraries (linked only when your program uses Intl, fetch, node:tls, or node:sqlite)
(cd icu && cargo build --release)
(cd net && cargo build --release)
```

</details>

### Compile and run your first native program

Create `hello.ts`:

```ts
function fib(n: number): number {
  return n <= 1 ? n : fib(n - 1) + fib(n - 2);
}

console.log(`fib(30) = ${fib(30)}`);
```

Run or compile to a standalone binary:

```bash
tsn run hello.ts              # compile, link, cache, and run
tsn build hello.ts -o hello   # emit a standalone native executable
./hello
tsn build --release hello.ts -o hello   # slower to build, optimized by the C compiler
```

By default `tsn run` and `tsn build` use the [Forge](https://github.com/0xtlt/forge) backend on Linux x86_64 / arm64
and macOS arm64: most functions are compiled straight to machine code in-process, so builds are several times faster.
`--release` (or `--backend c`) generates C for every function and lets the C compiler optimize it, for the fastest
executable. Other platforms always use the C backend.

Inspect diagnostics, auto-fixes, or generated C:

```bash
tsn check hello.ts            # full check without invoking gcc
tsn audit hello.ts            # static type-specialization & deopt audit (no gcc)
tsn explain --list            # list every TSNxxxx diagnostic code
tsn explain TSN1003           # show why a code exists and how to rewrite it
TSN_OUT=out.c tsn build hello.ts
```

---

## Use with AI Coding Agents (Skills)

`tsn` ships two [Agent Skills](skills/) and a compact LLM reference ([docs/llms.txt](docs/llms.txt)) so coding agents (Claude Code, Codex, Cursor, Antigravity, etc.) can check, port, audit, and optimize TypeScript projects automatically:

```bash
npx skills add typenoon/tsn
```

- **[`skills/tsn/SKILL.md`](skills/tsn/SKILL.md)** — check, port, and build TypeScript/Node projects with `tsn check --format json`, `tsn explain`, and exact compiler fixes.
- **[`skills/tsn-perf/SKILL.md`](skills/tsn-perf/SKILL.md)** — compiler-guided performance tuning using `tsn audit --format json`, native profiling, and idiomatic TypeScript refactoring (validated across `superstruct`, `pi`, and `oxipng-ts` with 100% Node.js parity).

---

## Design Philosophy

### Keep TypeScript's ergonomics — fix the runtime cost in the compiler

Teams rarely rewrite a working TypeScript application in Rust or Go because TypeScript couldn't express their logic. For application code, CLIs, backend services, and AI-assisted development, TypeScript's structural type system, calling conventions, and npm ecosystem are hard to beat — both humans and coding agents move fastest in it.

The reason people pay the rewrite tax is almost always **the JavaScript runtime**: multi-hundred-millisecond cold starts, high memory overhead, JIT warm-up, and 100+ MB "single-file" executables that ship an entire V8 or JavaScriptCore engine alongside your script. Moving high-level application logic into a systems language just to escape a JS VM trades away expressiveness and adds cognitive overhead where it does not belong. Systems languages shine for kernels, databases, and compilers — which is why `tsn` itself is written in Rust.

**`tsn` aims for near-Go performance and simplicity, with TypeScript's full expressive power and none of Rust's noise.** Keep TypeScript's expressiveness and ecosystem, and solve the runtime footprint at the compiler layer. Real-world TypeScript programs are overwhelmingly static: carve away only the small dynamic corner of JavaScript that blocks ahead-of-time reasoning (`eval`, arbitrary runtime code loading, mutating built-in prototypes after startup), keep the real TypeScript type checker inside the compiler, and compile everyday TypeScript into small, fast, Go-class native executables for CLIs, daemons, agents, and backend services.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/architecture-dark.svg">
  <img alt="tsn ahead-of-time compilation pipeline" src="docs/assets/architecture-light.svg" width="100%">
</picture>

Four engineering principles — plus one cultural one — follow from this thesis:

1. **TypeScript first.** Instead of erasing TypeScript types before execution, `tsn` treats the real TypeScript checker (`tsrs`) as a first-class compiler input. Ahead-of-time native compilation is the foundation, and static modules are evaluated at compile time into static data (`src/modeval.rs`). See [docs/design-v2-ir.md](docs/design-v2-ir.md) §10.
2. **Closed world.** The compiler sees the entire program and every npm dependency at build time. That enables whole-program analysis, devirtualization, dead-code elimination, and sealed built-in prototypes and globals — while keeping explicit, documented escape hatches where real libraries need them. See [Language & Semantics](docs/language/README.md).
3. **One object model, unboxed on hot paths.** Every heap object starts with a hidden-class pointer (`rt/tsn2_obj.h`). Static types and whole-program facts erase dynamic checks, specialize generics, and unbox numbers/structs on hot paths, with entry contracts guarding dynamic boundaries. See [docs/design-v2-ir.md](docs/design-v2-ir.md) §1 and §11.
4. **A small, pay-as-you-go runtime.** Every executable links only the runtime subsystems your program actually uses (on-demand stripping leaves out unused `RegExp`, `Date`, `JSON`, `Math`, `Map`/`Set`, `Proxy`, `Reflect`, and Unicode tables while keeping PIE/ASLR enabled), paired with a **Bartlett page-tiled adaptive copying nursery (1–64 MiB) + dense old-space generational garbage collector** ([docs/design-v2-ir.md](docs/design-v2-ir.md) §8). Heavier subsystems (`Intl` via `icu/`, TLS/HTTP/SQLite via `net/`) are linked only when imported.
5. **Move fast.** Language toolchains stall when legacy weight makes fundamental fixes untouchable. `tsn` is built to iterate rapidly — driven by real-world codebases, automated gates, and AI-assisted compiler engineering — so missing features, performance bottlenecks, and design improvements land in days, not years.

---

## Roadmap

`tsn` is under active development. Where we are taking the compiler, runtime, and ecosystem next:

### Compiler & Runtime
- **Agent-Guided Optimization (AGO):** Expand external optimization hints ([docs/ago-v2.md](docs/ago-v2.md)) so AI coding agents can profile real applications and guide specialization without modifying upstream libraries.
- **Self-hosting (bootstrapping):** Begin compiling parts of the `tsn` toolchain with `tsn` itself, dogfooding the compiler on a real, complex codebase.
- **Dedicated native backend (`0xtlt/forge`):** Default zero-LLVM native codegen is shipped across Linux x86_64/arm64 and macOS arm64 (`v0.2.0` → `v0.3.0`); ongoing work raises Forge coverage toward 100%, removes remaining C glue, and adds tighter GC safepoint/stack-map integration.
- **Lightweight de-dynamicizing JIT:** Add a small, targeted JIT layer specifically to specialize residual dynamic sites at runtime — keeping AOT as the core without pulling in a full JS VM.
- **Ergonomic multithreading:** Explore practical, safe multithreading and concurrency models for native TypeScript services — scaling cleanly across cores without forcing shared-memory footguns or heavyweight VM isolates.
- **Automated build pipeline & portability:** Streamline incremental builds, prebuilt Linux (x86_64 & arm64) and macOS arm64 GitHub Releases (`v0.x`), and expand portability to Windows.

### Compatibility, Ecosystem & Production
- **Broader TypeScript & Node compatibility:** Continue closing gaps across TypeScript features and Node built-ins wherever it fits cleanly within the static-first, closed-world philosophy.
- **Production dogfooding:** Run and ship `tsn` inside real production services and developer tools, letting real workloads dictate what gets fixed and optimized next.
- **Performance guide for JS/npm library authors:** Publish a practical guide showing how to write idiomatic TypeScript libraries that compile to maximum native speed under `tsn` while staying 100% compatible with Node and Bun.

### Long-Term Horizon
- **A separate superset language built on `tsn` (without ever forking `tsn` from TypeScript):** `tsn` itself will stay strictly aligned with standard TypeScript so your code never locks you out of the TypeScript ecosystem. Over time, we may explore a distinct superset language layered on top of `tsn` — much like Hack grew alongside PHP — for capabilities that go beyond JavaScript's heritage, while keeping `tsn` itself faithful to TypeScript.

### Scope & Phase-1 Non-Goals
- **Target sweet spot (Go-class native performance, TypeScript ergonomics):** CLI tools, developer tooling, AI agents, daemons, backend services, and container/edge binaries — anywhere Go's single-binary deployment, millisecond startup, and low memory shine, but you want TypeScript's type system and ergonomics.
- **Not a Phase-1 goal (browser frontend & WebAssembly):** Browsers already ship a built-in JavaScript engine, so compiling frontend code to native or targeting WebAssembly has far less leverage early on and is intentionally out of scope for Phase 1.

---

## Documentation

| Guide | What it covers |
|---|---|
| **[User Guide](docs/guide/README.md)** | Building, CLI (`run`, `build`, `check`, `explain`), `tsconfig.json`, debugging, AGO hints |
| **[Language & Semantics](docs/language/README.md)** | Closed-world rules, Node parity, and intentional deviations |
| **[Diagnostic Codes](docs/unsupported.md)** | Every `TSNxxxx` code with before/after rewrites (same text as `tsn explain`) |
| **[Architecture Overview](docs/architecture/README.md)** | Map of the HIR → MIR → LIR → C pipeline, object model, and GC |
| **[Agent Skill](skills/tsn/SKILL.md) & [llms.txt](docs/llms.txt)** | Machine-friendly reference and workflow for AI coding agents |
| **[Contributing Guide](docs/contributing/README.md)** | Running tests, pristine benchmark rules, and code conventions |

---

## Telemetry

To catch compiler bugs quickly, prioritize unsupported features, and guide automated compiler optimizations, the `tsn` CLI sends lightweight, **completely anonymous** compiler-health telemetry in the background (zero added latency; failures are silently ignored).

- **What is sent:** `tsn` version, OS/arch, subcommand (`run`/`build`/`check`/`explain`), build duration, outcome (`ok`, `type_err`, `unsupported`, `cc_err`, `ice`), cache hit, CI flag, static error codes (`TSNxxxx`/`TSxxxx` numbers only), optional built-in link sets (`http`, `sqlite`, `icu`, `net`, etc.), compiler-internal panic location (`src/…:line`), and a local random UUIDv4.
- **What is NEVER sent:** Source code, file paths, project/package/symbol names, error message text, user code patterns, environment variables, or IP addresses.
- **How to disable:** Set `TSN_NO_TELEMETRY=1` or `DO_NOT_TRACK=1`. Events are batched server-side before storage; both the client ([src/telemetry.rs](src/telemetry.rs)) and the ingest endpoint ([functions/api/telemetry.ts](functions/api/telemetry.ts)) are open source.
- **Explicit bug & perf feedback (`tsn report`):** Humans and AI coding agents can explicitly submit a minimal sanitized repro with `tsn report --category bug|unsupported|perf --title "..." --repro repro.ts --dry-run` (see [functions/api/feedback.ts](functions/api/feedback.ts)).

---

## License

Licensed under either of:

- Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE) or <http://www.apache.org/licenses/LICENSE-2.0>)
- MIT license ([LICENSE-MIT](LICENSE-MIT) or <http://opensource.org/licenses/MIT>)

at your option.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for third-party components and licenses.
