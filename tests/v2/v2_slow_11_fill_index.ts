// An array filled by index in a loop (`a[i] = v` with i at a.length: rrule's `repeat`): in the loop's fast copy the store
// appends in place while the array has room. What must stay right: the length the loop sees, the elements kind, arrays that
// may not grow (preventExtensions / seal / freeze), indices past the length (holes), typed arrays
// (no append), two names for one array, objects appended to an old array (the collector's barrier).
"use strict";
export {};
function repeat(value: any, times: number): any[] {
  const array: any[] = [];
  for (let i = 0; i < times; i++) array[i] = value;
  return array;
}
const r1 = repeat(7, 100), r2 = repeat("x", 33), r3 = repeat(null, 5), r4 = repeat({ k: 1 }, 40);
console.log(r1.length, r1[0], r1[99], r2.length, r2.join("").length, r3.length, r3[4], r4.length, r4[39].k, r4[0] === r4[39]);
// mixed kinds: numbers, then a string, then an object, in one loop
function mixed(n: number): any[] {
  const a: any[] = [];
  for (let i = 0; i < n; i++) a[i] = i % 7 == 3 ? "s" + i : i % 11 == 5 ? { i } : i * 1.5;
  return a;
}
const m = mixed(200);
console.log(m.length, m[3], m[5].i, m[2], m[199], typeof m[150]);
// the loop reads its length while it fills
function lens(n: number): number {
  const a: number[] = [];
  let s = 0;
  for (let i = 0; i < n; i++) { a[i] = i; s += a.length + a[i]; }
  return s;
}
console.log(lens(1000));
// an array that may not grow: in strict code the store throws
function fill(a: any[], n: number): string {
  try { for (let i = a.length; i < n; i++) a[i] = i; return "ok " + a.length; } catch (e) { return (e as Error).constructor.name + " " + a.length; }
}
const pe: number[] = [1, 2]; Object.preventExtensions(pe);
const se: number[] = [1, 2]; Object.seal(se);
const fr: number[] = [1, 2]; Object.freeze(fr);
const ok: number[] = [1, 2];
console.log(fill(pe, 10), fill(se, 10), fill(fr, 10), fill(ok, 10), ok.join());
// the same with the array made in the function that fills it
function made(how: number, n: number): string {
  const a: any[] = [];
  a[0] = 1; a[1] = 2;
  if (how == 1) Object.preventExtensions(a); else if (how == 2) Object.seal(a); else if (how == 3) Object.freeze(a);
  try { for (let i = 2; i < n; i++) a[i] = "v" + i; return "ok " + a.length + " " + a[n - 1]; } catch (e) { return (e as Error).constructor.name + " " + a.length; }
}
console.log(made(0, 9), made(1, 9), made(2, 9), made(3, 9));
// past the length: a hole, then the rest
function gaps(n: number): any[] {
  const a: any[] = [];
  for (let i = 0; i < n; i++) a[i * 2] = i;
  return a;
}
const g = gaps(10);
console.log(g.length, 1 in g, g[1], g[18], g.filter(() => true).length);
// a typed array or an array through one name: no append past a typed array's end
function into(a: any, n: number): number {
  for (let i = 0; i < n; i++) a[i] = i + 0.5;
  return a.length;
}
const ta = new Float64Array(4);
console.log(into(ta, 10), ta[3], (ta as any)[5], into([], 10), into(new Int8Array(3), 6));
// two names for one array
function two(a: number[], b: number[], n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) { a[i] = i; s += b.length; }
  return s;
}
const one: number[] = [];
console.log(two(one, one, 50), one.length);
// objects appended to an array that lives long (old) while the loop allocates
const keep: any[] = [];
let tot = 0;
for (let round = 0; round < 30; round++) {
  const base = keep.length;
  for (let i = 0; i < 300; i++) keep[base + i] = { v: round * 1000 + i, s: "k" + i };
  const junk: any[] = [];
  for (let i = 0; i < 2000; i++) junk[i] = [i, { i }];
  tot += junk.length;
}
let chk = 0;
for (let i = 0; i < keep.length; i++) chk = (chk * 31 + keep[i].v + keep[i].s.length) | 0;
console.log(keep.length, chk, tot);
