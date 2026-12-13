// Number(bigint): round to nearest, ties to even; too large is Infinity.
console.log(Number(0n), Number(1n), Number(-1n), Number(123456789n));
console.log(Number(2n ** 53n), Number(2n ** 53n + 1n), Number(2n ** 53n + 2n), Number(2n ** 53n + 3n), Number(2n ** 53n - 1n));
console.log(Number(-(2n ** 53n) - 1n), Number(-(2n ** 53n) - 3n));
console.log(Number(2n ** 61n), Number(2n ** 61n - 1n), Number(2n ** 62n), Number(2n ** 63n), Number(2n ** 64n), Number(2n ** 64n - 1n));
console.log(Number(2n ** 64n + 2n ** 11n), Number(2n ** 64n + 2n ** 11n + 1n), Number(2n ** 64n + 3n * 2n ** 11n), Number(2n ** 64n + 2n ** 12n - 1n));
console.log(Number(10n ** 21n), Number(10n ** 22n), Number(10n ** 100n), Number(-(10n ** 100n)));
console.log(Number(2n ** 1023n), Number(2n ** 1024n - 2n ** 970n), Number(2n ** 1024n - 2n ** 970n - 1n), Number(2n ** 1024n), Number(-(2n ** 2000n)));
console.log(Number(2n ** 200n + 1n) === 2 ** 200, Number(12345678901234567890n));
const bytes: number[] = [];
const ts = 1733212345678n;
for (let i = 5; i >= 0; i--) bytes.push(Number(ts >> BigInt(i * 8)) & 0xff);
console.log(bytes.join(","));
console.log(Number(255n & 0xffn) | 0x100, Number(7n) + 0.5, Number(-7n) / 2);
