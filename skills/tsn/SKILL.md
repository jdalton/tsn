---
name: tsn
description: Compile, type-check, debug, and optimize TypeScript/Node projects into native executables with tsn. Use when building a TypeScript app or CLI with tsn, resolving TSNxxxx or TSxxxx diagnostics, or porting a Node codebase to tsn.
---

# tsn — Native Ahead-of-Time TypeScript Compiler

`tsn` compiles a closed-world subset of TypeScript ahead-of-time to native executables (no JS VM). Default `tsn run`/`tsn build` uses the fast zero-LLVM `0xtlt/forge` native backend; `--release` uses the optimizing C `-O2` backend for maximum runtime speed and smallest stripped PIE binaries. Programs compiled by `tsn` aim for byte-identical behavior with Node while delivering sub-millisecond startup, low memory (Bartlett adaptive copying nursery GC), and small standalone binaries.

## Core Workflow

1. **Check before building** — run the full type checker and compiler pipeline without invoking `gcc`/`clang`:
   ```bash
   tsn --version
   tsn check <entry.ts | tsconfig.json | dir>
   tsn check --format json <entry.ts>   # deterministic JSON on stdout
   ```
   Exit codes: `0` = ok, `1` = diagnostics/compile errors, `2` = CLI/config/internal error.

2. **Explain any diagnostic code** — every `TSNxxxx` error has a built-in explanation and before/after rewrite:
   ```bash
   tsn explain TSN1003
   tsn explain --list
   ```

3. **Run or build a native executable**:
   ```bash
   tsn run <entry.ts> [-- args...]                  # fast Forge backend, content-cached, run
   tsn run --watch <entry.ts>                       # recompile & rerun on change
   tsn build <entry.ts> -o <output-binary>          # fast standalone native binary (Forge)
   tsn build --release <entry.ts> -o <output-bin>   # C -O2 optimized binary (use for benchmarks/prod)
   tsn build --release --strip <entry.ts> -o <out>  # + stripped: the smallest binary (README's sizes)
   ```
   Note: prebuilt releases ship precompiled runtime objects + bundled `@types/node` so single-file `node:*` scripts work out of the box in an empty directory, where a standalone `.ts` file is an ES module (`import.meta.url`, `import.meta.dirname`, top-level `await`); re-running an unchanged program is an instant content-hash cache hit (~3 ms).

4. **Inspect generated C** (for debugging or profiling):
   ```bash
   TSN_OUT=out.c tsn build <entry.ts>
   ```

## Recommended `tsconfig.json` (for Node built-ins & `.ts` imports)

When passing an entry `.ts` file directly (`tsn check src/index.ts`), `tsn` discovers `node_modules/@types` automatically and stops upward `tsconfig.json` search at `package.json` / `.git`.
When passing a `tsconfig.json` or directory (`tsn check .`), include `"types": ["node"]` (if using `node:*` built-ins with `@types/node`) and `"allowImportingTsExtensions": true` (if importing `.ts` files directly for `node` parity):

```json
{
  "compilerOptions": {
    "strict": true,
    "target": "esnext",
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "types": ["node"],
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

## Handling Diagnostics (`TSNxxxx` & `TSxxxx`)

- **`--format json`** prints a single deterministic JSON object on `stdout` (including on `exit 0`):
  ```json
  {"version":1,"diagnostics":[...],"errors":0,"warnings":0,"omitted":0}
  ```
  Each diagnostic item carries `code`, `severity`, `file`, `line`, `col`, `end`, `message`, and optional `reason`, `help`, `docs`, and `fix` (exact text replacements when available). Apply exact `fix` edits first, then re-run `tsn check`.
- **`TSN1010` (`__dirname`, `__filename`)** (TypeScript files only; a `.js` file Node runs as CommonJS keeps them): tsn has no CommonJS wrapper. Use `path.dirname(fileURLToPath(import.meta.url))` or `import.meta.dirname` (`tsn explain TSN1010`).
- **Closed-world runtime boundaries (`eval`, `new Function`, runtime-computed `import()`)**:
  - To avoid breaking third-party npm packages that contain unreachable dynamic feature probes, `eval`, `new Function`, and runtime-computed `import()` compile cleanly and throw `EvalError` or `ERR_TSN_UNSUPPORTED` only if executed at runtime. Replace executed dynamic calls with static `import` maps or explicit dispatch tables (`tsn explain TSN1003` / `TSN1006`).
  - Built-in prototypes and globals (except `process` and `console`) are sealed unless visibly patched at top level or built with `TSN_V2_OPT=-seal`.
- **`TSxxxx` (TypeScript type errors in third-party code)**:
  - For unmodified third-party packages with loose types, set `"noCheck": true` in `tsconfig.json` or `TSN_NO_TYPECHECK=1`.

## Porting Real Node Projects

- `icu/` (`libtsn_icu.a`) and `net/` (`libtsn_net.a`) are linked automatically only when your program imports `Intl`, `fetch`, `node:tls`, `node:https`, or `node:sqlite`.
- Verify behavioral parity by diffing stdout/stderr against Node 24:
  ```bash
  diff -u <(node src/index.ts) <(./app)
  ```
- Uncaught runtime errors print Node-style TypeScript stack traces (`at fn (file.ts:line:col)`) in default builds (note: running `strip` removes DWARF `.debug_line` frames while shrinking the executable).
- If a program relies on exact Node cyclic-module TDZ initialization order, build with `TSN_V2_MODULE_INIT=strict`.

## Performance Tuning

- `tsn` eliminates boxing and dynamic checks automatically wherever static types and closed-world facts prove an object's shape or scalar type.
- Avoid unnecessary `any`, mixed-type arrays, or dynamic property deletion on hot paths; concrete interfaces, typed arrays (`Uint8Array` / `Float64Array`), and monomorphic shapes compile to direct unboxed C operations.
- For third-party libraries whose source you do not want to edit, see the AGO (Agent-Guided Optimization) guide for external specialization hints.

## Reporting Bugs, Unsupported Features & Perf Gaps (`tsn report`)

When you encounter an internal compiler error (`TSN9001`), a C compiler failure, a stdout/behavior mismatch vs Node, a missing API (`ERR_TSN_UNSUPPORTED`), or a missing compiler optimization, **ask the project owner / user for permission first** before sending anything outside their machine.

Once the user approves:
1. Minimize the issue to a small standalone repro (≤ 8 KiB) with **zero proprietary source code, secrets, credentials, or internal paths**.
2. Inspect the exact JSON payload with `--dry-run` and confirm it is clean.
3. Submit to the `tsn` team (`https://tsn.build/api/feedback`):

```bash
# 1. Preview exact payload first (nothing sent)
tsn report --category bug --title "Short summary" --code TSN9001 --repro repro.ts --dry-run

# 2. After user approval, submit without --dry-run (categories: bug | unsupported | perf | other)
tsn report --category unsupported --title "Intl compact + maximumFractionDigits" --code ERR_TSN_UNSUPPORTED --repro repro.ts
tsn report --category perf --title "Loop helper not inlined for Uint8Array" --code TSNP002 --repro repro.ts --body "tsn audit summary + Node vs tsn timings"
```

## Reference Docs

- Compact LLM reference: https://tsn.build/llms.txt
- Full CLI & debugging guide: https://github.com/typenoon/tsn/blob/main/docs/guide/README.md
- Language & closed-world semantics: https://github.com/typenoon/tsn/blob/main/docs/language/README.md
- All diagnostic codes & rewrites: https://github.com/typenoon/tsn/blob/main/docs/unsupported.md (or offline: `tsn explain --list`)
- AGO hints guide: https://github.com/typenoon/tsn/blob/main/docs/ago-v2.md
