export {};
// Counted loops over arrays of numbers: a 64-bit counter in the fast copy, vectorized by gcc. Overlapping arrays, strides,
// offsets, the counter after the loop, limits past the end, elements that are no numbers.
function axpy(a: number[], b: number[], k: number, n: number): number {
  let i = 0;
  for (; i < n; i++) a[i] = a[i] + k * b[i];
  return i;
}
function shift(a: number[], n: number): number {
  let last = -1;
  for (let i = 0; i + 1 < n; i++) {
    a[i + 1] = a[i];
    last = i;
  }
  return last;
}
function shiftBack(a: number[], n: number): void {
  for (let i = 1; i < n; i++) a[i - 1] = a[i] + a[i - 1];
}
function strided(a: number[], b: number[], step: number): string {
  let s = 0;
  let i = 0;
  for (i = 0; i < a.length; i += 2) s += a[i] * 2 - b[i];
  let j = 0;
  for (; j < a.length; j += step) s += a[j];
  return s + " " + i + " " + j;
}
function find(a: number[], x: number): number {
  for (let i = 0; i < a.length; i++) if (a[i] === x) return i;
  return -1;
}
function index(a: number[]): number[] {
  for (let i = 0; i < a.length; i++) a[i] = i;
  return a;
}
function neg(a: number[]): number[] {
  for (let i = 0; i < a.length; i++) a[i] = -a[i];
  return a;
}
function down(a: number[]): string {
  let s = "";
  for (let i = a.length - 1; i >= 0; i--) if (i % 7 === 3) s += a[i] + ",";
  return s;
}
const seq = (n: number, f: (i: number) => number): number[] => {
  const r: number[] = [];
  for (let i = 0; i < n; i++) r.push(f(i));
  return r;
};
for (const n of [0, 1, 2, 3, 4, 7, 16, 33]) {
  const a = seq(n, (i) => i * 1.5);
  const b = seq(n, (i) => 1 / (i + 1));
  console.log(n, axpy(a, b, 3, n), a.map((x) => x.toFixed(3)).join(" "));
  console.log(axpy(a, a, 1, n), a.length, a[n - 1]);
  console.log(shift(a, n), a.join(" "));
  const c = seq(n, (i) => i);
  shiftBack(c, n);
  console.log(c.join(" "), strided(c, index(seq(n, () => 9)), 3), find(c, n), find(c, -5));
  console.log(neg(index(c)).join(" "), Object.is(c[0], -0), down(c));
}
// past the end: NaN from undefined, the array grows
const g = [1, 2, 3];
console.log(axpy(g, [1, 1], 2, 5), g.join(" "), g.length);
console.log(axpy([], [1], 2, 2), shift([5], 3));
// holes, strings, booleans among the numbers
const h: number[] = [1, 2, 3, 4, 5, 6, 7, 8];
delete (h as unknown as Record<string, number>)["3"];
console.log(axpy(h, [1, 2, 3, 4, 5, 6, 7, 8], 1, 8), h.join(" "));
const m = [1, "2", 3, true, null, 4] as unknown as number[];
console.log(axpy(m, m, 1, 6), m);
// NaN and -0 pass through
const z = [NaN, -0, 0, Infinity, -Infinity, 5e-324, 1e308];
console.log(axpy(z, z, 1, z.length), z, Object.is(z[1], -0));
// the counter and other values after leaving in the middle
function until(a: number[], max: number): string {
  let i = 0;
  let s = 0;
  while (i < a.length) {
    s += a[i];
    if (s > max) break;
    i++;
  }
  return i + " " + s;
}
console.log(until(seq(100, (i) => i), 1000), until(seq(100, (i) => i), 1e9), until([], 1), until([NaN, 1, 2], 0));
// a nest
const N = 24;
const A = seq(N, (i) => i % 5), rows: number[][] = [];
for (let i = 0; i < N; i++) {
  const row = seq(N, () => 0);
  for (let j = 0; j < N; j++) {
    const x = A[j] - i;
    for (let k = 0; k < N; k++) row[k] = row[k] + x * A[k];
  }
  rows.push(row);
}
console.log(rows.map((r) => r[7]).join(" "), rows[3].join(" "));
