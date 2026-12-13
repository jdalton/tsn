// Bitwise operations and integer inference together: the result is always a 32-bit integer, and the operands can be any number.
// 1. Common hashes: FNV-1a (not using Math.imul, but a split multiplication), xorshift, multiply by 31
function fnv(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h;
}
function xorshift(seed: number, n: number): number {
  let x = seed | 0;
  let acc = 0;
  for (let i = 0; i < n; i++) {
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    acc = (acc + (x >>> 0)) % 1000000007;
  }
  return acc;
}
function h31(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
console.log("hash", fnv("hello world"), fnv(""), xorshift(2463534242, 1000), xorshift(-1, 10), h31("the quick brown fox jumps over the lazy dog"), h31(""));

// 2. Operands are not integers within 32 bits: large numbers, negatives, non-integers, NaN, infinity
const big = 9007199254740991;
const mid = 4294967296 + 5;
let frac = 7.9;
let nan = NaN;
let inf = Infinity;
console.log("wide", big | 0, big >>> 0, mid | 0, mid >> 1, mid >>> 1, (mid * 3) & 0xff, -mid | 0, -mid >>> 0, 2147483648 | 0, 2147483647 + 1 | 0, -2147483649 | 0);
console.log("odd", frac | 0, -frac | 0, frac >> 1, ~frac, nan | 0, ~nan, nan >>> 0, inf | 0, -inf >>> 0, inf & 1, 1e21 | 0, 1.5e10 >>> 0, -0 | 0, 1 / (-0 | 0));
frac = frac * 2;
nan = nan + 1;
inf = -inf;
console.log("odd2", frac & 3, nan ^ 5, inf >> 2);

// 3. Shift amounts: greater than 31, negative, non-integer
const one = 1;
let sh = 33;
console.log("shift", one << 31, one << 32, one << sh, one << -1, 256 >> 33, -256 >> 1, -256 >>> 28, -1 >>> 0, -1 >>> 31, -1 >>> 32, 5 << 2.9, 1 << 30 << 1, (1 << 31) - 1);
sh = sh + 30;
console.log("shift2", one << sh, 0x80000000 >> sh, 0x80000000 >>> (sh & 7));

// 4. Compound assignment, mixed with other operations
let m = 0xf0f0;
m &= 0xff00;
m |= 0x0003;
m ^= 0x1001;
m <<= 4;
m >>= 2;
m >>>= 1;
let flags = 0;
for (let i = 0; i < 40; i++) {
  if (i % 3 === 0) flags |= 1 << (i % 32);
  if (i % 7 === 0) flags ^= 1 << (i % 31);
}
let neg = -12345;
neg >>>= 4;
let cnt = 0;
for (let v = 0xdeadbeef | 0; v !== 0; v = v & (v - 1)) cnt++;
console.log("compound", m, flags, flags >>> 0, neg, cnt, ~m, ~~m, ~-1, ~0 >>> 0);

// 5. Bitwise result used as an index, as the operand of a modulo, as a loop bound
const table: number[] = [];
for (let i = 0; i < 16; i++) table.push((i * i) ^ 5);
let t = 0;
let state = 12345;
for (let i = 0; i < 200; i++) {
  state = (state * 1103515245 + 12345) & 0x7fffffff;
  t = (t + table[state & 15] * table[(state >> 8) & 15] + (state % 7)) % 1000003;
}
let pop = 0;
for (let i = 0; i < 1 << 6; i++) pop += table[i & 15] & 1;
const halfLen = table.length >> 1;
console.log("index", t, state, pop, table[halfLen], table[table.length - 1 >> 1], table[(halfLen | 1) ^ 3]);

// 6. Boolean and bitwise operations, mixed with comparisons
const yes = true;
console.log("bool", (5 > 3 ? 1 : 0) | 2, Number(yes) << 3, (7 & 2) === 2, (8 | 1) > 8, 6 ^ 6 || 9);
