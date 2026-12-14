# `tsconfig.json`

tsn uses tsrs (the Rust port of the TypeScript 7 checker) to read `tsconfig.json`, resolve modules and type-check the program.

## What the project argument can be

`tsn run`, `tsn build` and `tsn check` accept three kinds of project argument (`src/driver.rs`, `project_config`):

- **A directory.** tsn uses the `tsconfig.json` inside it. If there is none, that is an error.
- **A `tsconfig.json` file** (any file that is not `.ts`/`.mts`/`.cts`/`.tsx`).
- **A `.ts`, `.mts`, `.cts` or `.tsx` entry file.** tsn walks up from the file to the nearest `tsconfig.json`, then writes a small generated config into its cache (`<cache>/entry/<hash>.tsconfig.json`):
  - When a `tsconfig.json` was found, the generated config `extends` it, sets `"noEmit": true`, `"files": ["<entry>"]` and `"include": []`.
  - When none was found, it uses these defaults:

    ```json
    { "compilerOptions": { "strict": true, "target": "esnext", "module": "esnext", "moduleResolution": "bundler", "moduleDetection": "force", "allowImportingTsExtensions": true, "noEmit": true }, "files": ["<entry>"] }
    ```

    `module: esnext` + `moduleDetection: force` mean a standalone script is an **ES module**, as Node 24 treats a `.ts`/`.mts` file: `import.meta.url`, `import.meta.dirname` and top-level `await` type-check with no `tsconfig.json` at all, and `import … from "node:fs"` and `./other.ts` keep working (`moduleResolution: bundler` + `allowImportingTsExtensions`). There is no CommonJS wrapper, so `__dirname` / `__filename` are not defined and `tsn check` reports them (`TSN1010`) instead of letting the program fail with a `ReferenceError`.

  - Because the generated config lives in the cache, it also names the `node_modules/@types` directories found above the project (`typeRoots`) and the packages in them (`types`). The bundled `@types/node` comes last, so the project's own copy always wins. A project `tsconfig.json` that sets `typeRoots` itself keeps tsn out of it; one that sets `types` keeps its own list (tsn never writes over it) and still gets the bundled root, which is what makes `"types": ["node"]` without `typeRoots` resolve against the bundled copy instead of failing with `TS2591` (a list that does not name `node` is unaffected: `types` decides what is included).

## The entry module

When tsn compiles a `tsconfig.json`, the entry is the first of the config's root file names (`files`) that belongs to the program. If there is no such file, it is the first project file (`src/main.rs`). Everything else is reached from the entry through static imports and re-exports, and through the `require()` calls of CommonJS files (`src/compile.rs`, `module_order`).

## Options with tsn-specific behavior

| Option | What tsn does |
|---|---|
| `"noCheck": true` | Same as `TSN_NO_TYPECHECK=1`. The program is built even when the checker reports errors, which helps with a library written for an older TypeScript. tsn takes no type facts from the files that have errors. tsn removes the option before checking, so the checker still reports which files those are (`src/main.rs`, comment above `no_check`). |
| `strictNullChecks` | Runtime debug type checks (`TSN_V2_TYPES`) are only emitted for projects that enable `strictNullChecks` ([docs/v2-types.md](../v2-types.md)). |
| `typeRoots`, `types` | Only matter for an entry `.ts` argument, as described above. |

Every other option is read by tsrs. tsn writes no JavaScript, so emit options produce no output.

## CommonJS, UMD and JavaScript packages

- **CommonJS** files are rewritten as ES modules before compilation (`src/cjs/mod.rs`). Which files count as CommonJS follows Node's rules: `.cjs` files, and `.js` files whose nearest `package.json` says `"type": "commonjs"`. A `.js` file whose `package.json` says neither counts as CommonJS when the file has no ES module syntax. A `require("…")` with a literal specifier is resolved at compile time.
- **UMD** wrappers are handled in `src/cjs/umd.rs`.
- **Types that come only from `.d.ts` files** are not trusted as layout facts. Debug type checks (`TSN_V2_TYPES`) only test such values as "is an object" or "is a string" ([docs/v2-types.md](../v2-types.md)).

## `@types/node`

Programs that import `node:*` modules need `@types/node` so that the checker can type the imports. For an entry `.ts` file, tsn finds `node_modules/@types` above the project as described above. `tools/v2-try.sh` also accepts `TSN_TYPES_NODE` pointing to an existing `@types/node` directory.

## Limits

- **`import()` / `require()` of a module unknown at compile time** is refused (`TSN1006` in [docs/unsupported.md](../unsupported.md)). tsn compiles a closed world.
- See [Language & Semantics](../language/README.md) for the observable differences from Node.
