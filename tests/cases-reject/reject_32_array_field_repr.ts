// expect-error: error[TSN2011]: conversion between two kinds of array of object is not supported yet: the object fields inside differ or are stored differently, and the container is shared by both sides so it cannot be copied
// An array of two kinds of objects whose same-named fields have different representations (number / number or string): they share one array,
// and the original is read again after the conversion (so a copy would diverge from it), so it can only be rejected explicitly.
// (Without the later read the copy is unobservable and it compiles: see cases/fresh_01_last_use_toplevel.ts.)
interface A { v: number; id: number }
interface B { v: number | string; id: number }
const as: A[] = [{ v: 1, id: 1 }];
const bs: B[] = as;
bs.push({ v: "s", id: 2 });
for (const b of bs) console.log(b.v, b.id);
console.log(as.length);
