export {};
// Round 5 (w173): number reads by an integer key whose only uses are arithmetic: OOp::ArrGetIN with a checked receiver
// (an array or undefined: rows[i] past the end) and OOp::ArrGetFN on double arrays (holes, out of range, NaN elements).
const rows: number[][] = [];
for (let i = 0; i < 3; i++) {
  const r: number[] = [];
  for (let j = 0; j < 3; j++) r.push(i * 0.5 + j);
  rows.push(r);
}
let s = 0;
for (let i = 0; i < 3; i++) {
  const r = rows[i];
  for (let k = 0; k < 4; k++) s = s + 2 * r[k];   // k = 3: undefined, NaN
}
console.log(s);
let t = 0;
for (let i = 0; i < 3; i++) {
  const r = rows[i];
  for (let k = 0; k < 3; k++) t = t + 2 * r[k];
}
console.log(t);
try {
  let u = 0;
  for (let i = 0; i < 5; i++) {
    const r = rows[i];   // i >= 3: undefined, then a TypeError reading r[0]
    for (let k = 0; k < 3; k++) u = u + r[k] * 1;
  }
  console.log(u);
} catch (e) {
  console.log((e as Error).constructor.name);
}
const d: number[] = [1.5, 2.5];
d[5] = 4;   // holes 2..4
d.push(NaN);
let w = 0, holes = 0;
for (let k = 0; k < d.length + 1; k++) {
  const x = d[k] * 1;
  if (x !== x) holes++; else w = w + x;
}
console.log(w, holes);
