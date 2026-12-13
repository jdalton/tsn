export {};
// after inlining a lib method and its callback (src/inline_fold.rs): the callable check of a closure made here is
// folded, the unused closure removed, and a captured const read directly
type Rec = { k: number; v: number };
const recs: Rec[] = [];
for (let i = 0; i < 50; i++) recs.push({ k: i % 5, v: i });
let out = 0;
for (let r = 0; r < 3; r++) {
  const sums: number[] = [];
  for (let d = 0; d < 5; d++) sums.push(0);
  recs.forEach((e: Rec) => {
    sums[e.k] = sums[e.k] + e.v;
  });
  out += sums[r];
  console.log(sums.join(","));
}
console.log("out", out);

// the closure also escapes: it stays, and sees the cell
const keep: Array<() => number> = [];
for (let r = 0; r < 2; r++) {
  const acc: number[] = [r];
  const f = (x: number) => {
    acc.push(x);
  };
  [1, 2].forEach(f);
  keep.push(() => acc.length);
  console.log(typeof f, acc.join(","));
}
console.log(keep.map((g) => g()).join(","));

// a let written twice: not a single-store cell
let total = 0;
let cur: number[] = [1];
[5, 6].forEach((x) => {
  total += x + cur.length;
});
cur = [1, 2, 3];
[7].forEach((x) => {
  total += x * cur.length;
});
console.log("total", total);

// not callable: still the TypeError
try {
  const notFn: any = 42;
  [1].forEach(notFn);
} catch (e) {
  console.log((e as Error).message);
}
