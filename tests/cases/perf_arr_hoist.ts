// Caching the array header outside the loop (codegen/hoist.rs): various code where the array grows, moves, or shrinks inside the loop, with results identical to not caching.

// Appending at the end by index (k == length): takes the slow path and grows, after which the cache must be re-read
const a: number[] = [1, 2, 3];
let i = 0;
while (i < 2000) {
  a[a.length] = a[i] + 0.5;
  i++;
}
console.log(a.length, a[0], a[1999], a[a.length - 1]);

// An array of integer elements, appended the same way
const b: number[] = [5];
for (let k = 0; k < 3000; k++) {
  b[k + 1] = b[k] + 2;
}
console.log(b.length, b[0], b[3000]);

// A called function pushes into the same array (cannot cache)
const c: number[] = [0];
function grow(x: number): void {
  c.push(x);
}
for (let k = 0; k < 1000; k++) {
  grow(c[k] * 2 + 1);
}
console.log(c.length, c[999], c[1000]);

// A called function shrinks the array
const d: number[] = [];
for (let k = 0; k < 100; k++) d.push(k * 3);
function cut(): void {
  d.length = d.length - 1;
}
let sd = 0;
let j = 0;
while (j < d.length) {
  sd += d[j];
  if (j % 10 === 0) cut();
  j++;
}
console.log(d.length, sd);

// Pushing into the same array through another variable
const e: number[] = [1];
const alias = e;
for (let k = 0; k < 500; k++) {
  alias.push(e[k] + 1);
}
console.log(e.length, e[499], e[500]);

// Replacing the array variable inside the loop
let f: number[] = [1, 2, 3];
let sf = 0;
for (let k = 0; k < 6; k++) {
  sf += f[k % 3];
  if (k === 2) f = [10, 20, 30];
}
console.log(sf);

// Nested loops, compound assignment, ++, boolean arrays
const g: number[] = [];
for (let k = 0; k < 64; k++) g.push(k);
const seen: boolean[] = [];
for (let k = 0; k < 64; k++) seen.push(false);
for (let r = 0; r < 10; r++) {
  for (let k = 0; k < 64; k++) {
    g[k] += r;
    g[(k * 7) % 64]++;
    if (g[k] % 3 === 0) seen[k] = true;
  }
}
let sg = 0;
let ns = 0;
for (let k = 0; k < 64; k++) {
  sg += g[k];
  if (seen[k]) ns++;
}
console.log(sg, ns);

// The index is not an integer (takes the double path), out-of-bounds reads yield undefined
const h: number[] = [1.5, 2.5];
let sh = 0;
let x = 0.5;
while (x < 4) {
  const v = h[Math.floor(x)];
  if (v !== undefined) sh += v;
  h[h.length] = x;
  x += 0.75;
}
console.log(h.length, sh, h[h.length - 1]);

// Local arrays inside functions, parameter arrays
function sum2(p: number[], n: number): number {
  const q: number[] = [];
  for (let k = 0; k < n; k++) q.push(k);
  let s = 0;
  for (let k = 0; k < n; k++) {
    s += p[k % p.length] * q[k];
    q[k] = s % 7;
  }
  let t = 0;
  for (let k = 0; k < q.length; k++) t += q[k];
  return s + t;
}
console.log(sum2([1, 2, 3], 50), sum2([0.5], 20));

// Two variables point to the same array; appending by index through one (growing, moving), reading through the other: the cache must be re-read accordingly
function twin(src: number[]): number {
  const p = src;
  const q = src;
  let s = 0;
  for (let k = 0; k < 2000; k++) {
    p[p.length] = k;
    s += q[q.length - 1] + q[k];
  }
  return s + q.length;
}
console.log(twin([1, 2, 3]));

// Writing the same array inside another expression (not a variable): must also be re-read afterward
const holder = { arr: [0.5] };
const view: number[] = holder.arr;
let sv = 0;
for (let k = 0; k < 1500; k++) {
  holder.arr[holder.arr.length] = k + 0.25;
  sv += view[view.length - 1];
}
console.log(sv, view.length);
