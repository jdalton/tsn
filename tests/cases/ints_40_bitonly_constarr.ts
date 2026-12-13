// A parameter used only through bitwise operations, a read-only small constant array, a typed-array read that stops on out-of-bounds, (x / 2**32) | 0
const add3 = (a: number, b: number, c: number) => (a >>> 0) + (b >>> 0) + (c >>> 0);
const hi = (low: number, a: number, b: number) => (a + b + ((low / 2 ** 32) | 0)) | 0;
const K = Uint32Array.from([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0xffffffff]);
const W = new Uint32Array(5);
function mix(n: number): number {
  let acc = 0;
  for (let i = 0; i < 20; i++) {
    let s;
    if (i < 10) s = [7, 12, 17, 22];
    else s = [5, 9, 14, 20];
    const k = i % 5;
    W[k] = (W[k] + K[k] + i * n) >>> 0;
    const l = add3(W[k], K[k], acc);
    acc = hi(l, acc, s[i % 4]) ^ (l | 0);
  }
  return acc;
}
let t = 0;
for (let n = 0; n < 50; n++) t = (t + mix(n)) | 0;
console.log(t, W.join(","));
// A bitwise-operation parameter receiving NaN / undefined / fractions / large numbers
const f = (x: number) => (x | 0) ^ (x >>> 3);
console.log(f(NaN), f(1.9), f(-1.9), f(2 ** 40 + 5), f(K[0]), f(Infinity));
const arr = new Float64Array(3);
console.log(add3(arr[0], 2 ** 33 + 7, -1));
// A negative number divided by a power of 2 then | 0: truncates toward zero
const g = (x: number, y: number) => ((x - y) / 2 ** 4) | 0;
console.log(g(3, 40), g(40, 3), g(-1, 0), g(0, 2 ** 40));
