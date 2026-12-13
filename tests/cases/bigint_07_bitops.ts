// Bitwise operations: on an infinite-length two's complement.
console.log(12n & 10n, 12n | 10n, 12n ^ 10n, ~12n, ~0n, ~-1n);
console.log(-12n & 10n, -12n | 10n, -12n ^ 10n, -12n & -10n, -12n | -10n, -12n ^ -10n);
const m64 = 2n ** 64n - 1n;
console.log(m64 & 0xffn, m64 | 1n, m64 ^ m64, m64 ^ 1n, ~m64);
console.log(-1n & m64, -2n & m64, (-(2n ** 63n)) & m64, -m64 & m64);
const a = 0x123456789abcdef0123456789abcdefn;
const b = 0xfedcba9876543210fedcba987654321n;
console.log((a & b).toString(16), (a | b).toString(16), (a ^ b).toString(16));
console.log((-a & b).toString(16), (a | -b).toString(16), (-a ^ -b).toString(16), (~a).toString(16));
console.log(2n ** 100n | 1n, (2n ** 100n) & (2n ** 100n - 1n), (2n ** 100n) ^ (2n ** 100n));
console.log(-(2n ** 100n) | 1n, -(2n ** 100n) & 0xffffn, -(2n ** 100n) ^ -1n);
let flags = 0n;
for (let i = 0n; i < 70n; i += 7n) flags |= 1n << i;
console.log(flags, flags.toString(2));
flags &= ~(1n << 63n);
flags ^= 1n << 3n;
console.log(flags);
