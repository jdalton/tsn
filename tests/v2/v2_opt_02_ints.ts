export {};
// integer specialization must keep double semantics: -0, overflow past int32 and 2^53, NaN, bit operations
let sum = 0;
for (let i = 0; i < 1000; i++) sum += i;
console.log(sum);
let p = 1;
for (let i = 0; i < 40; i++) p = p * 2; // past int32
console.log(p, p + 1, p * 1024 * 1024 * 16);
let big = 2147483647;
big = big + 1;
console.log(big, big | 0, big >>> 0, -big | 0);
const z = 0;
const nz = z * -1;
console.log(1 / nz, nz, -z, 1 / -z);
let m = -4 % 2;
console.log(1 / m, 7 % 3, -7 % 3, 7 % -3);
let x = 5;
for (let i = 0; i < 3; i++) x = x - 2; // goes negative
console.log(x, -x, x * 0, 1 / (x * 0));
console.log(7 / 2, (7 / 2) | 0, ~5, ~-1, 1 << 31, (1 << 31) >>> 0, -1 >>> 0, -1 >> 28, 5 & -3, 5 ^ 3);
// counting down to -1
let c = 0;
for (let i = 10; i >= 0; i--) c += i;
console.log(c);
// nested loops and array indexes
const arr: number[] = [];
for (let i = 0; i < 10; i++) arr.push(i * i);
let acc = 0;
for (let i = 0; i < arr.length; i++) for (let j = 0; j < i; j++) acc += arr[j] % 7;
console.log(acc, arr[arr.length - 1], arr[100], arr[-1]);
// a loop bound from a parameter
function tri(n: number): number {
  let t = 0;
  for (let i = 1; i <= n; i++) t += i;
  return t;
}
console.log(tri(10), tri(0), tri(2.5), tri(-3));
// NaN through integer-looking code
let q = 0 / 0;
console.log(q | 0, q + 1, q === q);
let hash = 0;
const s = "hello world";
for (let i = 0; i < s.length; i++) hash = (hash * 31 + i) | 0;
console.log(hash);
let w = 1;
for (let i = 0; i < 60; i++) w = w * 3; // past 2^53: doubles round
console.log(w, w + 1 === w);
