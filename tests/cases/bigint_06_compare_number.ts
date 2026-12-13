// Comparing bigint and number: compared exactly, not first converted to double.
// (bigint == number written directly is a type error; compare via a number | bigint value.)
type Num = number | bigint;
const eq = (a: Num, b: Num): boolean => a == b;
const ne = (a: Num, b: Num): boolean => a != b;
console.log(1n < 2, 2n > 1, 1n <= 1, 1n >= 1, 1n < 1, 1n > 1);
console.log(1n < 1.5, 2n > 1.5, 1n <= 0.5, -1n < -0.5, -1n > -1.5);
console.log(1 < 2n, 2 > 1n, 1.5 < 2n, 1.5 > 1n, 0.5 >= 1n);
const p53 = 2n ** 53n;
console.log(eq(p53, 2 ** 53), eq(p53 + 1n, 2 ** 53), p53 + 1n > 2 ** 53, p53 + 1n < 2 ** 53 + 2, p53 - 1n < 2 ** 53);
console.log(9007199254740993n > 9007199254740992, 9007199254740993n < 9007199254740994, eq(9007199254740993n, 9007199254740992));
const big = 10n ** 400n;
console.log(big > 1e308, big < Infinity, -big > -Infinity, big > Number.MAX_VALUE, -big < -Number.MAX_VALUE);
console.log(1n < NaN, 1n > NaN, 1n <= NaN, 1n >= NaN, eq(1n, NaN), ne(1n, NaN), NaN < 1n, NaN >= 1n);
console.log(eq(0n, 0), eq(0n, -0), eq(1n, 1), ne(1n, 1), eq(1n, 1.5), ne(1n, 1.5), eq(2, 2n), ne(2.5, 2n), eq(2n, 2n), eq(2, 2), ne(2n ** 64n, 2n ** 64n), eq(2n ** 64n, 1n << 64n));
console.log(eq(2n ** 64n, 18446744073709551616), 2n ** 64n > 18446744073709551615, 2n ** 64n + 1n > 18446744073709551616);
const n: number = 1e21;
console.log(eq(10n ** 21n, n), eq(n, 10n ** 21n), ne(10n ** 21n + 1n, n), 10n ** 21n + 1n > n, 10n ** 21n - 1n < n);
