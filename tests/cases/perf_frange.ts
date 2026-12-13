// Bounded non-integers rounded to integers (codegen/frange.rs): MD5's constant table
const p32 = Math.pow(2, 32);
const K = Array.from({ length: 64 }, (_, i) => Math.floor(p32 * Math.abs(Math.sin(i + 1))));
const W = new Uint32Array(16);
for (let i = 0; i < 16; i++) W[i] = (i * 2654435761) >>> 0;
let A = 0x67452301, B = 0xefcdab89 | 0;
for (let i = 0; i < 64; i++) {
  let F = (B ^ A) | 0;
  F = F + A + K[i] + W[i % 16];
  A = B;
  B = (B + ((F << 7) | (F >>> 25))) | 0;
}
console.log(A, B, K[0], K[63], K.length);
// The index parameter may be negative, and the multiplication may be negative: floor is still an integer
const T = Array.from({ length: 8 }, (_, i) => Math.floor((i - 4) * 0.75 + Math.cos(i)));
let t = 0;
for (let i = 0; i < T.length; i++) t = t * 3 + T[i];
console.log(T.join(","), t);
// Ones that may be -0: cannot be treated as integers (1 / -0 is -Infinity)
const Z = Array.from({ length: 4 }, (_, i) => Math.ceil((i - 1) * 0.5 - 0.25));
console.log(Z.map((z) => 1 / z).join(","));
const R = Array.from({ length: 5 }, (_, i) => Math.round(Math.sqrt(i) * 10));
console.log(R.join(","), R[4] + R[3]);
const S = Array.from({ length: 4 }, (_, i) => Math.trunc(Math.sin(-i) * 100));
console.log(S.map((z) => 1 / z).join(","));
// Not bounded: treated as a non-integer as usual
const U = Array.from({ length: 3 }, (_, i) => Math.floor(1 / (i - 1)));
console.log(U.join(","));
