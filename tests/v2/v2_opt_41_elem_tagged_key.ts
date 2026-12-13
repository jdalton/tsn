export {};
// Round 5 (w173): element access whose key is a number or undefined / null / a string (OOp::ArrGetV / ArrSetV), and a
// read with a possibly-undefined key that keeps the array's facts (predict.rs get_elem: "undefined" / "null" keys).
const keys: number[] = [5, 3, 9, 1];
const idx: number[] = [2, 0];
const out: (number | undefined)[] = [];
for (let t = 0; t < 4; t++) {
  const lo = idx[t];   // t >= 2: undefined
  out.push(keys[lo as number]);
  keys[lo as number] = 7;
}
console.log(out.join(","), keys.join(","), Object.keys(keys).join(","));
const m: (number | string | null)[] = [1, "1", null, 2.5, -1, "length"];
const a: number[] = [10, 20, 30];
for (let i = 0; i < m.length; i++) console.log(String(m[i]), String(a[m[i] as number]));
a[null as unknown as number] = 4;
console.log(a.length, (a as unknown as Record<string, number>)["null"], a[null as unknown as number] + 1);
let s = 0;
for (let i = 0; i < 3; i++) s += a[i] * 2;
console.log(s);
