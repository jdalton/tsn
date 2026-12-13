// Near 2^53: where number starts losing precision, bigint stays exact.
const p = 2n ** 53n;
console.log(p - 2n, p - 1n, p, p + 1n, p + 2n, p + 3n);
console.log(p + 1n - p, (p + 1n) * (p + 1n), (p + 1n) * (p - 1n), (p + 1n) % 2n, (p + 1n) / 2n);
console.log(BigInt(Number.MAX_SAFE_INTEGER) + 1n, BigInt(Number.MAX_SAFE_INTEGER) + 2n, BigInt(Number.MAX_SAFE_INTEGER) * 2n);
console.log(Number(p + 1n), Number(p + 1n) === Number(p), BigInt(Number(p + 1n)) === p);
console.log(9007199254740993n, 9007199254740993n + 9007199254740993n, 9007199254740993n * 3n, -9007199254740993n - 1n);
const big = BigInt(2 ** 53) + BigInt(1);
console.log(big, big > p, big - p, big.toString(2));
let sum = 0n;
for (let i = 0n; i < 10n; i++) sum += p + i;
console.log(sum, sum / 10n, sum % 10n);
console.log(p * p, p * p + 1n, (p * p + 1n) % p, p ** 3n, -(p ** 3n) / (p + 1n));
const inRange = (v: bigint): boolean => v <= BigInt(Number.MAX_SAFE_INTEGER) && v >= BigInt(Number.MIN_SAFE_INTEGER);
console.log(inRange(p - 1n), inRange(p), inRange(-p + 1n), inRange(-p));
