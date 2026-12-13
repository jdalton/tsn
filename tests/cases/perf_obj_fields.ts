// Number fields of object types treated as integer fields (codegen/objfields.rs)
type St = { p?: number; b?: number; i: number; q?: number };
const dat = new Uint8Array(100);
for (let k = 0; k < 100; k++) dat[k] = (k * 7) & 255;
function step(st: St): number {
  let pos = st.p || 0, bt = st.b ?? 5;
  let acc = 0;
  for (let k = 0; k < 10 && pos < 90; k++) {
    acc += dat[pos] + bt;
    pos += (dat[pos] & 3) + 1;
  }
  st.p = pos;
  st.b = bt + 1;
  return acc + st.i;
}
const s1: St = { i: 2 };
console.log(step(s1), step(s1), step(s1), s1.p, s1.b);
const s2: St = { i: 1, p: 0, b: 0 };
console.log(step(s2), s2.p, s2.b);
// q has had a non-integer written in: this whole group is not integers
const s3: St = { i: 0, q: 1.5 };
s3.q = (s3.q || 0) * 3;
console.log(s3.q, (s3.q || 0) + 1);
// A same-named property has a non-integer written into it in another object type: results are still correct even if p is also invalidated
const other = { p: 0.25, z: 1 };
console.log(other.p * 4, step({ i: 3, p: 1 }));
