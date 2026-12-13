# Deviations from Node's semantics

Every deliberate, observable difference from Node. Each one only changes programs named in its row; `TSN_V2_MODULE_INIT=strict`
at build time restores Node's behaviour exactly (the corpus's strict results stay the standard of correctness: [design-v2-ir.md](design-v2-ir.md) §10.5).

| id | since | what differs | who can observe it |
|---|---|---|---|
| D1 | 2026-12-08 | A module of an import cycle whose top level only defines things is initialized at build time ([design-v2-ir.md](design-v2-ir.md) §10.2). A read of its `let` / `const` / `class` / `export default` binding that Node would reject with `ReferenceError: Cannot access 'x' before initialization` gives the value instead. Bindings declared with `var` (Node: an early read gives `undefined`, no error) keep the module dynamic when anything else uses them. | a program that hits that ReferenceError and catches it, or fails with it |

D2–D4 (first-use initialization, [design-v2-ir.md](design-v2-ir.md) §10.4) are not implemented.

D5 (a global of Node's that the program replaced kept its built-in value) is fixed. A replacement the compiler cannot
see (a computed property name on an alias of the global object) stops the program with an unsupported error.

## Type checks

`TSN_V2_TYPES=debug|on`, off by default ([design-v2-ir.md](design-v2-ir.md) §3.6): a value that is not what its TypeScript type
says throws a TypeError; Node does not look at types. `TSN_V2_TYPES=report` only writes to stderr. `TSN_V2_TYPES=trust`
(measurements only) makes such a program's behaviour undefined.
