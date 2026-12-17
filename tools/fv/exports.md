# Checking reads through export chains

Run `python3 verify_exports.py` in this directory with `z3-solver` (tested
with 5.5.0).
The [model](verify_exports.py) checks four obligations for which Z3 must
return `unsat`. One control and three counterexamples must return `sat`.
An unknown result, a timeout or an unexpected answer fails the check.

## Which slot does a read observe?

Assume a name has a unique, finite, acyclic chain of runtime bindings.
Build the chain from the source out to the importer.

- A source owns a slot.
- A live link such as `export { x as default }` forwards a read of its
  target, including any exception.
- A snapshot such as `export default x` owns a separate slot. Evaluating
  the statement captures the current value of `x` on success. A later
  read consults this slot without evaluating `x` again.

Every slot can independently be uninitialized, in which case a read
throws `ReferenceError`. Otherwise it returns the stored value. Integers
stand for opaque value identities, including `undefined` and functions.

**Resolving from the importer to the first snapshot or source and reading
that slot gives the direct result for every store.** For a source the
two reads use the source slot. Adding a live link preserves both the
direct result and the selected slot, so the induction hypothesis applies.
Adding a snapshot selects its own slot regardless of the incoming chain.
Apply the result before and after a write to see that changing any other
slot leaves the read unchanged. Resolution can be reused across writes.
The read itself must still observe the current contents of the slot.

## Witnesses

The control exercises both outcomes. A live read of an uninitialized
source throws. A snapshot of `0` still returns `0` after the source
changes to `9`, while a pending outer snapshot throws.

Three faulty rules admit concrete differences in the model.

- Treating the snapshot as a live link returns `9` instead of `0`.
- After 72 live re-exports of that snapshot, a walk with a budget of
  64 that falls back to the ultimate source also returns `9`. On the
  same chain, a budget of 73 reaches the snapshot and returns `0`.
- Publishing a default function expression such as `export default () => 1`
  during instantiation lets an early reader obtain the function. Before
  evaluation the correct read throws. A hoisted function declaration
  has a different initialization rule.

## Scope

The structural induction and use of its result are written by hand.
Z3 checks individual obligations without bounding the chain length.
Only the examples fix a length. The model assumes correct link kinds,
slot identities and contents at each read. A module cycle can allow
an early read even when the binding chain is acyclic. The model does
not establish when such reads occur, verify alias extraction, type
erasure, initialization order, exception text or generated code.
The counterexamples concern the stated faulty rules. Reproducing one
in a compiler requires a separate executable test.

## Checking the compiler

Run [check_module_reads.py](check_module_reads.py) with Node 24 and a
built compiler. This part uses Python's standard library.

```sh
python3 tools/fv/check_module_reads.py /path/to/tsn --backend forge
python3 tools/fv/check_module_reads.py /path/to/tsn --backend c
```

The check generates a graph of ES modules. A path runs from the original
source to an importer. Each letter adds one edge. S evaluates a default
expression, L re-exports a local import, and R re-exports directly. L and R
are both live. Starting at the reader, skip trailing L and R edges to find
the slot. Each source write has a distinct number so an incorrect read
identifies the write it observed.

A hoisted function reads all paths before the source initializes, before
and after each edge executes, and before and after the entry module's own
snapshot. This creates cycles in evaluation while each binding chain stays
finite. A second pair of probes checks a static member of a namespace and
a call through an exported arrow function. Both expressions read the
current source once their own slots have been initialized. The checker
compares the model to Node first, then to the program the compiler built.
Only a ReferenceError counts as a read of an uninitialized slot.

The default graph includes every three-edge path and a snapshot followed
by 72 direct re-exports. Use `--depth 1` through `--depth 4` to vary the
first group. This exercises the implementation on particular schedules.
The induction above covers arbitrary finite chains under its stated
assumptions. Neither covers a binding cycle with no source slot.
