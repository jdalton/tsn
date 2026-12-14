// Multi-byte fill on offset views. Compare the entire backing store with
// individual writes to catch out-of-range stores and short final copies.
function sameBytes(a: ArrayBuffer, b: ArrayBuffer) {
  const x = new Uint8Array(a), y = new Uint8Array(b);
  for (let i = 0; i < x.length; i++) {
    if (x[i] !== y[i]) throw new Error("fill mismatch at " + i);
  }
}
for (const n of [0, 1, 2, 3, 5, 7, 8, 9, 31, 32, 33, 257, 1027]) {
  const x = new ArrayBuffer(8 * (n + 6));
  const y = new ArrayBuffer(x.byteLength);
  new Uint8Array(x).fill(0x5a);
  new Uint8Array(y).fill(0x5a);
  new Int16Array(x, 2, n + 4).fill(0x12345, 2, n + 2);
  const a = new Int16Array(y, 2, n + 4);
  for (let i = 2; i < n + 2; i++) a[i] = 0x12345;
  sameBytes(x, y);
  new Uint32Array(x, 4, n + 4).fill(0x89abcdef, 1, n + 1);
  const b = new Uint32Array(y, 4, n + 4);
  for (let i = 1; i < n + 1; i++) b[i] = 0x89abcdef;
  sameBytes(x, y);
  const c = new Float64Array(x, 8, n + 4);
  const d = new Float64Array(y, 8, n + 4);
  for (const v of [-0, 1.125, NaN]) {
    c.fill(v, 1, n + 1);
    for (let i = 1; i < n + 1; i++) d[i] = v;
    sameBytes(x, y);
  }
}
const words = new BigUint64Array(11);
words.fill(0x1122334455667788n, 2, -1);
console.log(words.join(","));
const a = new Int32Array(67);
let conversions = 0;
a.fill({ valueOf() { conversions++; return 0x7fffffff; } } as any);
console.log(a[0], a[33], a[66], conversions);
