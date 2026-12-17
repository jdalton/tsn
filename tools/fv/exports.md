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

To exercise the bootstrapped driver and graph helper together, use the
outputs of `tools/bootstrap-stage1.sh --graph`. Use absolute paths because
the builds run in a temporary directory.

```sh
stages=/absolute/path/to/bootstrap-output
TSN_CORE_BIN=/absolute/path/to/tsn TSN_MODULE_GRAPH_CHECK="$stages/graph3" \
  python3 tools/fv/check_module_reads.py "$stages/tsn-stage3" --backend forge
```

Use `--backend c` to change the target of the generated program. The
TypeScript driver still invokes the Rust compiler core. The checker
requires a fresh link with the requested backend. When
`TSN_MODULE_GRAPH_CHECK` is set, it also requires one successful edge
check and one verified component certificate. The reported counts must
cover at least the generated modules and import or re-export sites.
Library modules can add to these totals, so counts alone cannot identify
individual edges. The core compares the helper's edges with its own.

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

## Converging exports

Add `--diamonds` to the compiler check to read the same slots through two
branches of `export *` in both orders. **Two paths to the same binding
preserve it. An explicit export takes precedence over both stars.**

Both branches forward `live` from the writable source and `saved` from
the snapshot behind 72 re-exports. They disagree on `pick`. Each join
explicitly exports a third slot as `pick`. Its initializer reads an
import called `K` from a module that exports both a type named `K` and
the source value under that name. The wrapper's `export default K`
captures the value after all path writes and before the final write.

The original schedule stays intact. The checker adds named imports,
static and computed namespace reads, and a direct read of the wrapper.
At depth three the final values of `live`, `saved` and `pick` are 110, 1
and 109. After initialization each namespace must contain just these
three names. A default export on the left branch cannot pass through
`export *`.

The seven extra modules and five new entry imports add 19 requests.
The checker counts quoted relative module paths in the generated files
to cross-check this total. At depth three it expects 121 project modules,
382 requests and 11,050 reads. This is a compiler test for these joins.
The chain proof assumes binding resolution and does not prove the rules
for star exports or name conflicts.

## When can a lookup survive the next query?

Run `python3 tools/fv/verify_export_search.py` with the same Z3 package.
The [search model](verify_export_search.py) checks one rule. **A lookup
finds the slot exactly when there is a path to it. Every result retained
for another query must obey the same rule.**

For example, A looks in B first and then in a source module. B looks
only in A. During a lookup from A, the inner lookup from B cuts the
cycle and returns a miss. A then finds the source. A fresh query from B
also reaches that source, so saving the inner miss would give a wrong
answer. The negative control asks Z3 to exhibit this error.

The model has three vertices, each a module and export name. Each vertex
has four ordered positions that may point to a vertex, point to the one
slot, or be empty. This covers all orders of the distinct destinations
and also permits duplicates and self loops. The reference computes
reachability by expanding outward from the slot. Two rounds suffice
because a shortest path visits each vertex at most once.

The search follows the cache and repeat rules in `hir_npm.rs`. It keeps
a visited set for one root query. After a repeat, only the root can
publish a new cache entry. For each starting vertex, Z3 looks for an
incorrect result or cache entry starting from any correct partial cache.
All three queries must return `unsat` and the negative control must
return `sat`. The empty cache is correct, so preservation extends to any
sequence of queries on the same modeled graph.

This bound applies after removing type-only edges and selecting explicit
exports. It assumes every terminal denotes the same real slot. It does
not check how the compiler constructs those edges, resolve conflicts
between different slots, or prove that the Rust code matches the model.
