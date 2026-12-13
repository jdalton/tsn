// Counted loops over typed arrays (loop versioning, codegen/vecloop.rs): the unchecked fast copy runs only when
// a check before the loop proves every access in bounds; otherwise the original loop runs with JS semantics
// (out-of-bounds reads are undefined, out-of-bounds writes are ignored).
function sum(d: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < d.length; i++) s += d[i];
  return s;
}
function xorInto(a: Uint8Array, b: Uint8Array, out: Uint8Array): void {
  for (let i = 0; i < out.length; i++) out[i] = a[i] ^ b[i];
}
function axpy(x: Float64Array, y: Float64Array, k: number, c: number): void {
  for (let i = 0; i < x.length; i++) y[i] = x[i] * k + c;
}
function dot(a: Int32Array, b: Int32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
function addRange(a: Float32Array, from: number, to: number, v: number): void {
  for (let i = from; i < to; i++) a[i] += v;
}
function shiftLeft(a: Uint16Array, n: number): void {
  for (let i = 0; i < n; i++) a[i] = a[i + 1];
}
function copyClamped(src: Int16Array, dst: Uint8ClampedArray): void {
  for (let i = 0; i < src.length; i++) dst[i] = src[i];
}

const a = new Uint8Array(10), b = new Uint8Array(10);
for (let i = 0; i < 10; i++) { a[i] = i * 37; b[i] = 255 - i * 11; }
console.log(sum(a), sum(new Uint8Array(0)), sum(a.subarray(3, 7)));
const o = new Uint8Array(10);
xorInto(a, b, o); console.log(Array.from(o).join());
const short = new Uint8Array(4).fill(7);
xorInto(a, short, o); console.log(Array.from(o).join()); // b shorter: a[i] ^ undefined = a[i]
xorInto(a, b, a.subarray(2)); console.log(Array.from(a).join()); // out aliases a, shifted
const big = new Uint8Array(16);
xorInto(b, b, big); console.log(Array.from(big).join());

const x = new Float64Array([1, 2.5, -3, 1e300, NaN]), y = new Float64Array(5), y2 = new Float64Array(3), y3 = new Float64Array(8);
axpy(x, y, 2, 0.5); console.log(Array.from(y).join());
axpy(x, y2, 2, 0.5); console.log(Array.from(y2).join()); // writes past y2's end are ignored
axpy(x.subarray(1), y3, -1, 0); console.log(Array.from(y3).join());

const i1 = new Int32Array([2147483647, -2147483648, 5, 7]), i2 = new Int32Array([2147483647, 2147483647, -1]);
console.log(dot(i1, i1), dot(i1, i2), dot(i2, i1)); // a[3] * undefined = NaN

const f = new Float32Array(6);
addRange(f, 1, 4, 0.1); addRange(f, 4, 9, 1.5); addRange(f, -2, 1, 3); console.log(Array.from(f).join());
const u = new Uint16Array([1, 2, 3, 4, 5]);
shiftLeft(u, 3); console.log(Array.from(u).join());
shiftLeft(u, 5); console.log(Array.from(u).join()); // last read is out of bounds: undefined -> 0
const s16 = new Int16Array([-5, 0, 100, 300, -32768, 32767]), cl = new Uint8ClampedArray(6);
copyClamped(s16, cl); console.log(Array.from(cl).join());
