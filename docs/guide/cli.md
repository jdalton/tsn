# CLI & build modes

tsn has a one-command driver (`tsn run`, `tsn build … -o`) and a lower-level mode that only writes C (`tsn build <project>` without `-o`).

## Commands

```text
tsn run   [options] <entry.ts | tsconfig.json | dir> [--] [args...]
tsn build [options] <entry.ts | tsconfig.json | dir> -o <executable>
tsn build <entry.ts | tsconfig.json | dir>                  # write the C only ($TSN_OUT, default out.c)
tsn check [--format json] <entry.ts | tsconfig.json | dir>
tsn explain <TSNxxxx | --list>
```

Sources: `USAGE` and `main` in `src/driver.rs`, and the dispatch at the top of `main_inner` in `src/main.rs`. For the project argument, see [tsconfig.md](tsconfig.md#what-the-project-argument-can-be).

---

## `tsn run` and `tsn build -o`

`tsn run` compiles the project to C, compiles and links the C with `tools/v2-rtpgo-cc.sh`, caches the executable by a content fingerprint, and runs it. `tools/v2-rtpgo-cc.sh` links the prebuilt, profile-optimized runtime unit when `rt/prof/` has a profile matching the program's runtime configuration and GCC version; otherwise it compiles the program as one file (`src/driver.rs`). A later `tsn run` with no change finds the cached executable and starts it at once.

| Option | Meaning |
|---|---|
| `-o <file>` | (`build`) Write the executable instead of running it. |
| `--watch`, `-w` | (`run`) Rebuild and rerun when a source file changes. |
| `--no-cache` | Always rebuild. |
| `--release` | The C backend, optimized by the C compiler: slower to build, smaller and faster to run. |
| `--strip` | (`build`) Strip the executable after linking (`strip -x` on macOS, `strip` on Linux). A missing `strip` is a warning: the executable is complete, only larger. |
| `--backend c\|forge` | The code generator. The default is Forge where it is available (Linux x86_64/arm64, macOS arm64); `--release` always builds with the C backend. |
| `--cc-flag <F>` | Pass `F` to the C compiler. Can be repeated. |
| `--format json` | Diagnostics as JSON. |
| `--max-errors <N>` | Print at most N diagnostics. The default is 200, and 0 means no limit (`src/diag/mod.rs`). |
| `--color always` | Force colored diagnostics. Any other value turns color off. By default, color is on for a terminal when `NO_COLOR` is unset (`src/diag/mod.rs`). |
| `-v`, `--verbose` | Say what the driver does (cache hit, build, link) on stderr. |

Everything after the entry belongs to the program, and a leading `--` is dropped:

```bash
tsn run app.ts -- --port 8080
```

> **Cache note.** The cache records the files the build read. A new file that changes how an import resolves goes unnoticed until one of the recorded files changes. For example, adding `./a.ts` next to an `./a/index.ts` that was being used has no effect until then. Pass `--no-cache` once in that case (`src/driver.rs`, module comment).

---

## Split builds (`TSN_V2_SPLIT`)

`TSN_V2_SPLIT=<dir>` writes the program as multiple C translation units instead of one file. The C compiler then runs in parallel, and an edit recompiles only the units whose text changed (`src/emit_c_split.rs`, module comment):

- There is one unit per source module. A module whose C is over 4 MiB (`SPLIT_BYTES`) is split into 2^n parts by a hash of each function's id.
- `main.c` holds `main` and the static string intern table. The runtime is one more unit (`rt/tsn2_rt.c`), compiled once.
- A generated `Makefile` compiles changed units in parallel and links `prog`. Files are only rewritten when their text changes.

```bash
TSN_V2_SPLIT=build/units tsn build tsconfig.json
make -C build/units -j RT="$PWD/rt" LIBS="$(tools/v2-libs.sh build/units/main.c)"
./build/units/prog
```

Split builds link non-PIE by default on Linux x86-64 so that start-up performs no relocations. `TSN_V2_PIE=1` builds a PIE instead (`src/emit_c_split.rs`, `makefile`; [design-v2-ir.md](../design-v2-ir.md) §10.1).

---

## Compiling the C yourself

`tsn build <project>` without `-o` writes the C to `$TSN_OUT`, `out.c` by default:

```bash
TSN_OUT=out.c tsn build tsconfig.json
tools/v2-rtpgo-cc.sh out.c prog     # what the driver does; extra gcc flags may follow
```

When there is no matching runtime profile, the script runs `gcc -O2 -w -I rt -o prog out.c <libs> -lm`, where `<libs>` is what `tools/v2-libs.sh out.c` prints. `V2_RTPGO=0` forces that one-file build.

---

## `tsn check`

`tsn check` runs the full compiler pipeline (type check, lowering, whole-program prediction and lowering checks, reporting every error) without writing C or running a C compiler (`src/main.rs`).

```bash
tsn check tsconfig.json
tsn check --format json tsconfig.json
```

---

## `tsn explain`

Each tsn diagnostic has a stable `TSNxxxx` code. The explanations are [docs/unsupported.md](../unsupported.md), built into the binary (`src/diag/catalog.rs`).

```bash
tsn explain --list
tsn explain TSN2001
```
