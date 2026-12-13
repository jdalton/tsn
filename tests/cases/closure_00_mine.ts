// Basic closure cases: capture by value, modification after capture, functions as arguments and return values, callbacks on arrays.
function makeCounter(start: number): () => number {
  let n = start;
  return () => {
    n = n + 1;
    return n;
  };
}
function apply(f: (x: number) => number, v: number): number {
  return f(v);
}
function double(x: number): number {
  return x * 2;
}
function adder(a: number): (b: number) => number {
  return (b) => a + b;
}
const c1 = makeCounter(10);
const c2 = makeCounter(100);
console.log(c1(), c1(), c2(), c1());
console.log(apply(double, 21), apply((x) => x + 1, 1), adder(3)(4));
const xs: number[] = [1, 2, 3, 4, 5, 6];
const factor = 3;
const ys = xs.map((x) => x * factor).filter((x) => x % 2 === 0);
let sum = 0;
ys.forEach((y) => {
  sum += y;
});
console.log(ys.length, sum, xs.reduce((a, b) => a + b, 0), xs.some((x) => x > 5), xs.every((x) => x > 1), xs.findIndex((x) => x === 4));
const fs: (() => number)[] = [];
for (const x of xs) {
  fs.push(() => x * x);
}
let t = 0;
for (const f of fs) t += f();
console.log(t);
