# Finding type lies in a program (`TSN_V2_TYPES`)

TypeScript's types are not checked when the program runs: a wrong `as`, a `.d.ts` that does not match its library, or an API
response that lacks a field shows up later, somewhere else, as a wrong value. A debug build checks the values against the types
and says where the first wrong one is.

```sh
# stop at the first wrong value: a TypeError thrown where the value appears
TSN_V2_TYPES=debug  tsn build tsconfig.json -o program
# say all of them and go on: one line per place on stderr, the program behaves as without checks
TSN_V2_TYPES=report tsn build tsconfig.json -o program
TSN2_TYPES_OUT=types.txt ./program                       # report builds: to a file (M lines; S lines: the points that ran)
```

A message names the place, where the value comes from, the expected type and what was found:

```
TypeError: type mismatch at main.ts:12:9 (as): expected Config, got Object { port }, whose name is undefined
```

`TSN_V2_TYPES_KINDS=param,call` checks only some places; the names are in the table.

| name | where the value is checked |
|---|---|
| param, ctx | parameters with an annotation; callback parameters whose type comes from the context |
| call, await | results of calls and of `await` |
| prop, elem, iter | property reads, element reads, for-of variables (and destructuring) |
| cap, mod | variables read in a closure, module variables |
| as, nonnull | after `x as T`, `x!`, and an untyped value (JSON.parse) given to an annotated variable |

What is checked: primitive kinds, null / undefined, arrays with their elements, objects with their required properties (two
levels deep), and callables. What is not:
- class and interface types that come only from `.d.ts` files: "is an object" (or a string);
- generic types, `void`, and object types with more than about 900 characters of description;
- accessors, Proxies: the check runs no code of the program;
- `.js` files, files with type errors, programs without `strictNullChecks`.

A mismatch is not always a bug: a property that is absent instead of `null`, or `{} as T` filled in later, is reported too.

The debug checks cost time and size (pi's `.text` grows by ~13% in a report build); they are for finding lies, not for measurements.

## Release (`on`, `known`, `trust`): not adopted

These use primitive types to make code faster, and stay only as measurement switches (`stat` and `resolve` likewise). Off (the default) generates the same C as a compiler without runtime type checks.
