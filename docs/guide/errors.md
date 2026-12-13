# Common errors & diagnostics

Every compile-time diagnostic has a stable code. `TS<n>` codes are TypeScript's own type errors, and `TSN<n>` codes are tsn's ([docs/unsupported.md](../unsupported.md)).

```bash
tsn explain --list     # every TSN code with its title
tsn explain TSN2001    # one entry: what, why, the general rewrite, a before/after
```

The explanations are the text of [docs/unsupported.md](../unsupported.md), built into the `tsn` binary (`src/diag/catalog.rs`). `tsn check --format json` gives diagnostics in machine-readable form.

---

## Code ranges

| Code | Meaning |
|---|---|
| `TS<n>` | A TypeScript type error from the checker. tsn refuses to compile a program that does not type-check (unless `"noCheck": true` or `TSN_NO_TYPECHECK=1`; see below). |
| `TSN1xxx` | **Deliberately unsupported**: a design decision, not a backlog (for example `TSN1003` `eval` / `new Function`, `TSN1006` `import()` of an unknown module). |
| `TSN2xxx` | **Not supported yet**: the program is valid, but tsn cannot yet compile it byte-identically to Node. |
| `TSN3xxx` | A project or input error (`TSN3001`). |
| `TSN9xxx` | A compiler bug: `TSN9001` internal compiler error, `TSN9002` debug self-check failed. |

---

## Common problems

### 1. Type errors in third-party code

**Symptom:** `tsn build` stops with `TSxxxx` errors in a library written for an older TypeScript.

**Fix:** add `"noCheck": true` to `tsconfig.json`, or set `TSN_NO_TYPECHECK=1`. The program is then built despite the errors, and tsn takes no type facts from the files that have them (`src/main.rs`, comment above `no_check`).

### 2. A "not supported" error at run time

A few unsupported constructs sit on code paths that programs guard with their own fallback. These are not refused at compile time. Instead, the compiled code throws an `Error` with `code` `"ERR_TSN_UNSUPPORTED"` when it reaches them (`rt/tsn2_exc.h`), so the program behaves as it would on a platform without the feature. `new Function(...)` with a string not known at compile time is one example.

**Fix:** if the error comes from a feature probe, such as a library checking whether `new Function` works, the library's fallback path is the intended behavior (see [Language & Semantics](../language/README.md#5-code-from-strings-new-function-eval)). Otherwise, change the code as the matching `tsn explain` entry suggests.

### 3. A closed-world error, exit status 70

**Symptom:** a compiled program stops with status 70 and a message like this:

```text
tsn: tsn's closed world does not allow changing property 'k' of built-in object X at run time (<how>); build with TSN_V2_OPT=-seal if that is needed
```

**Why:** tsn seals the built-in prototypes, constructors and built-in globals while the program's modules run. `process` and `console` are not sealed. Writes the compiler can see in the source are allowed, and so is a fixed whitelist. See [Language & Semantics](../language/README.md#2-built-in-objects-are-sealed).

**Fix:**

- Write the patch as a plain, visible statement, such as `Array.prototype.k = …` or `Object.defineProperty(X.prototype, "k", …)` where `X` is a global name. Avoid going through an alias.
- Or build with `TSN_V2_OPT=-seal`.
- To see every such write in one run instead of stopping at the first, run the program with `TSN2_CLOSED_COUNT=1` (`rt/tsn2_closed.h`).

### 4. "the C compiler failed on the generated code"

`tsn run` / `tsn build -o` print this, keep the generated C, and exit with status 2 (`src/driver.rs`). Invalid generated C is always a tsn bug (unless an optional static library from `icu/` or `net/` has not been built yet — see [Installation & building](README.md#optional-static-libraries-icu-net)). Please report it with the program.
