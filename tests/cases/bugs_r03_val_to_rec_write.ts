// Was refused at compile time (the copy would have lost the writes); now a dictionary view of the object (src/codegen/recview.rs): matches Node.
// docs/bugs.md (w-arch6): a by-value object converted to a Record was a copy (writes through the Record lost); now refused.
const keep = { a: 1, b: 2 }; const r: Record<string, number> = keep; r.a = 5; console.log(keep.a, r.a);
