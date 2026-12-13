# Lifetime analysis: rules and theorems to prove (draft v0, 2026-12-03)

Purpose: decide where each allocation site (object, array, closure, class instance) goes — into some scope's region, or into the garbage-collected heap — and be able to prove that "when a region is returned wholesale, no still-live pointer points into it".

The theory adopted is **unification-based region inference** (the Tofte–Talpin region calculus as the semantic basis, with Steensgaard-style unification for inference, in the same family as Cyclone and Gay–Aiken's RC). Reasons for choosing it: few rules, every rule is an equation, the solution is the unique coarsest partition, the proof is the standard "type preservation", and it naturally expresses "each loop iteration gets its own region". The cost is that it is coarser than the current analysis that judges case by case per syntax pattern; how much coarser must be measured on pi.

## 1. Core language

All TypeScript syntax is first lowered to the operations below; syntax that cannot be lowered is reported by the compiler as "not supported yet", and there is no path that bypasses the analysis and generates code directly. `x y z` are local variables (including parameters and temporaries), each belonging to a lexical scope (function body, loop body, block); `g` is a global variable.

| Operation | Meaning |
|---|---|
| `x = new_s` | create an object at allocation site s (arrays, closures, class instances likewise) |
| `x = y` | copy a reference |
| `x = y.f` | read a field (array elements, Map keys and values, closure-captured variables all count as fields, without distinguishing which field) |
| `x.f = y` | write a field (push, set, filling fields at construction, capturing variables at closure creation are all this) |
| `x = g`, `g = y` | read/write global variables |
| `x = f(y1..yn)` | call the known function f (calls through interfaces and function values: compute once for each function in the target set) |
| `x = ?(y1..yn)` | call a function unknown at compile time (third-party library, externally passed callback) |
| `return x` | return |
| `throw x` | throw |

Values of primitive types (number, boolean, small objects stored by value, short strings) are not references and do not participate.

## 2. Regions and "lives longer"

- Each lexical scope σ has a region on each entry, and returns it wholesale on exit. Scopes nest into a tree, with outer ones living longer.
- The heap H lives longer than all regions.
- Write r ⊒ r′ to mean r lives at least as long as r′. Within a single function call: outer scope ⊒ inner scope; any active region of the caller ⊒ any region of the callee; H ⊒ everything.

## 3. The invariant (the only one to maintain)

> **(I)** At any moment, if location ℓ holds a reference pointing to object o, then region(o) ⊒ region(ℓ).
> When location ℓ is a variable, region(ℓ) is the region of the current entry of the scope it belongs to; when it is a field of an object, it is the region that object lives in; when it is a global variable or a pending exception, it is H.

When (I) holds, returning scope σ's region leaves no dangling pointers: after the return, the locations that still exist are all in regions that live strictly longer than σ, and by (I) the objects they point to are also not in σ's region.

## 4. Inference rules

Give each variable x a **class** ρ(x) ("which group the object x points to belongs to"), each allocation site s a class ρ(s), and each class A a **content class** c(A) ("which group the objects pointed to by the fields of A's objects belong to"). The rules are all "two classes are equal", merged with union-find; when merging two classes, their content classes are also merged (recursively).

| Operation | Rule |
|---|---|
| `x = new_s` | ρ(x) = ρ(s) |
| `x = y` | ρ(x) = ρ(y) |
| `x = y.f` | ρ(x) = c(ρ(y)) |
| `x.f = y` | ρ(y) = c(ρ(x)) |
| `g = y`, `throw y` | mark ρ(y) as H |
| `x = g` | mark ρ(x) as H |
| `x = f(y1..yn)` | ρ(yi) = ρ(f's i-th parameter); ρ(x) = ρ(f's return) |
| `return x` (in f) | ρ(x) = ρ(f's return) |
| `x = ?(y1..yn)` | mark each ρ(yi) as H; mark ρ(x) as H |

Propagation of the mark: A marked as H ⇒ c(A) marked as H.

**Placement** (after unification ends, assign a region to each class):
1. Classes marked as H → the heap.
2. Otherwise, take the scopes that all variables in this class belong to. If they are all in the scope tree of a single function call (i.e. all belong to the same function) ⇒ place them in the region of the lowest common ancestor σ of those scopes. This naturally gives "each loop iteration its own region": a class that only appears in the loop body is placed in the loop body's region.
3. Otherwise (the class spans functions): if it spans only f and its direct callers, and on each caller g's side it can be placed by rule 2 into some scope σg of g ⇒ the allocation sites in f that belong to this class allocate in "a region supplied by the caller" (the caller passes in σg's region). All other cases → the heap.
4. Content-class constraint: place(c(A)) ⊒ place(A). When rules 2 and 3 compute something that does not satisfy this, lift c(A) up to place(A) (if it cannot be lifted, both go to the heap).

The object at allocation site s is created in place(ρ(s)).

## 5. Theorem and proof outline

**Theorem (safety).** After placement per Section 4, every execution step of the program maintains (I).

Proof: by induction on the number of execution steps, strengthening the induction hypothesis to
> **(J)** the object pointed to by the reference in variable x belongs to class ρ(x); the object pointed to by a reference in a field of a class-A object belongs to class c(A); objects of class A are all created in place(A) (for classes spanning functions: created in the region the caller chose for it on this call chain).

Check (J) is maintained for each operation in turn: `new` is guaranteed by placement; `x = y`, reading, writing fields, calls, and returns each correspond exactly to the equation of the corresponding rule; globals and unknown calls are guaranteed by the H mark and "the content of H is also H".
Derive (I) from (J): location is variable x ⇒ the object is in place(ρ(x)), which by placement rule 2 is an ancestor containing the scope x belongs to, hence ⊒; location is a field of a class-A object ⇒ the object is in place(c(A)) ⊒ place(A) (rule 4); location is a global or exception ⇒ the object's class has the H mark and is in the heap. ∎

(A full proof would spell out rule 3's "region supplied by the caller" case in detail: induction over the call chain. Skipped for now at the draft stage. Later, formalize the core language, (I), the rules, and this theorem in Lean.)

**Second property (region memory has an upper bound).** Regions do not hold "garbage once used up, but the region has not ended yet" things for too long: placement rule 2 takes the lowest common ancestor, so a class's objects are returned at the latest when "the scope containing the last variable that uses it" ends. Objects created in a loop and not carried out of the loop are returned each iteration. A function region's occupancy therefore does not grow with the loop count. (Recursion depth is a separate matter, like the stack.)

## 6. What these rules do not cover (outside the proof, backstopped by check mode)

- Whether the lowering (TS → core language) missed some kind of "write field" or "read field": backstopped by the "error on un-lowerable" structure and check mode.
- Whether the Rust implementation follows the rules: check mode (each object records the depth of the region it is in, asserts (I) when writing a reference, poisons values on return) + random programs.
- A conservative garbage collector scanning regions as roots: it only retains more, and does not affect (I).

## 7. Differences from the current implementation

The current `src/escape.rs` judges "where this value went" case by case per TS syntax pattern, with three tiers (dies within the function / dies in the caller via return / heap).
The new approach goes in a new file (`src/life.rs`), running side by side with the old analysis at first, comparing the two conclusions on pi and all tests; both where the new analysis says "region" but the old says "heap" and vice versa are reviewed class by class before switching.
After switching, "the proportion whose lifetime end can be determined" is recounted, and the old numbers are voided.

## 8. Precision that can be added later (none changes the invariant)

- Calls instantiate a separate summary of the callee per call site instead of whole-program unification (region polymorphism).
- Read-only references use "directed" rules instead of unification.
- Distinguish fields (currently all fields share one content class).
- Runtime assistance: "assume short-lived for now" regions (see notes), putting classes that cannot be proven into regions too, and maintaining (I) at runtime via write checks.
