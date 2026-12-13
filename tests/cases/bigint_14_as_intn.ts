// BigInt.asIntN: take the low n bits, interpreted as signed.
console.log(BigInt.asIntN(64, 2n ** 63n), BigInt.asIntN(64, 2n ** 63n - 1n), BigInt.asIntN(64, 2n ** 64n - 1n), BigInt.asIntN(64, 2n ** 64n), BigInt.asIntN(64, -(2n ** 63n)), BigInt.asIntN(64, -(2n ** 63n) - 1n));
console.log(BigInt.asIntN(8, 127n), BigInt.asIntN(8, 128n), BigInt.asIntN(8, 255n), BigInt.asIntN(8, 256n), BigInt.asIntN(8, -128n), BigInt.asIntN(8, -129n));
console.log(BigInt.asIntN(0, 5n), BigInt.asIntN(1, 1n), BigInt.asIntN(1, 2n), BigInt.asIntN(1, 3n), BigInt.asIntN(1, -1n), BigInt.asIntN(2, 2n), BigInt.asIntN(2, 3n));
console.log(BigInt.asIntN(32, 0xffffffffn), BigInt.asIntN(32, 0x80000000n), BigInt.asIntN(32, 0x7fffffffn), BigInt.asIntN(33, 0xffffffffn));
console.log(BigInt.asIntN(61, 2n ** 60n), BigInt.asIntN(62, 2n ** 61n), BigInt.asIntN(63, 2n ** 62n), BigInt.asIntN(62, 2n ** 61n - 1n), BigInt.asIntN(63, -(2n ** 62n) - 1n));
console.log(BigInt.asIntN(128, 2n ** 127n), BigInt.asIntN(128, 2n ** 127n - 1n), BigInt.asIntN(100, 3n ** 80n), BigInt.asIntN(100, -(3n ** 80n)));
console.log(BigInt.asIntN(1000, -12345n), BigInt.asIntN(1000, 12345n), BigInt.asIntN(64, 0n), BigInt.asIntN(64, -1n));
// 64-bit signed wrapping multiplication.
let x = 6364136223846793005n;
for (let i = 0; i < 5; i++) {
  x = BigInt.asIntN(64, x * 6364136223846793005n + 1442695040888963407n);
  console.log(x);
}
