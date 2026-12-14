# Checking a prototype getter read

**On a fast return, ordinary lookup would call the predicted getter and read the same field on this receiver, with the same 64 bits.** Both cached positions must be usable before the helper reads them, even on a later miss.

Run from the repository root with Python and `z3-solver`.

```sh
python3 tools/fv/verify_getter_field.py
python3 tools/fv/test_verify_getter_field.py
```

The [checker](verify_getter_field.py) reads [tsn2_opt.h](../../rt/tsn2_opt.h) by default. Pass another header path to check an edit. It recognizes one helper sequence including the cache declaration, entry comparison and miss path. It extracts the rejection lists, slot operands and hit tests. Unknown syntax in that sequence, an unexpected answer or a solver timeout fails the check. Changes to the helpers may require updating the pattern and model together.

## What is checked

The checker follows a cache fill and considers a read at any later time. Immediate use after filling is the case with unchanged classes. It checks each dereference using only guards that have already run. For example, the access to the getter pair must be safe before we know whether the entry still matches. The safety queries ask for violations. Their results add no assumptions to later queries.

The final query looks up the outer key and the field again in the current layouts. The receiver must have no shadowing key, the direct prototype must supply the matching accessor, and the receiver must have its own unwatched numeric data field. Getter entries and receiver values are arbitrary **current** contents. No value is carried over from filling the cache.

Expect seven `unsat` results and one `sat` witness for a possible hit with distinct positions and an overflowing prototype. The tests edit the real source in memory. Swapping the saved indices can invalidate a slot. Skipping the entry check can leave both positions valid while the getter changes. A model violation means the sufficient conditions failed. Establishing a reachable JavaScript failure needs a separate runtime test, such as the [getter replacement regression](../../tests/v2/v2_getter_field.ts).

## Assumptions

- [Getter recognition](../../src/predict_class.rs) and [emission](../../src/lir_opt.rs) supply a private zero-initialized row, fixed ordinary keys and an entry that only returns `this.field`, possibly with a numeric check that passes on numbers. The function tag and code pointer identify that behavior.
- Under the [object layout](../../rt/tsn2_obj.h), objects have valid classes. Non-dictionary class identities are never recycled and fix the kind, prototype, keys, capacity and attributes. A [dictionary](../../rt/tsn2_dict.h) may change layout in place. The model conservatively allows such changes even without overflow.
- Lookup yields −1 or a valid index representable as both `int` and `uint32_t`. Attribute bits identify accessor pairs and watched properties. A nonempty layout has positive capacity. `tsn2_slot` handles overflow, where the last inline word holds a pointer. Plain property reads follow these descriptors.
- The model trusts preprocessing, helper primitives, the read-only check and the ordinary fallback. It assumes no concurrent changes, collection or user code during the fast path. It does not verify the compiler, allocation, exception handling or general C semantics.
