// Exponentiation: large exponents, negative bases, and negative exponents throwing RangeError.
console.log(2n ** 10n, 2n ** 62n, 2n ** 63n, 2n ** 64n, 2n ** 100n);
console.log(10n ** 18n, 10n ** 19n, 10n ** 50n);
console.log((-3n) ** 3n, (-3n) ** 4n, (-3n) ** 51n);
console.log(0n ** 0n, 0n ** 5n, 1n ** 1000000n, (-1n) ** 1000001n, (-1n) ** 1000000n, 7n ** 0n, 7n ** 1n);
console.log(3n ** 200n);
console.log((2n ** 607n - 1n) % 1000000007n);
const p = 12345678901234567890n ** 5n;
console.log(p, p.toString().length);
try {
  console.log(2n ** -1n);
} catch (e) {
  if (e instanceof RangeError) console.log(e.name, e.message);
}
let e2 = 2n;
e2 **= 10n;
console.log(e2);
// Right-associative.
console.log(2n ** 3n ** 2n);
