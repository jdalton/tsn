// Division truncates toward zero, and the remainder's sign follows the dividend; division by zero throws RangeError.
const pairs: bigint[][] = [[7n, 2n], [-7n, 2n], [7n, -2n], [-7n, -2n], [6n, 3n], [-6n, 3n], [0n, 5n], [1n, 5n], [-1n, 5n]];
for (const p of pairs) console.log(`${p[0]} / ${p[1]} = ${p[0] / p[1]}, % = ${p[0] % p[1]}`);
const big = 10n ** 40n + 12345n;
console.log(big / 7n, big % 7n, -big / 7n, -big % 7n);
console.log(big / (10n ** 20n), big % (10n ** 20n));
console.log(big / -(10n ** 20n + 1n), big % -(10n ** 20n + 1n));
console.log(5n / big, 5n % big, -5n % big, big / big, big % big, big / -big);
console.log((2n ** 64n) / (2n ** 32n), (2n ** 64n - 1n) / (2n ** 32n), (2n ** 64n - 1n) % (2n ** 32n));
console.log((2n ** 128n - 1n) / (2n ** 64n - 1n), (2n ** 128n) % (2n ** 64n + 1n));
function safeDiv(a: bigint, b: bigint): string {
  try {
    return String(a / b);
  } catch (e) {
    if (e instanceof RangeError) return `${e.name}: ${e.message}`;
    return "?";
  }
}
function safeMod(a: bigint, b: bigint): string {
  try {
    return String(a % b);
  } catch (e) {
    if (e instanceof RangeError) return `${e.name}: ${e.message}`;
    return "?";
  }
}
console.log(safeDiv(1n, 0n), safeDiv(0n, 0n), safeDiv(big, 0n), safeDiv(9n, 3n));
console.log(safeMod(1n, 0n), safeMod(big, 0n), safeMod(9n, 4n));
