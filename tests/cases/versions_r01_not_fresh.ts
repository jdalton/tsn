// Was refused at compile time (the copy would have lost the writes); now a dictionary view of the object (src/codegen/recview.rs): matches Node.
// The version read is not the freshly created object (what was assigned is still held elsewhere): when changing representation, a copy would diverge from the original, so it must be rejected.
interface Box { entries: Record<string, number> }
const keep = { a: 1, b: 2 };
keep.b += 1;
function aliased(): Box {
  let entries = { a: 1, b: 2 };
  entries.a += 1;
  entries = keep;
  return { entries };
}
const q = aliased();
q.entries.b = 6;
console.log(keep.a, keep.b);
