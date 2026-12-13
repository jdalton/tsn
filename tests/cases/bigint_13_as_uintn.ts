// BigInt.asUintN: modulo 2^n, result non-negative.
console.log(BigInt.asUintN(64, -1n), BigInt.asUintN(64, -2n), BigInt.asUintN(64, 2n ** 64n), BigInt.asUintN(64, 2n ** 64n + 5n), BigInt.asUintN(64, 2n ** 64n - 1n));
console.log(BigInt.asUintN(8, 255n), BigInt.asUintN(8, 256n), BigInt.asUintN(8, 257n), BigInt.asUintN(8, -1n), BigInt.asUintN(8, -256n), BigInt.asUintN(8, -257n));
console.log(BigInt.asUintN(0, 5n), BigInt.asUintN(0, -5n), BigInt.asUintN(1, 5n), BigInt.asUintN(1, -5n), BigInt.asUintN(1, 4n));
console.log(BigInt.asUintN(32, -1n), BigInt.asUintN(33, -1n), BigInt.asUintN(61, -1n), BigInt.asUintN(62, -1n), BigInt.asUintN(63, -1n), BigInt.asUintN(65, -1n));
console.log(BigInt.asUintN(128, -1n), BigInt.asUintN(128, -(2n ** 127n)), BigInt.asUintN(100, 3n ** 80n), BigInt.asUintN(100, -(3n ** 80n)));
console.log(BigInt.asUintN(64, 0n), BigInt.asUintN(1000, 12345n), BigInt.asUintN(64, -(2n ** 63n)), BigInt.asUintN(64, -(2n ** 64n)), BigInt.asUintN(64, -(2n ** 64n) - 1n));
console.log(BigInt.asUintN(63.9, -1n), BigInt.asUintN(NaN, 7n));
// 64-bit unsigned wrapping addition.
let h = 14695981039346656037n;
for (const c of "hello bigint") {
  h ^= BigInt(c.charCodeAt(0));
  h = BigInt.asUintN(64, h * 1099511628211n);
}
console.log(h, h.toString(16));
try {
  console.log(BigInt.asUintN(-1, 1n));
} catch (e) {
  if (e instanceof RangeError) console.log(e.name, e.message);
}
