// Was refused at compile time (the copy would have lost the writes); now a dictionary view of the object (src/codegen/recview.rs): matches Node.
// The version read is the merge of two branches (one freshly created, one still held elsewhere): it cannot be said which expression produced it, so it must be rejected.
interface Box { entries: Record<string, number> }
const keep = { a: 1, b: 2 };
keep.b += 1;
function joined(c: boolean): Box {
  let entries = { a: 1, b: 2 };
  entries.a += 1;
  if (c) entries = keep;
  return { entries };
}
const p = joined(true);
p.entries.a = 5;
console.log(keep.a, keep.b);
