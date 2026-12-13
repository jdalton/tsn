# Static reflection performance (step 5 of docs/reflect.md)

Typed parse and validation, tsn vs Node 24 + typebox 1.3.27.

```bash
bash bench/reflect/run.sh <directory containing the typebox package>    # e.g. ../tsnative/pi-mono/node_modules/typebox
```

- `data.ts`: shared by both sides, deterministically generates JSON for 20,000 records (about 3 MB).
  Each record has integers, strings (including email), floats, booleans, a literal chosen among three options, a string array, and a discriminated union.
- `main.ts`: the tsn side, uses `tsn:reflect`, compiled then gcc -O2.
- `node.mjs`: the Node side. The user's schema is written with `Type.*`, the same structure as the interface + tags in main.ts.
- Each item runs 10 times, taking the fastest. Both sides' validation is the same (all 10 pass, array length 20,000).

## Results (evening 12-04, 8-core machine, load around 5; treat the numbers as order-of-magnitude only)

| What | tsn | Node + typebox | Ratio (tsn / Node) |
|---|---:|---:|---:|
| Parse, no check: `JSON.parse` into a dynamic value | 12.4 ms | 16.0 ms | 0.78 |
| Parse, no check, decode by type: `JSON.parse(s) as User[]` | 24.2 ms | (same as row above: Node doesn't decode) | 1.5 |
| **Typed parse**: `parse<User[]>` / `JSON.parse` + compiled `Check` | **6.7 ms** | 15.5 ms | **0.43** |
| **Compiled validation**: `is<User[]>` / `Compile(User[]).Check` | 7.9 ms | 1.37 ms | 5.8 |
| Same, email format not checked | 7.0 ms | 0.35 ms | 20 |
| **Interpreted validation**: the library's `check(typeInfo<User[]>(), v)` / `Value.Check` | 90.2 ms | 238.3 ms | 0.38 |
| Return error list: `validate` / `Value.Errors` (data is all correct, list is empty) | 95.9 ms | 274.1 ms | 0.35 |

Previously (first version, three-pass parse, email via regex): parse 34.1 ms, is 9.6 ms.

## Night 12-04: `JSON.parse(s) as T` also goes through one decode pass (src/codegen/jparseas.rs)

Remote idle test machine (gcc 14 -O2, Node 24.22), two consecutive runs:

| What | tsn | Node |
|---|---:|---:|
| `JSON.parse(s) as User[]` (no check, decode by type) | 10.6 / 12.4 ms | `JSON.parse` 14.6 / 14.4 ms |
| `parse<User[]>` | 12.2 / 12.6 ms | `JSON.parse` + compiled `Check` 16.2 / 16.0 ms |
| `is<User[]>` | 5.7 ms | 1.56 ms |
| `check` / `validate` | 172 / 172 ms | 291 / 343 ms |

Local (gcc 15, other tasks running): `as User[]` 23.1 → 6.1 ms, `parse<User[]>` 6.2 ms, Node `JSON.parse` 19.7 ms.
`run.sh` can use `TSN_BIN=<tsn>` to specify the compiler.

## Judgments after looking

- **`parse<T>` is now more than twice as fast as Node's "parse + validate".** It decodes directly from the text by type while checking, making only one pass
  over the text, without building an intermediate dynamic value tree (src/codegen/rparse.rs). Plain objects, arrays, scalars, and discriminated unions (when the
  discriminant field comes first) are filled directly; other kinds are read into a dynamic value in this pass and then checked and converted.
  Any mismatch anywhere switches the whole thing back to the original three passes (errors are the same as before), so the fast path only counts when the result
  is the same (tests/cases/reflect_23 compares the two paths item by item).
- **email no longer goes through regex.** typebox's email regex is hand-written as a per-character check (compared against the regex on 20,000 items,
  tests/cases/reflect_24). Previously in callgrind, 40% of parse ran this regex inside libregexp.
- **At the interpreted layer, tsn's library is 2.6–2.9× faster than typebox.** Both sides have the same rules (errors are identical word-for-word, see
  tests/cases/reflect_18_schema_typebox). The difference is that TypeInfo is a fixed-length object, while typebox's schema is a dictionary that has to look up
  keys at every level.
- **The compiled `is` is still 6–20× slower than V8, and the reason is in the data, not the check code.** See the callgrind breakdown in docs/REPORT-reflect.md:
  objects from `JSON.parse` are insertion-ordered hash dictionaries in tsn, while V8 uses hidden classes.
- Objects decoded by type read fields as struct offsets afterwards, faster than Node (see the other benchmarks under bench/). The use after parsing is not counted here.
