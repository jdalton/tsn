export {};
// Round 5 (w173): `arr[i](...)` on array sites is an element read plus a call with `this` = the array (predict.rs
// arr_elem_call): the closures in the array keep their facts (before: the array escaped, everything was Top).
const fs: ((x: number) => number)[] = [];
for (let i = 0; i < 4; i++) fs.push((x: number) => x * 10 + i);
let s = 0;
for (let r = 0; r < 100; r++) s += fs[r % 4](r);
console.log("sum", s);
// `this` is the array
const ms: (() => unknown)[] = [];
ms.push(function (this: unknown) { return Array.isArray(this) ? (this as unknown[]).length : -1; });
console.log("this", ms[0](), ms[0.0]());
// a hole / out of range / non-function element: TypeError
try {
  (fs as unknown as (() => void)[])[7]();
} catch (e) {
  console.log("caught", e instanceof TypeError);
}
const mixed: unknown[] = [1, (a: number) => a + 1];
try {
  (mixed as ((a: number) => number)[])[0](1);
} catch (e) {
  console.log("caught", e instanceof TypeError);
}
console.log((mixed as ((a: number) => number)[])[1](41));
