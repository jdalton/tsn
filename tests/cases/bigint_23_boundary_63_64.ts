// Near 2^61, 2^62, 2^63, 2^64: crossing back and forth between inline small values and allocated large values.
for (const k of [61n, 62n, 63n, 64n]) {
  const p = 2n ** k;
  console.log(p - 2n, p - 1n, p, p + 1n, p + 2n);
  console.log(-p - 2n, -p - 1n, -p, -p + 1n, -p + 2n);
  console.log((p - 1n) + 1n === p, (p + 1n) - 1n === p, p - p, (-p) + p, p + p === 2n ** (k + 1n), (p - 1n) * 2n + 2n === p * 2n);
  console.log(p * p, (p - 1n) * (p + 1n), -p * p, (p * p) / p === p, (p * p - 1n) / p, (p * p - 1n) % p);
  console.log(p / 2n, p >> 1n, -p / 2n, -p >> 1n, (p + 1n) / -2n, (p + 1n) % -2n, (-p - 1n) % 2n);
}
const maxI64 = 9223372036854775807n;
const minI64 = -9223372036854775808n;
const maxU64 = 18446744073709551615n;
console.log(maxI64 + 1n, minI64 - 1n, maxU64 + 1n, maxI64 - minI64, maxI64 + minI64, minI64 / -1n, minI64 * -1n, -minI64);
console.log(maxI64 * maxI64, minI64 * minI64, maxI64 * minI64, maxU64 * maxU64);
console.log(maxU64 / maxI64, maxU64 % maxI64, minI64 % maxI64, minI64 / maxI64, maxI64 / minI64);
console.log(4611686018427387904n - 1n, 2305843009213693952n + 2305843009213693952n, -2305843009213693952n - 2305843009213693952n);
console.log(3037000500n * 3037000500n, 3037000499n * 3037000499n, -3037000500n * 3037000500n, 4294967296n * 4294967295n, 4294967296n * -4294967296n);
let v = 1n;
for (let i = 0; i < 70; i++) v *= 2n;
for (let i = 0; i < 70; i++) v /= 2n;
console.log(v);
let w = 2n ** 61n - 3n;
for (let i = 0; i < 6; i++) console.log(w++);
for (let i = 0; i < 6; i++) console.log(w--);
