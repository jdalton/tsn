---
name: tsn
description: Compile, type-check, debug, and optimize TypeScript/Node projects into native executables with tsn. Use when building a TypeScript app or CLI with tsn, resolving TSNxxxx diagnostics, porting a Node codebase to tsn, or tuning native performance with AGO hints.
---

# tsn — Native Ahead-of-Time TypeScript Compiler

`tsn` compiles a closed-world subset of TypeScript directly to native executables via C (no JS VM, no JIT). Programs compiled by `tsn` aim for byte-identical behavior with Node while running faster than Node and Bun with small standalone binaries and ~1 ms startup.

## Core Workflow

1. **Check before building** — run the full type checker and compiler pipeline without invoking `gcc`:
   ```bash
   tsn check <entry.ts | tsconfig.json>
   tsn check --format json <entry.ts>   # structured diagnostics for automated fixes
   ```
   Exit codes: `0` = ok, `1` = diagnostics, `2` = internal compiler error.

2. **Explain any diagnostic code** — every `TSNxxxx` error has a built-in explanation and before/after rewrite:
   ```bash
   tsn explain TSN1003
   tsn explain --list
   ```

3. **Run or build a native executable**:
   ```bash
   tsn run <entry.ts> [-- args...]          # compile, link, content-cache, run
   tsn run --watch <entry.ts>               # recompile & rerun on change
   tsn build <entry.ts> -o <output-binary>  # emit standalone native binary
   ```

4. **Inspect generated C** (for debugging or performance profiling):
   ```bash
   TSN_OUT=out.c tsn build <entry.ts>
   ```

## Handling Diagnostics (`TSNxxxx` & `TSxxxx`)

- **`--format json`** outputs a single deterministic JSON object containing `code`, `file`, `line`, `col`, `end`, `message`, `reason`, `help`, and `fix` (exact text replacements when available). Apply exact `fix` edits first, then re-run `tsn check`.
- **`TSN1xxx` (closed-world design rules)**:
  - No `eval` (`TSN1003`), no `with`, and no dynamic `import()` of statically unknown paths. Replace with static `import` maps or explicit dispatch tables.
  - Built-in prototypes and globals (except `process` and `console`) are sealed at runtime. If a dependency patches a built-in prototype dynamically, prefer removing the monkey-patch or pass `TSN_V2_OPT=-seal`.
- **`TSN2xxx` (currently unsupported TypeScript constructs)**:
  - Run `tsn explain <code>` for the idiomatic static rewrite.
- **`TSxxxx` (TypeScript type errors in third-party code)**:
  - For unmodified third-party packages with loose types, pass `"noCheck": true` in `tsconfig.json` or `TSN_NO_TYPECHECK=1`.

## Porting Real Node Projects

- Ensure `icu/` (`libtsn_icu.a`) and `net/` (`libtsn_net.a`) are built if the project uses `Intl`, `fetch`, `node:tls`, `node:https`, or `node:sqlite`. They are linked automatically only when referenced.
- Verify behavioral parity by diffing stdout/stderr against `node`:
  ```bash
  diff -u <(node app.ts) <(./app)
  ```
- Uncaught runtime errors automatically print Node-style TypeScript stack traces (`file.ts:line:col`) even in stripped binaries.
- If a program relies on exact Node cyclic-module TDZ initialization order, build with `TSN_V2_MODULE_INIT=strict`.

## Performance Tuning

- `tsn` eliminates boxing and dynamic checks automatically wherever static types and closed-world facts prove an object's shape or scalar type.
- Avoid unnecessary `any`, mixed-type arrays, or dynamic property deletion on hot paths; concrete interfaces, typed arrays (`Uint8Array` / `Float64Array`), and monomorphic shapes compile to direct unboxed C operations.
- For third-party libraries whose source you do not want to edit, use **AGO (Agent-Guided Optimization)** hint files (`docs/ago-v2.md`) to supply targeted specialization hints without touching upstream code.

## Reference Docs

- Compact reference: `docs/llms.txt`
- Full CLI & debugging guide: `docs/guide/README.md`
- Language & closed-world semantics: `docs/language/README.md`
- All diagnostic codes & rewrites: `docs/unsupported.md`
