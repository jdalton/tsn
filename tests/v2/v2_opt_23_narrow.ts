export {};
// Round 3 (w166): branch narrowing in the whole-program solve. A number read in a block dominated by a taken comparison is
// narrowed by it (loop counters keep their bounds across calls), singletons stay exact (`b * 64`), an operand with no value
// yet is bottom (a callee's loop solved before its callers flow their arguments), and loads stay doubles. Every result
// here must be what Node prints: the edges are counters past 2^31, negative ranges, flipped and `<=` / `===` comparisons,
// fractional bounds and keys, and a counter that leaves the int32 range inside the loop.
function tag(i: number): number {
  return i % 7;
}
function rec(i: number): { id: number; tag: number; half: number } {
  return { id: i, tag: i % 7, half: i / 2 };
}
function batch(start: number, n: number): number {
  let acc = 0;
  for (let i = 0; i < n; i++) acc += tag(start + i) + rec(start + i).tag;
  return acc;
}
let total = 0;
for (let b = 0; b < 300; b++) total += batch(b * 64, 64);
console.log("batch", total);

// flipped comparison (bound on the left), `<=`, a negative start
function down(n: number): number {
  let s = 0;
  for (let i = -n; n >= i; i += 3) s += i % 5;
  return s;
}
console.log("down", down(100), down(7), down(0));

// a counter that crosses 2^31 inside the loop: the narrowed range must not claim int32
function big(start: number, n: number): number {
  let s = 0;
  for (let i = start; i < start + n; i++) s += i % 1000;
  return s;
}
console.log("big", big(2147483640, 20), big(4294967290, 10), big(9007199254740980, 5));

// fractional bound and fractional start: no integer claims
function frac(n: number, from: number): number {
  let s = 0;
  for (let i = from; i < n; i++) s += i % 2;
  return s;
}
console.log("frac", frac(10.5, 0), frac(5, 0.25), frac(-3.5, -7));

// === narrowing and an element key from a narrowed counter
function eqk(xs: number[], k: number): number {
  let s = 0;
  for (let i = 0; i < xs.length; i++) {
    if (i === k) s += xs[i] * 100;
    else s += xs[i];
  }
  return s;
}
console.log("eqk", eqk([1, 2, 3, 4], 2), eqk([5, 6], 7), eqk([], 0));

// a counter passed through an object field (a load: stays a double) and back into arithmetic
type Cur = { pos: number };
function scan(c: Cur, src: number[]): number {
  let s = 0;
  for (let i = c.pos; i < src.length; i++) s += src[i] % 3;
  c.pos = src.length;
  return s;
}
const c: Cur = { pos: 1 };
console.log("scan", scan(c, [4, 5, 6, 7, 8]), c.pos, scan({ pos: 0.5 }, [1, 2, 3]));

// keys derived from values computed before the caller's arguments arrive (bottom key must not unseal the array)
function fill(n: number): number[] {
  const a: number[] = [];
  for (let i = 0; i < n; i++) a.push(0);
  for (let j = 0; j < n; j++) a[(j * 3) % n] = j;
  return a;
}
console.log("fill", fill(5).join(","), fill(1).join(","), fill(0).length);
