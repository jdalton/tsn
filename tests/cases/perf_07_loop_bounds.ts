// Hoist the innermost loop's index check out of the loop: check once before the loop starts, and if it holds, the whole loop no longer checks on each iteration.
// Everything here is in-bounds code, and the results must match Node; out-of-bounds cases are compared with the optimization toggled in tests/cases-same/.

// 1. Standard form: the bound is a constant, a variable, or length
const N = 50;
const a: number[] = [];
const b: number[] = [];
for (let i = 0; i < N; i++) {
  a.push(i * 1.5);
  b.push(N - i);
}
let dot = 0;
for (let i = 0; i < N; i++) dot += a[i] * b[i];
let dot2 = 0;
for (let i = 0; i < a.length; i++) dot2 += a[i] * b[i];
const n2 = a.length;
let dot3 = 0;
for (let i = 0; i < n2; i++) dot3 += a[i] * b[i];
let dot4 = 0;
for (let i = 0; i <= N - 1; i++) dot4 += a[i] * b[i];
console.log("dot", dot, dot2, dot3, dot4);

// 2. Index with an offset: a[i - 1], a[i + 1], a[i + 2]
let drops = 0;
for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1]) drops++;
let pairs = 0;
for (let i = 0; i < a.length - 1; i++) pairs += a[i + 1] - a[i];
let tri = 0;
for (let i = 0; i + 2 < N; i++) tri += a[i] + a[i + 1] * a[i + 2];
let tri2 = 0;
for (let i = 2; i < N; i += 3) tri2 += a[i] - a[i - 2] + b[i - 1];
console.log("offset", drops, pairs, tri, tri2);

// 3. Writes: filling, in-place modification, two arrays that are actually the same one
const c: number[] = [];
for (let i = 0; i < N; i++) c.push(0);
for (let i = 0; i < N; i++) c[i] = a[i] + b[i];
for (let i = 0; i < N; i++) c[i] = c[i] * 2 + c[N - 1 - i];
const alias = c;
for (let i = 1; i < N; i++) alias[i] = alias[i] + c[i - 1];
let csum = 0;
for (let i = 0; i < c.length; i++) csum = (csum * 31 + c[i]) % 1000000007;
console.log("write", csum, c[0], c[N - 1]);

// 4. break / continue / if in the loop body, with an inner loop inside an outer loop
let found = -1;
for (let i = 0; i < N; i++) {
  if (a[i] < 10) continue;
  if (b[i] < 20) {
    found = i;
    break;
  }
}
const grid: number[][] = [];
for (let i = 0; i < 6; i++) {
  const row: number[] = [];
  for (let j = 0; j < 7; j++) row.push(i * 10 + j);
  grid.push(row);
}
let gsum = 0;
for (let i = 0; i < grid.length; i++) {
  const row = grid[i];
  for (let j = 0; j < row.length; j++) gsum += row[j] * (j + 1);
  for (let j = 1; j < 7; j++) row[j] = row[j] + row[j - 1];
}
let trace = 0;
for (let i = 0; i < 6; i++) trace += grid[i][i];
console.log("flow", found, gsum, trace, grid[5][6]);

// 5. Cases that cannot be hoisted (keep checking each iteration, same results): calling a function in the loop, changing the length, replacing the array, changing the loop bound
const grow: number[] = [1, 2, 3];
let gs = 0;
for (let i = 0; i < grow.length; i++) {
  if (grow.length < 8) grow.push(grow[i] + 10);
  gs += grow[i];
}
const shrink: number[] = [1, 2, 3, 4, 5, 6, 7, 8];
let ss = 0;
for (let i = 0; i < shrink.length; i++) {
  if (i === 2) shrink.length = 5;
  ss += shrink[i];
}
let cur: number[] = [1, 2, 3, 4];
const other: number[] = [10, 20, 30, 40, 50, 60];
let sw = 0;
for (let i = 0; i < cur.length; i++) {
  sw += cur[i];
  if (i === 1) cur = other;
}
let lim = 3;
let ls = 0;
for (let i = 0; i < lim; i++) {
  ls += other[i];
  if (i === 2 && lim < 6) lim = 6;
}
function bump(xs: number[]): number {
  xs.push(xs.length);
  return xs.length;
}
const bumped: number[] = [0];
let bs = 0;
for (let i = 0; i < bumped.length && i < 6; i++) bs += bumped[i] + bump(bumped);
console.log("nohoist", gs, grow.length, ss, sw, ls, bs, bumped.length);

// 6. Elements that are not numbers: booleans, strings, objects; empty arrays; parameter arrays inside functions
interface P {
  x: number;
  y: number;
}
const flags: boolean[] = [];
const names: string[] = [];
const pts: P[] = [];
for (let i = 0; i < 20; i++) {
  flags.push(i % 3 === 0);
  names.push("n" + i);
  pts.push({ x: i, y: i * i });
}
let fc = 0;
let nl = 0;
let ps = 0;
for (let i = 0; i < flags.length; i++) if (flags[i]) fc++;
for (let i = 0; i < names.length; i++) nl += names[i].length;
for (let i = 0; i < pts.length; i++) ps += pts[i].x * pts[i].y;
for (let i = 0; i < 20; i++) flags[i] = !flags[i];
let fc2 = 0;
for (let i = 0; i < 20; i++) if (flags[i]) fc2++;
function total(xs: number[], n: number): number {
  let t = 0;
  for (let i = 0; i < n; i++) t += xs[i];
  return t;
}
function scale(xs: number[], ys: number[], k: number): void {
  for (let i = 0; i < xs.length; i++) ys[i] = xs[i] * k;
}
const empty: number[] = [];
const out: number[] = [];
for (let i = 0; i < N; i++) out.push(0);
scale(a, out, 2);
scale(empty, out, 3);
console.log("kinds", fc, nl, ps, fc2, total(a, N), total(a, 0), total(empty, 0), total(out, 10), total(a, 10.5));

// 7. Loop variable does not start at 0, goes backwards, step is not 1, or the bound is computed
let rev = 0;
for (let i = N - 1; i >= 0; i--) rev = rev * 3 + a[i];
let ev = 0;
for (let i = 0; i < N; i += 2) ev += a[i];
let mid = 0;
for (let i = 10; i < N - 10; i++) mid += a[i] * b[i + 10] - a[i - 10];
let half = 0;
for (let i = 0; i < N / 2; i++) half += a[i * 2];
console.log("shape", rev % 1000003, ev, mid, half);

// 8. Writing at an index exactly equal to the length appends at the end: the array grows inside the loop, and the bounds and other arrays' checks must stay correct accordingly
const grown: number[] = [];
for (let i = 0; i < 10; i++) grown[i] = i * i;
const src8: number[] = [1, 2, 3];
const dst8: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
for (let i = 0; i < src8.length; i++) {
  dst8[i] = src8[i] * 10;
  if (src8.length < 7) src8[src8.length] = i + 100;
}
const tail8: number[] = [5];
for (let i = 0; i < 6; i++) tail8[i + 1] = tail8[i] + i;
const both: number[] = [1, 1];
for (let i = 2; i < 12; i++) both[i] = both[i - 1] + both[i - 2];
const pair8: number[] = [];
const copy8: number[] = [];
for (let i = 0; i < grown.length; i++) {
  pair8[i] = grown[i] + 1;
  copy8[copy8.length] = pair8[i] * 2;
}
let stackTop = 0;
const stack8: number[] = [];
for (let i = 0; i < 20; i++) {
  if (i % 3 === 2 && stackTop > 0) stackTop--;
  else {
    stack8[stackTop] = i;
    stackTop++;
  }
}
console.log("append", grown.join(","), src8.join(","), dst8.join(","), tail8.join(","), both.join(","), pair8.length, copy8.join(","), stackTop, stack8.join(","));
