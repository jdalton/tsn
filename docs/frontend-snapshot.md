# TSNS v1 frontend snapshot

The opt-in Cargo example loads a tsconfig through the pinned tsrs compiler and checker. It writes one binary snapshot per process. Project syntax and semantic errors are data, so an editor or resolver can still walk a broken project. Configuration and I/O errors fail the command. The production compiler and CLI have no dependency on this example.

```sh
cargo run --locked --profile gate --example snapshot -- \
    tests/snapshot/project/tsconfig.json target/project.bin
```

A resolver can consume the specifier list without reading source text or traversing nodes.

```ts
import { readFileSync } from "node:fs";
import { readSnapshot } from "./compiler/ts/snapshot.ts";

const snapshot = readSnapshot(readFileSync("target/project.bin"));
for (let id = 0; id < snapshot.fileCount; id++) {
  const from = snapshot.string(snapshot.file(id).path);
  for (const spec of snapshot.specifiers(id)) {
    console.log(from, spec.loader, spec.text, spec.kind, spec.node);
  }
}
```

The encoder calls `npm::specifiers` directly. This preserves duplicate sites, JS require aliases, dynamic imports, top-level imports and re-exports in discovery order. Declaration-level type-only imports and exports are skipped. The loader is `"require"` for CommonJS calls and `"import"` for the other three kinds. The target is the file ID of the **checker's** resolved source declaration when it occurs in the snapshot. Runtime package and built-in targets can differ from this checker target.

Static TypeScript package subpaths use extension and directory probing in bundler mode and for files emitted as CommonJS. This applies only to packages without an exports map. An `exports` target remains exact and uses the existing import conditions. Dynamic imports and native ES module files retain Node’s exact subpath lookup. The frontend marks eligible sites with `probeSubpath` so both graph consumers can distinguish static and dynamic references to the same spelling.

## Wire layout

All fields are little-endian unsigned 32-bit words. Tables are contiguous without padding. Each ID is a zero-based table index local to this snapshot. Optional fields use `NONE = 0xffffffff`. Counts and the total byte length must fit below that value. All source ranges are half-open UTF-8 byte offsets into the original tsrs text, including leading trivia where tsrs includes it. They cannot be applied directly to JavaScript string indices.

| Section in order | Words per row | Fields in order |
|---|---:|---|
| Header | 10 | ASCII `TSNS`, version 1, total bytes, file count, node count, specifier count, diagnostic count, type count, symbol count, string count |
| Files | 6 | path string ID, source string ID, root node ID, node count, first specifier ID, specifier count |
| Nodes | 9 | file ID, tsrs kind, start, end, first child ID, child count, optional text string ID, optional type ID, optional symbol ID |
| Specifiers | 4 | literal node ID, kind (0 import, 1 export, 2 dynamic, 3 require), site flags (bit 0 JSON, bit 1 text, bit 2 TypeScript subpath probing), optional target file ID |
| Diagnostics | 6 | optional file ID, start, end, category (0 warning, 1 error, 2 suggestion, 3 message), TS code, localized message string ID |
| Types | 1 | checker display string ID |
| String offsets | 1 | One offset per string plus a terminal offset, relative to the start of the UTF-8 pool |
| UTF-8 pool | | Concatenated bytes, no terminators |

Files exclude declarations and default libraries. Absolute tsrs filenames sort by UTF-8 bytes. Each file starts with its SourceFile node. Breadth-first traversal of `for_each_child` assigns contiguous IDs to each ordered child list. A zero-length range may start at the end of a table. Missing positions use `NONE` for both bounds. Kinds use `tsrs_ast::Kind` from revision `ec71d3e`. Review the schema and bump the version for incompatible changes to that enum. Text is available for identifiers, private identifiers, numeric, bigint, string and regexp literals, and template segments.

Identifier nodes carry the result of `get_type_at_location` and an optional `get_symbol_at_location_exported` identity. Types and symbols are numbered on first encounter by checker identity. Distinct types may print alike. Symbols have no separate payload in v1. Strings are interned on first use. Addresses and map iteration order never enter the wire format. Determinism assumes the same paths, options, inputs and tsrs revision.

The reader owns a private byte copy, validates section extents before walking the tables, decodes UTF-8 with fatal errors and checks references, spans, tree structure and ID ranges before returning. Fixed-width records are read on demand. Structural checks cannot verify the semantic truth of types or resolution. The buffer contains full source text and paths.

## Verification

Run `tools/test-snapshot.sh` with Node 24, `tsc`, a matching stage0 compiler and runtime, and Node declarations. Set `STAGE0`, `TSN_HOME`, `TSN_TYPE_ROOTS`, `NODE`, `TSC` or `SNAPSHOT_BIN` to override defaults. A prebuilt `SNAPSHOT_BIN` skips Cargo. Extra positional arguments are additional tsconfig paths.

The script checks strict TS, compares two independent encodes, then compares every decoded table and string with a Rust dump of the original in-memory records. Both Node and a tsn-built executable run the same checks. The fixture exercises diagnostics, imports, UTF-8 and checker identities. It rejects every truncated prefix, malformed header and table fields, invalid UTF-8 and trailing data. The second project is `compiler/ts` itself.

## Remaining bridge work

- Extract the encoder into a static library. Specify a request schema, status codes, panic containment and ownership for `tsn_tsrs_check` and `tsn_tsrs_free`. Keep the output allocation alive through all reads. Establish safe arena and checker teardown across repeated requests.
- Integrate the production driver’s configuration, discovery and diagnostic policy. The example uses one tsrs program, with no tsn-specific reloads. It records per-file syntax and semantic diagnostics, omitting related-information trees and global or configuration diagnostics.
- Extend the schema before lowering HIR. v1 lacks named child roles, full node flags, symbol declarations and structural types.
- Measure encoding and validation on large projects. Evaluate a borrowed view with an explicit lifetime before removing the reader’s defensive copy.

## Opt-in runtime module graph

Set `TSN_MODULE_GRAPH_DIR` to an existing output directory when running `tsn check`. The compiler writes `snapshot.bin` from its final frontend program after discovery and reloading, and `rust.ndjson` from the same package and built-in tables used in lowering. The TypeScript command computes its own edges from the snapshot and the live filesystem.

```sh
export TSN_LIB="$PWD/lib" TSN_NO_TELEMETRY=1
mkdir -p target/graph
TSN_MODULE_GRAPH_DIR="$PWD/target/graph" target/release/tsn check path/to/main.ts
node compiler/ts/graph.ts target/graph/snapshot.bin "$TSN_LIB/node"
# Or build and run the same TypeScript command natively.
target/release/tsn build compiler/ts/graph.ts -o target/tsn-graph
target/tsn-graph target/graph/snapshot.bin "$TSN_LIB/node"
```

Each line is a JSON array with the importer, literal start and end byte offsets, site kind, specifier, target kind, and target path or `null`. Site kinds are `import`, `export`, `dynamic` and `require`. Target kinds are `checker`, `builtin`, `esm`, `cjs`, `json`, `text`, `native-addon`, `unknown-builtin` and `unresolved`. Source paths are the compiler's loaded names. Asset paths come from the runtime resolver. Repeated sites remain distinct, including those sharing a runtime table entry.

Run `tools/test-module-graph.sh` with a current Rust compiler build, the matching runtime, Node 24, `tsc`, and Python 3. It checks strict TypeScript and compares the complete ordered edge lists from Rust, Node, and the tsn-built executable on the same filesystem. The gate covers local TypeScript, declaration-level type erasure, re-exports, npm and nested dependencies, conditional package imports, CommonJS, built-ins, JSON, text, native addon targets and unresolved dynamic sites. Additional project paths can be passed as arguments.

This phase covers explicit literal resolution across the loaded program on POSIX. Rust still discovers and loads the source set and performs module evaluation ordering, implicit global and bootstrap dependencies, reachability, and computed imports. The graph records candidate edges before those steps and before runtime failure handling. Keep the snapshot and filesystem together during comparison. The compiler continues to lower using Rust resolution with the opt-in flag unset.

### Check a live build with the native TypeScript resolver

Build the helper once with a matching tsn installation, then set `TSN_MODULE_GRAPH_CHECK` to its executable path for the build being checked.

```sh
mkdir -p target
unset TSN_MODULE_GRAPH_CHECK TSN_MODULE_GRAPH_DIR
tsn build compiler/ts/graph.ts -o target/tsn-graph
TSN_MODULE_GRAPH_CHECK="$PWD/target/tsn-graph" tsn build tests/cases-multi/cjs_m01_nested_dep/main.ts -o target/app
```

The check runs after the final program and live Rust module tables exist, before module ordering and HIR lowering. It also runs for direct C emission and other commands that prepare HIR. A requested check disables executable cache lookup and storage in the build/run driver. With the variable unset, builds keep normal caching and skip the protocol. Set the variable only for commands you want to check. An empty value is an invalid helper path.

Use a trusted executable. The compiler launches it directly with a cleared environment, without invoking a nested build or a shell. The helper has the caller's filesystem permissions. Its arguments are `--check-v1` and the built-in module directory. The private stdin pipe carries a JSON array of files in the same order as the reference. Each record contains a path, the presence of top-level ES module syntax, and literal sites with byte spans, kind, loader, specifier, site flags and checker fallback index. Paths and specifiers can be sensitive. The check sends no file bodies, type strings, diagnostics or Rust runtime answers. It writes no graph files. The separate `TSN_MODULE_GRAPH_DIR` export still contains full source text if explicitly enabled.

The native helper uses the same TypeScript resolution code as the snapshot command against the live filesystem. Its stdout must contain the ordered, compact JSON edge arrays above and a final `TSN-GRAPH/1 <count>` line, each terminated by LF. The compiler compares every field, including duplicate sites. A missing helper, nonzero exit, missing or extra output, incorrect count or first differing field fails the build before emission. A mismatch identifies the edge ordinal, importer, byte range, site kind, Rust target kind and differing field. Helper output and stderr are excluded from diagnostics. The check verifies the loaded program's literal runtime edges only. The frontend still supplies syntax and checker fallback facts, and Rust remains responsible for lowering.

`tools/test-module-graph.sh` exercises both protocols, linked builds with a warm executable cache, incorrect native answers, missing and failed helpers, and empty graphs.
