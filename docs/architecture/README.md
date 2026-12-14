# Architecture overview

This page maps out **tsn** (`src/`, `rt/`, `lib/`) for contributors. It is a summary. The authoritative design records are:

- **[architecture-v2.md](../architecture-v2.md)** (Chinese): why an earlier prototype with one representation per static type hit a structural limit, and the core principles of tsn's unified architecture.
- **[design-v2-ir.md](../design-v2-ir.md)** (Chinese): data structures, invariants, solver rules, contracts, GC and the measured decisions. The section numbers (§) below refer to this file.
- Related records: [ago-v2.md](../ago-v2.md) (agent-guided optimization), [incremental.md](../incremental.md) (incremental and parallel compilation), [landscape.md](../landscape.md) (other JS/TS AOT systems), [reflect.md](../reflect.md) (static reflection), [lifetime.md](../lifetime.md) (lifetime and region analysis).

---

## 1. Pipeline: front end → HIR → MIR → LIR → C

```text
tsrs AST + checker
   │  HIR lowering (per module; the only stage that reads the TS checker, via hir_types.rs — §11.6)
   ▼
  HIR  (src/hir.rs)
   │  MIR building (per function)
   ▼
  MIR  (src/mir.rs) ──▶ whole-program prediction (src/predict*.rs) ──▶ facts and proofs
   │                                                                          │
   ▼  specialization (per function × the facts it reads) ◀────────────────────┘
  LIR  (src/lir.rs, src/lir_opt.rs)
   │  C emission (src/emit_c*.rs): one file, or split units (TSN_V2_SPLIT)
   ▼
  C ──▶ gcc ──▶ executable
```

| Stage | What it decides | Main rules |
|---|---|---|
| **HIR** (§2) | What the program says | One typed tree per module. Names are resolved to declaration ids (`DeclId`), and every node carries a `TyId`. Desugaring covers destructuring, optional chaining, `??`, defaults, spread, `for-of`/`for-in`, template literals, class fields, parameter properties, accessors, enums, namespaces and CommonJS wrappers. No representation decisions are made here. |
| **MIR** (§3.1–3.2) | What the JavaScript semantics are | SSA over a CFG with block parameters. Operations that can throw carry an exception edge (`exc`). `Yield` and `Await` are terminators. There are only four representations: `MTy { V, F64, Bool, Obj }`. **One operation per JS semantic** (`Add`, `Get`, `Set`, `Call`, …). |
| **Prediction** (§3.3–3.5) | Shapes, numbers, callees, escapes | Predictions never decide semantics, so "no fact" (Top) is always a valid result. A wrong prediction can make code slower, never wrong. |
| **LIR** (§4) | How values sit in the machine | SSA with `F64 I32 I64 Bool Ptr V`. Each MIR instruction is expanded according to its prediction: a proven single hidden class becomes `LoadSlot`; up to 4 predicted classes become a `CheckHC` chain, falling back to `ICGet`; no prediction becomes `ICGet`. Every expansion keeps the generic path. |
| **C** (§4, §9.2–9.3) | Executable code | One C function per LIR function: blocks become labels and SSA values become locals. |

### The solver's hard limits (§3.4)

- Every set-valued fact has at most k elements before it becomes Top, with k = 4 (`k: 4` in `Opts::ALL`, `src/predict.rs`).
- Top absorbs in O(1).
- The worklist is per fact.
- A total budget, proportional to the MIR size, sets every remaining fact to Top when exceeded, so the solver never hangs.
- The result does not depend on worklist order or thread count.
- `TSN_V2_OPT=none` skips the solver altogether.

---

## 2. One object model (`rt/`, §1)

tsn uses a single unified object model across the whole program:

- **Values** (§1.1): `TsnV`, an 8-byte NaN-boxed value.
- **Objects** (§1.2): every object starts with a pointer to its hidden class. In the code this is `typedef struct TsnObj2 { TsnHC2 *hc; TsnV s[]; } TsnObj2;` (`rt/tsn2_obj.h`). Class instances, literals, dictionaries, prototypes, `arguments`, `Error`, and built-ins such as arrays, `Map`, `Set`, `Promise` and `RegExp` all use this header. A built-in's hidden class carries its kind (`hc->kind`).
- **Hidden classes** (§1.3): `TsnHC2` (`rt/tsn2_obj.h`). The shapes known at compile time are the same hidden classes the runtime uses.
- **Changing a prototype and Proxy** (§1.5): changing an object's prototype moves it to a hidden class with the same keys and a different `proto`. Fast paths compare hidden-class pointers, so they miss automatically. A Proxy (`TSN2_K_PROXY`) never fills an inline cache. It goes through the 13 internal methods on the slow path, and `Reflect.*` exposes the same primitives.

---

## 3. Facts, proofs, contracts

- **Proofs** (§3.5; `-proofs` in `TSN_V2_OPT` turns them off): facts that remove checks. `TSN_V2_CHECK_PROOFS=1` checks them at run time instead (`TSN2_VERIFY`).
- **Entry contracts** (§11; `src/predict_contract.rs`):
  - Each function has a generic entry `e_` and a direct entry `f_` (§11.0).
  - A class method's `this` contract is checked once at entry, and the body then reads the declared fields at fixed slots and calls methods resolved by class-hierarchy analysis directly.
  - When the check fails, the generic body runs (see [Language & Semantics §3](../language/README.md#3-entry-contracts-when-a-check-fails-the-generic-body-runs)).
- **Sealed built-ins** (§11.4; `src/predict_seal.rs`, `rt/tsn2_closed.h`): built-in prototypes, constructors and globals cannot be written at run time, apart from the patches collected at build time and a whitelist. Facts about built-ins therefore hold in every library.
- **Static modules** (§10.2; `src/modeval.rs`): modules whose top level only defines things are evaluated at build time and emitted as static data, with no initialization code.
- **Measured and not adopted** (§14.7): the "assume, then exit" experiment (`TSN_V2_OPT=assume`) stayed below the 15% bar even as an upper bound. So there are no recovery points or exits, and no G/S two-copy code. Also measured and not adopted: caller-side stack allocation (only 1.2% of allocations could move) and zero-cost exceptions (≤ 2%). *(A dedicated Bartlett mostly-copying nursery was originally skipped on short benchmarks, then revisited and adopted in `v0.3.0` to eliminate long-running old-space fragmentation — see §4 below.)*
- **Current direction in memory** (§15): minor collections at event-loop turn boundaries (§15.1), `JSON.parse` driven by the declared type (§15.2), and single-byte strings / `Buffer` with less transcoding (§15.3).

---

## 4. Runtime and garbage collection (`rt/`)

- **Conservative stack, precise heap with Bartlett copying nursery (`v0.3.0`)** (§8, item 4): roots come from a conservative scan of the C stack and registers. New objects allocate in a dedicated page-tiled mostly-copying nursery (4 KiB page granularity; starts at 1 MiB and adapts dynamically up to a 64 MiB active budget, configurable via `TSN2_GC_NURSERY`). Pages referenced conservatively from stack/registers are pinned in place; unpinned survivors evacuate densely into old-space Immix-style mark-region blocks with a card table / write barrier (`tests/v2/rt/gc_03_bartlett_pin.c`, `gc_04_idle_slice_detach.c`).
- **Implementation:** `rt/tsn2_gc.h` and `rt/tsn2_gc_impl.h`. Live runtime diagnostics (`TSN2_GC_STATS=1`, `TSN2_HEAP_CENSUS=1`, `TSN2_GC_VERIFY=1`) and tuning knobs are listed in the [debugging guide](../guide/debugging.md#the-garbage-collector-rt).
- **Built-in library:** written in TypeScript where possible (`lib/js`, `lib/node`) and compiled by tsn itself. The low-level primitives are C in `rt/`.

---

## 5. Parallel, cached and split builds

- **Per-function cache:** when `TSN_V2_CACHE` names a directory, tsn caches per function on disk (`src/units.rs`).
- **Determinism:** `tools/v2-detc.sh` checks that repeated compilations and relocated `TSN_LIB` paths emit byte-identical C. `tools/v2-samec.sh` checks that `release` and `gate` compiler builds emit byte-identical C.
- **Split emission** (§9.3; `src/emit_c_split.rs`):
  - one unit per module, split into 2^n parts above 4 MiB;
  - no shared program header;
  - content-addressed constants as weak definitions, so adding a string or shape to one function changes only that function's unit (and `main.c`);
  - one runtime unit (`rt/tsn2_rt.c`), using the `TSN2_FN` / `TSN2_VAR` linkage macros of `rt/tsn2_linkage.h`;
  - a generated `Makefile`, with files rewritten only when their text changes.
- **Prebuilt runtime:** for one-file programs, `tools/v2-rtpgo-cc.sh` links the runtime unit built with the shipped profile from `rt/prof/`.
