// A small object that would be stored by value (never written as a struct) used as a dictionary that is written: the view needs the
// object's identity, so the shape is stored by pointer (codegen/identity.rs) and the write reaches the original.
function total(d: Record<string, number>): number {
  let s = 0;
  for (const k in d) s += d[k];
  return s;
}
function grow(d: Record<string, number>): void {
  d.extra = 1;
  d.a = 10;
}
const keep = { a: 1, b: 2 };
console.log(total(keep), keep.a);
grow(keep);
console.log(total(keep), keep.a, JSON.stringify(keep as Record<string, number>));
