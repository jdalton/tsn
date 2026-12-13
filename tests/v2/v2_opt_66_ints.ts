export {};
// Loops over arrays nothing is known of, with the integer typed arrays' copy
const kinds: any[] = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, Array];
function make(K: any, n: number, f: (i: number) => any): any {
  const a = new K(n);
  for (let i = 0; i < n; i++) a[i] = f(i);
  return a;
}
// the length of a match: compares, index sums of variables
function match(d: any, i: any, dif: any, max: any): any {
  let l = 0;
  for (; l < max && d[i + l] == d[i + l - dif]; ++l);
  return l;
}
for (const K of kinds) {
  const d = make(K, 64, (i) => i % 7);
  console.log(K.name, match(d, 7, 7, 40), match(d, 8, 7, 100), match(d, 8, 5, 10), match(d, 3, 7, 10), match(d, 60, 7, 100), match(d, 7.5, 7, 4), match(d, "7", 7, 4), match(d, 7, undefined, 3));
}
// a hash chain: elements as indices, stores of elements and of sums
function chain(d: any, head: any, prev: any, mask: any, st: any): any {
  let s = 0, n = 0, c: any;
  for (let i = 0; i < d.length; i++) {
    const h = (d[i] ^ (d[i + 1] << 2)) & mask;
    c = head[h];
    prev[i & 31] = c;
    head[h] = i - st;
    if (c) n++;
    if (c > i) s--;
    s += c + d[i] - 3;
  }
  return [s, n, c];
}
for (const K of kinds) for (const st of [0, 1, -5, 0.5, undefined]) {
  const d = make(K, 50, (i) => (i * 37) & 255);
  const head = make(K, 16, () => 0), prev = make(K, 32, () => 0);
  console.log(K.name, st, chain(d, head, prev, 15, st).join(), Array.from(head).join(), Array.from(prev).slice(0, 8).join());
}
// what is stored: out of range, fractions, -0, not numbers
function copyTo(to: any, from: any, add: any, n: any): any {
  let last;
  for (let i = 0; i < n; i++) to[i] = last = from[i] - add;
  return last;
}
const odd: any[] = [0, -0, 1.5, -1.5, 255, 256, -129, 65536, 2 ** 31, 2 ** 32 + 3, 2 ** 53, 1e300, NaN, Infinity, -Infinity];
for (const K of kinds) {
  console.log(K.name, String(make(K, odd.length, (i) => odd[i])));
  for (const F of kinds) for (const add of [0, 300, -0, 0.5, 2 ** 51, "3"] as any[]) {
    const to = new K(6);
    const r = copyTo(to, make(F, 6, (i) => odd[i + 2]), add, 6);
    console.log(F.name, add, String(to), Object.is(r, -0) ? "-0" : r);
  }
}
// the array the loop reads is the one it writes; past the end; other values written
function shift(a: any, b: any, n: any, v: any): any {
  let seen: any = 0;
  for (let i = 0; i < n; i++) {
    const x = a[i + 1];
    b[i] = x;
    if (x === undefined) seen = seen + 1;
    if (i == 2) b[i] = v;
    seen += a[i] & 3;
  }
  return seen;
}
for (const K of kinds) for (const v of [5, "7", null, undefined, true, -0] as any[]) {
  const a = make(K, 6, (i) => i + 1);
  console.log(K.name, v, shift(a, a, 6, v), Array.from(a).join(), shift(a, new Uint8Array(3), 8, v));
}
// sums that pass 2^53, 2^32; variables alive after the loop, and in what the loop calls
function grow(a: any, n: any, at: any, k: any): any {
  let s = 0, t = k, u = 1, i = 0;
  const log: any[] = [];
  for (; i < n; ++i) {
    s += a[i & 3];
    t = t + t;
    u = t - s;
    if (u > at) { log.push([i, s, t, u].join("/")); at = at * 1000; }
    a[(i + 1) & 3] = u;
  }
  return [s, t, u, i, log.join(" ")].join(" ");
}
for (const K of kinds) console.log(K.name, grow(make(K, 4, (i) => i * 60), 60, 1000, 1), grow(make(K, 4, (i) => -i), 20, 1000, -0), grow(make(K, 4, (i) => -i), 9, 10, 2 ** 48));
// ++ and -- and - on what is not a number
function dec(a: any, x: any, y: any): any {
  let r: any = 0;
  for (let i = 0; i < 4; i++) { x--; y++; r = a[x - y] | 0; if (a[i] > x) r += 10; if (a[i] !== y) r += 100; a[i] = x; }
  return [typeof x, String(x), String(y), r, String(a)].join(" ");
}
for (const [x, y] of [[9, 1], ["9", 2], [undefined, 1], [null, 0], [9, -0], [1.5, 0], [true, false]] as any[]) console.log(dec(new Uint16Array([1, 2, 3, 4]), x, y), dec([1, 2, 3, 4], x, y));
try { console.log(dec(new Int32Array(4), 9n, 1n)); } catch (e: any) { console.log(e.constructor.name, e.message); }
// an object on the way out of numbers
let calls = 0;
const obj = { valueOf() { calls++; return 3; } };
console.log(copyTo(new Int32Array(4), new Uint8Array([9, 8, 7, 6]), obj, 4), calls);
console.log(match(new Uint8Array(20), 5, obj, 8), calls);
