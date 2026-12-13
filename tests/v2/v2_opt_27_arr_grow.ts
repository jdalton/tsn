export {};
// Round 4: large array buffers grow in place when the memory after them is free (tsn2_gc_try_extend, called by
// tsn2_arr_reserve). Edges: two arrays growing alternately (each blocks the other: the copy path), an array that becomes
// old and then receives young objects in its extended part (cards), holes read back from the extended part (zeroed words
// must not be read as values), and length changes past the capacity.
type P = { k: number; s: string };
const a: P[] = [];
const b: number[] = [];
let other: P[] = [];
for (let i = 0; i < 20000; i++) {
  a.push({ k: i, s: "v" + (i % 10) });
  if (i % 3 === 0) b.push(i * 0.5);
  if (i % 1000 === 0) other = [];
  other.push({ k: -i, s: "o" });
}
let sk = 0;
let ss = 0;
for (let i = 0; i < a.length; i++) {
  sk += a[i].k;
  ss += a[i].s.length;
}
let sb = 0;
for (let i = 0; i < b.length; i++) sb += b[i];
console.log("grow", a.length, sk, ss, b.length, sb, other.length);

// alternate growth of two arrays of objects
const x: P[] = [];
const y: P[] = [];
for (let i = 0; i < 12000; i++) {
  x.push({ k: i, s: "x" });
  y.push({ k: 2 * i, s: "y" });
}
let t = 0;
for (let i = 0; i < x.length; i++) t += x[i].k + y[i].k;
console.log("alternate", x.length, y.length, t, x[11999].s, y[11999].k);

// holes and length past the capacity
const h: number[] = [];
for (let i = 0; i < 5000; i++) h.push(i);
h.length = 9000;
h[8999] = 1;
let holes = 0;
for (let i = 0; i < h.length; i++) if (h[i] === undefined) holes++;
console.log("holes", h.length, holes, h[4999], h[5000], h[8999], 5000 in h, 8999 in h);
for (let i = 0; i < 9000; i++) h.push(i);
console.log("after", h.length, h[17999], h[9000]);
