// `a + b` / `a - b` of int32s whose only uses are bitwise operands: ToInt32 of the exact sum, computed on integers. Operands
// are proven int32s and integer elements of typed arrays read by an integer key — an element past the end is undefined, the
// sum NaN, its ToInt32 0 (bcryptjs's Blowfish rounds: `n = S[a]; n += S[b]; n ^= S[c]; n += S[d]`).
export {};
const S = new Int32Array(1024);
const P = new Int32Array(18);
for (let i = 0; i < 1024; i++) S[i] = (Math.imul(i + 1, 0x9e3779b1) ^ (i << 7)) | 0;
for (let i = 0; i < 18; i++) P[i] = Math.imul(i + 7, 0x85ebca6b) | 0;
function round(l: number, r: number, k: number): number {
  let n = S[l >>> 24];
  n += S[0x100 | ((l >> 16) & 0xff)];
  n ^= S[0x200 | ((l >> 8) & 0xff)];
  n += S[0x300 | (l & 0xff)];
  return r ^ n ^ P[k];
}
function encipher(lr: number[]): void {
  let l = lr[0] ^ P[0], r = lr[1];
  for (let k = 1; k <= 16; k += 2) { r = round(l, r, k); l = round(r, l, k + 1); }
  lr[0] = r ^ P[17]; lr[1] = l;
}
const lr = [0x12345678, -0x6789abc];
let acc = 0;
for (let i = 0; i < 2000; i++) { encipher(lr); acc = (acc + (lr[0] ^ lr[1])) | 0; }
console.log("bf", lr[0], lr[1], acc);
// past the end: NaN, ToInt32 0 — alone and in a sum
const T = new Int32Array(4);
T[0] = 0x7fffffff; T[1] = 0x7fffffff; T[2] = -0x80000000; T[3] = -1;
function sums(i: number, j: number): number[] {
  const a = (T[i] + T[j]) | 0;
  const b = (T[i] - T[j]) ^ 0;
  const c = (T[i] + T[j]) >>> 0;
  const d = ~(T[i] + 5);
  return [a, b, c, d];
}
for (const [i, j] of [[0, 1], [0, 2], [2, 3], [3, 3], [0, 9], [9, 1], [7, 8], [-1, 0]]) console.log("sums", i, j, sums(i, j).join(" "));
// unsigned and narrow kinds
const U = new Uint32Array([0xffffffff, 0x80000000, 1, 0]);
const B = new Int8Array([-128, 127, -1, 0]);
const W = new Uint16Array([65535, 1, 32768, 0]);
function mix(i: number, j: number): number {
  return ((U[i] + U[j]) ^ (B[i] - B[j]) ^ ((W[i] + W[j]) << 3)) | 0;
}
for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) acc = (acc * 31 + mix(i, j)) | 0;
console.log("mix", acc);
// an element also used another way, a sum also used another way: plain numbers
function other(i: number): string {
  const x = S[i], y = S[i + 1];
  const s = x + y;
  return `${x} ${(s | 0)} ${s}`;
}
console.log("other", other(3), other(1023));
// a float array is not taken (its elements are not int32s)
const F = new Float64Array([1.5, 2.25, 2 ** 31, -0.5]);
function fl(i: number, j: number): number { return (F[i] + F[j]) | 0; }
console.log("float", fl(0, 1), fl(2, 2), fl(1, 3), fl(0, 7));
