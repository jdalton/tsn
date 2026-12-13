// toString(radix).
const vals: bigint[] = [0n, 1n, -1n, 255n, -255n, 2n ** 32n, 2n ** 64n - 1n, -(2n ** 64n), 10n ** 30n + 7n, -(36n ** 20n) + 1n];
for (const v of vals) console.log(v.toString(), v.toString(2), v.toString(8), v.toString(16), v.toString(36), v.toString(7));
for (let r = 2; r <= 36; r++) console.log(r, (123456789012345678901234567890n).toString(r));
console.log((255n).toString(16).padStart(8, "0"), (0xabcdefn).toString(16).toUpperCase());
function tryRadix(v: bigint, r: number): string {
  try {
    return v.toString(r);
  } catch (e) {
    if (e instanceof RangeError) return `${e.name}: ${e.message}`;
    return "?";
  }
}
console.log(tryRadix(10n, 1), tryRadix(10n, 37), tryRadix(10n, 0), tryRadix(10n, 2), tryRadix(10n, 36), tryRadix(10n, 10.9));
