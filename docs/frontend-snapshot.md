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

The example calls `npm::specifiers` directly. This preserves duplicate sites, JS require aliases, dynamic imports, top-level imports and re-exports in discovery order. Declaration-level type-only imports and exports are skipped. The loader is `"require"` for CommonJS calls and `"import"` for the other three kinds. The target is the **checker’s** file ID when the resolved filename occurs in the snapshot. Node package resolution, implementation discovery, built-in roots and handling of computed specifiers still belong to the consumer.

## Wire layout

All fields are little-endian unsigned 32-bit words. Tables are contiguous without padding. Each ID is a zero-based table index local to this snapshot. Optional fields use `NONE = 0xffffffff`. Counts and the total byte length must fit below that value. All source ranges are half-open UTF-8 byte offsets into the original tsrs text, including leading trivia where tsrs includes it. They cannot be applied directly to JavaScript string indices.

| Section in order | Words per row | Fields in order |
|---|---:|---|
| Header | 10 | ASCII `TSNS`, version 1, total bytes, file count, node count, specifier count, diagnostic count, type count, symbol count, string count |
| Files | 6 | path string ID, source string ID, root node ID, node count, first specifier ID, specifier count |
| Nodes | 9 | file ID, tsrs kind, start, end, first child ID, child count, optional text string ID, optional type ID, optional symbol ID |
| Specifiers | 4 | literal node ID, kind (0 import, 1 export, 2 dynamic, 3 require), attribute flags (bit 0 JSON, bit 1 text), optional target file ID |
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

## Runtime resolution prototype

`compiler/ts/resolve-snapshot.ts` routes an import or require site from TSNS through the TypeScript port of the runtime resolver. It preserves checker-owned TypeScript dependencies and tries package imports maps before falling back to checker targets for `#` aliases. The snapshot test includes a virtual CommonJS package, repeated references and a missing asset. Run `python3 compiler/ts/tests/resolve-diff.py` for the standalone Rust, Node 24 and native comparison on POSIX. The production compiler still uses Rust for module discovery, graph construction and loading.
