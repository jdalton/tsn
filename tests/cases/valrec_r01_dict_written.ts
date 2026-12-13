// Was refused at compile time (the copy would have lost the writes); now a dictionary view of the object (src/codegen/recview.rs): matches Node.
// A small object stored by value converted to a dictionary and then written through the dictionary: if copied, the original would not see the write (Node prints 5 5, previously it silently printed 1 5).
const keep = { a: 1, b: 2 };
const r: Record<string, number> = keep;
r.a = 5;
console.log(keep.a, r.a);
