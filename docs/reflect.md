# Static reflection: handing the structure of types to the program at compile time

2026-12-04. Historical design note from the earlier static-layout prototype (`tsn:reflect`). It documents the compile-time `TypeInfo` reflection model explored before tsn unified its runtime object model.

## Why it's the language's business

TypeScript's types are erased after compilation, so libraries like typebox and zod rebuild the type at runtime with constructors, then reverse-derive the static type from the built value (`Static<typeof schema>`). The same information is written once and stored twice, and validation relies on interpretation or runtime code assembly.

tsn has the complete types at compile time. Handing the structure of types to the program is static reflection: **keep no "live" type objects at runtime; only hand out the structure of types as compile-time constants.** The structure is not reverse-derived from the representation used for memory layout (`rep.rs`'s CT, `codegen/json.rs`'s shape tables) — the representation is lossy, and literals, union members and their order, optional, readonly, and doc comments have already been dropped. The compiler walks the checker's types once and builds a node graph (`TiNode` in `src/codegen/sreflect.rs`); both the `typeInfo` constants and the check functions of checked conversions come from this graph, walked only once. Validation, JSON Schema, typed JSON parsing, deep comparison, default values, and command-line argument parsing all derive from it.

Precedents: Zig's `@typeInfo`, C++26 reflection, Rust's derive, typia in the TypeScript ecosystem (via a compiler plugin). We take Zig's shape (structure is ordinary data, derivation logic is ordinary code), not the "macro generates code" shape.

## The compiler provides only three things

Module name `tsn:reflect`.

### 1. `typeInfo<T>(): TypeInfo`

Returns a constant: one per type across the whole program, comparable with `===`, immutable. The compiler writes the types used across the whole program into a text table; on the first call the library code (`__tiGet`) builds the object graph, and afterwards returns the same batch of objects. It isn't in a read-only data segment: this way TypeInfo is an ordinary TS object the library functions read directly, with no second representation needed (until the intermediate representation can put module-level constant object graphs into static data). `TypeInfo` is an ordinary discriminated union, traversed by the program with ordinary code:

```ts
export type TypeInfo =
  | { kind: "number" | "string" | "boolean" | "bigint" | "symbol"
          | "null" | "undefined" | "unknown" | "never"; tags: Tags }
  | { kind: "literal"; value: string | number | boolean | bigint; form?: "const" }
  | { kind: "array"; element: TypeInfo; tags: Tags }
  | { kind: "tuple"; elements: readonly TypeInfo[]; rest?: TypeInfo }
  | { kind: "object"; name: string; fields: readonly Field[]; additional: Additional }  // 接口、对象类型、类的实例
  | { kind: "record"; key: TypeInfo; value: TypeInfo; additional?: Additional }
  | { kind: "map"; key: TypeInfo; value: TypeInfo } | { kind: "set"; element: TypeInfo }
  | { kind: "union"; members: readonly TypeInfo[]; discriminant?: string; form?: "enum" }
  | { kind: "ref"; name: string; type: TypeInfo }                // 递归类型：环上的边经过具名引用
  | { kind: "function" } | { kind: "opaque"; name: string };     // Date、RegExp、Promise 等
export type Additional = "allow" | "deny" | TypeInfo;           // 字段以外的键：随便 / 不许 / 值的类型
export interface Field { name: string; type: TypeInfo; optional: boolean; readonly: boolean; doc: string }
export type Tags = { readonly [name: string]: string | number | boolean };
```

- The structure is what it looks like after the type checker **finishes**: mapped types, conditional types, `Pick`/`Omit`, intersections are all expanded into a field table. How the type gymnastics are written doesn't appear here.
- Recursive types are cycles in the graph, with cycle edges going through named references `{ kind: "ref", name, type }`. Before emitting the table the compiler computes strongly connected components of the node graph and replaces edges pointing back to "named types" (interfaces, unions of type aliases) with named references; cycles with no name available (anonymous recursion) report not supported. `toSchema` writes them like typebox's Cyclic as `{"$defs": {name: {…, "$id": name}}, "$ref": name}`.
- Union members are ordered as written in the source; `true | false` is synthesized into boolean.
- `additional`: `typeInfo<T>()` emits `"allow"` (TypeScript object types don't forbid extra keys), or the value type when there's a string index signature. `"deny"`, `form` (the enum / const spelling), and record's `additional` are emitted only when `fromSchema` reads JSON Schema, so the errors match the original library verbatim.
- `doc` is the body of the doc comment on the field declaration (JSON Schema's `description` and command-line help both need it).
- When `T` is a type parameter: this function must be instantiated per `T`. The compiler walks the call graph to find functions where "a type parameter flows into `typeInfo`" and forces their instantiation; when it can't (generic methods generated by erasure, calls through function values), report "not supported" instead of giving a vague result.

### 2. Checked conversion `unknown → T`

```ts
export function is<T>(v: unknown): v is T;
export function assert<T>(v: unknown): T;          // 不符合就抛 TypeError，带路径："$.tools[2].name：要 string，得到 number"
export function parse<T>(json: string): T;         // 一遍：从文字直接填 T 的表示、同时检查，不建中间的动态值树
```

This one must be done by the compiler, because it has to **construct T's representation** (fixed-shape objects, typed arrays), which library code cannot do. It's the same thing as the existing "extract from dynamic value" in the conversion table: `JSON.parse(s) as T` already decodes per the shape table, and here it's completed to hold for all `TypeInfo` kinds, carry a path on failure, and recognize constraint tags.

- `is` / `assert`: generate a check function per node from the node graph (`src/codegen/rcheck.rs`); the extraction after passing reuses the existing "dynamic value → representation" conversion.
- `parse<T>`: generate a decode function per (node, representation) (`src/codegen/rparse.rs`), filling the representation directly from the text while checking. If anything is off (illegal text, not T, a struct needing an extra-field side table, a discriminated union whose discriminant field isn't first…) the whole thing switches to the "parse into dynamic value → check → convert" three passes, so there's only one kind of result and error.
- **`JSON.parse(s) as T` does not check.** In Node, `as T` never checks; turning it into a throwing `parse<T>` would differ from Node. It only decodes (when it can go through parse's one-pass decode it does, with the same result as the original decode; otherwise it goes through the original decode). To check, write `parse<T>`.
- `is<number>(NaN)` is true (per TypeScript's types); `validate` / `check` follow JSON Schema and are false (same as typebox).

### 3. Constraints: what doesn't fit in the type is written as phantom tags

Length, range, format — TypeScript types can't express these. The carrier is a phantom type intersected on; it's still valid TypeScript with zero runtime cost:

```ts
import type { Min, Max, Int, MinLength, Pattern, Format } from "tsn:reflect";
interface Args { path: string & MinLength<1>; limit?: number & Int & Min<1> & Max<1000> }
```

`Tag<name, value>` is an object type with only an optional phantom field. `rep.rs` ignores it when determining the representation (`number & Int`'s representation is number, while `Int` doubles as the integer proof for the performance framework); `typeInfo` collects it into `tags`; the checked conversion checks it. Constraints are not carried via `@minimum`-style spellings in doc comments: changing a comment would change semantics, and the type checker can't see it.

## Everything else is a library (`lib/tsn/reflect.ts`, written in TypeScript)

`schema<T>()` (JSON Schema), `validate(info, v)` (returns all errors, not just the first), `equals`, `clone`, `defaults`… are all ordinary functions traversing `TypeInfo`. **The compiler writes none of them separately.**

Fast and slow are split into two layers:
- Now: library functions interpret `TypeInfo`. Checked conversion is code emitted directly by the compiler, already specialized.
- After intermediate-representation step 6: when the argument is a compile-time-constant `TypeInfo`, specialize the library function against it (constant propagation + loop unrolling). This is a general optimization, not a reflection-specific mechanism; before that, do nothing that "special-cases a particular library function". One exception already done is the typebox stub's `Compile` / `Value.Check` (see next section): it doesn't special-case the library function's implementation, it just hands the compile-time-computable schema to the same generator as `is<T>`.

## Relationship with typebox

typebox goes the opposite direction: first build the schema value at runtime, then derive the type. pi uses this direction with its source unchanged, so the stub still has to exist. The two sides meet in the **kernel**:

- One validation kernel (interprets `TypeInfo` + tags: `check` / `validate`). `typeInfo<T>()` feeds it data statically; the typebox stub's `Compile`, `Value.Check`, `Value.Errors` first convert the schema to TypeInfo with `fromSchema` (the reverse of `toSchema`) and then hand it to the kernel. The stub has no interpreter. `fromSchema` recognizes every spelling `Type.*` can build (all of pi's 345 schemas); handwritten keywords TypeInfo can't express — oneOf, if/then/else, contains, prefixItems, unevaluated*, propertyNames, dependencies, etc. — explicitly throw "not supported". To express all of `Type.*`'s spellings and match the original library's errors verbatim, TypeInfo has a few things TypeScript's types don't: `additional: "deny"`, `form`, record's `additional` (see above); `allOf` merges into one object.
- `Value.Parse(schema, v)` returns `Static<S>`, which the type checker has already computed; constructing the return value goes through the section-2 checked conversion.
- When the schema is computable at compile time (constants built at module top level from constructor calls, almost all of pi), `Compile(schema)` and `Value.Check(schema, v)` are specialized at compile time (`src/codegen/tbconst.rs`): at the call site the `Type.*` expression is computed into a JSON value tree, read into a node graph per `fromSchema`'s rules, and the check function is emitted with the same generator as `is<T>`. At runtime's first use it verifies the schema object matches the compile-time-computed one verbatim; if not, it falls back to interpretation, so it never gives a verdict different from interpretation. `Errors` is always interpreted (the error list matches the original library verbatim).

## Extra fields

Decoding into a fixed-shape object drops fields not in the type. When reading config, changing one item, and writing it back, Node keeps those extra fields; silently dropping them violates "never silently miscompile". The rule is judged at the **type level**, not by flow (by flow it can't be traced to the end on pi: of 41 decode sites, 20 have results that escape the function):

- If this type (or an object type inside it) is output by `JSON.stringify` anywhere in the program: at decode time record the original text's keys and their order in an expando side table (not recorded when the key order matches the declaration and there are no extra keys), and write per the side table when outputting, byte-for-byte identical to Node.
- If keys are enumerated anywhere (`Object.keys`, `for in`, spread, `entries`): when the keys differ from the declaration, stop explicitly and explain why.
- If neither: drop the extra fields (no observable difference).

Better to carry an extra side table than to leak. Known gaps (side-table entries aren't reclaimed with the object, copies produced by type-guard narrowing, structs and union groups stored by value) and the numbers on pi are in the report.

## Steps and acceptance

1. The `tsn:reflect` module, `typeInfo<T>()`, tags, `doc`. Test cases: one per kind, recursive types, type parameters (instantiable ones pass, non-instantiable ones go into the reject suite).
2. `is` / `assert` / `parse`, merged with the existing shape-table decode into one path; errors carry a path. The extra-field rule is measured first and then done, per the previous section.
3. Library: `schema`, `validate`. Compare against Node: the same structure written once with interface + tags and once with typebox constructors; the two JSON Schemas are byte-for-byte identical, and verdicts on the same batch of data match (expected values generated on Node with real typebox).
4. Swap the typebox stub to the shared kernel (once the stub path is merged back).
5. Measure: typed parsing against Node's `JSON.parse`; validation against the validator typebox compiles on Node. Numbers go into `bench/`.
