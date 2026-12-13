// Math functions of integers stay integers (predict_natives.rs math_int, lir_opt.rs): Math.floor(x / c) as the integer
// floor division, Math.trunc / Math.ceil of a non-negative quotient, floor / ceil / trunc / round / abs / min / max of
// integers. Every result against the double computation Node does, signs and zeros included.
export {};
function is(a: number, b: number): boolean { return Object.is(a, b); }
let bad = 0;
function chk(what: string, got: number, x: number, c: number) {
  // the reference: the operation on doubles the engine cannot see through
  const q = [x / c][0];
  const want = what === "floor" ? Math.floor(q) : what === "trunc" ? Math.trunc(q) : Math.ceil(q);
  if (!is(got, want) && bad++ < 10) console.log("BAD", what, x, c, got, want);
}
// binary search: the midpoint
function lowerBound(a: number[], x: number): number {
  let lo = 0, hi = a.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (a[mid] < x) lo = mid + 1; else hi = mid;
  }
  return lo;
}
const sorted: number[] = [];
for (let i = 0; i < 1000; i++) sorted.push(i * 3);
let acc = 0;
for (let i = -5; i < 3100; i += 7) acc += lowerBound(sorted, i);
console.log("lowerBound", acc);
// a binary heap: parent index
function siftUp(h: number[], i: number) {
  while (i > 0) {
    const p = Math.floor((i - 1) / 2);
    if (h[p] <= h[i]) break;
    const t = h[p]; h[p] = h[i]; h[i] = t;
    i = p;
  }
}
const heap: number[] = [];
let seed = 7;
for (let i = 0; i < 500; i++) { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; heap.push(seed % 1000); siftUp(heap, heap.length - 1); }
console.log("heap", heap[0], heap[1], heap[2], heap.length);
// every sign: floor of negative quotients, constants 1, 2, 3, 7, 10, 16, 2^31, 2^32, 2^53
for (let x = -40; x <= 40; x++) {
  chk("floor", Math.floor(x / 1), x, 1);
  chk("floor", Math.floor(x / 2), x, 2);
  chk("floor", Math.floor(x / 3), x, 3);
  chk("floor", Math.floor(x / 7), x, 7);
  chk("floor", Math.floor(x / 10), x, 10);
  chk("floor", Math.floor(x / 16), x, 16);
  chk("floor", Math.floor(x / 2147483648), x, 2147483648);
  chk("trunc", Math.trunc(x / 3), x, 3);
  chk("ceil", Math.ceil(x / 3), x, 3);
  chk("trunc", Math.trunc(x / 16), x, 16);
  chk("ceil", Math.ceil(x / 16), x, 16);
}
for (let x = 0; x <= 100; x++) {
  chk("trunc", Math.trunc(x / 3), x, 3);
  chk("ceil", Math.ceil(x / 3), x, 3);
  chk("ceil", Math.ceil(x / 8), x, 8);
  chk("trunc", Math.trunc(x / 7), x, 7);
  chk("ceil", Math.ceil(x / 1), x, 1);
}
// large integers (int64 range of the analysis), steps that are not powers of two
for (let k = 0; k < 2000; k++) {
  const x = k * 4503599627370 - 4503599627370000;
  chk("floor", Math.floor(x / 3), x, 3);
  chk("floor", Math.floor(x / 4294967296), x, 4294967296);
  chk("floor", Math.floor(x / 9007199254740992), x, 9007199254740992);
  chk("floor", Math.floor(x / 1000000007), x, 1000000007);
}
for (let k = 0; k < 2000; k++) {
  const x = k * 4503599627370;
  chk("trunc", Math.trunc(x / 3), x, 3);
  chk("ceil", Math.ceil(x / 3), x, 3);
  chk("ceil", Math.ceil(x / 1000000007), x, 1000000007);
}
// -0 where the operand may be negative: 1 / result
function inv(i: number): string { return String(1 / Math.trunc(i / 4)) + "," + String(1 / Math.ceil(i / 4)) + "," + String(1 / Math.floor(i / 4)); }
for (let i = -5; i <= 5; i++) console.log(i, inv(i));
// floor / ceil / trunc / round / abs / min / max of integers, used as indices and in integer arithmetic
const tab = [10, 20, 30, 40, 50, 60, 70, 80];
let s2 = 0;
for (let i = 0; i < 64; i++) {
  const j = i & 7;
  s2 += tab[Math.floor(j)] + tab[Math.round(j)] + tab[Math.ceil(j)] + tab[Math.trunc(j)] + tab[Math.abs(j - 7)] + tab[Math.min(j, 3)] + tab[Math.max(j, 4)];
  s2 += Math.abs(i - 32) * Math.min(i, 64 - i) - Math.max(i - 10, -5) + Math.floor(i / 3) % 5 + Math.floor(i / 4) * 2;
}
console.log("ints", s2);
// min / max / abs with -0, NaN and fractions must not take the integer path
function mm(a: number, b: number): string { return [Math.min(a, b), Math.max(a, b), Math.abs(a), Math.abs(b)].map((x) => (is(x, -0) ? "-0" : String(x))).join(" "); }
console.log(mm(0, -0), "|", mm(-0, 0), "|", mm(NaN, 1), "|", mm(-2147483648, 2147483647), "|", mm(1.5, -1.5), "|", mm(-3, -7));
let m3 = 0;
for (let i = -2147483648; i < -2147483600; i++) m3 += Math.abs(i) % 1000;
for (let i = 2147483600; i < 2147483647; i++) m3 += Math.abs(-i) % 1000 + Math.min(i + 1, 2147483647) % 7 + Math.max(-i - 2, -2147483648) % 7;
console.log("edges", m3);
// the quotient kept as a double when the dividend is not an integer
function half(x: number): number { return Math.floor(x / 2); }
console.log(half(7), half(-7), half(7.5), half(-0.5), is(half(-0), -0), half(1e300), half(NaN), half(Infinity), half(9007199254740993));
console.log("bad", bad);
