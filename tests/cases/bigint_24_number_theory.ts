// Common algorithms on large numbers: factorial, greatest common divisor, modular exponentiation, digit sum.
function fact(n: number): bigint {
  let r = 1n;
  for (let i = 2; i <= n; i++) r *= BigInt(i);
  return r;
}
const f100 = fact(100);
console.log(f100);
let digitSum = 0;
for (const ch of f100.toString()) digitSum += Number(ch);
console.log(digitSum);
function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a < 0n ? -a : a;
}
console.log(gcd(fact(30), 2n ** 100n), gcd(fact(40), 3n ** 50n), gcd(10n ** 40n + 1n, 10n ** 20n + 1n), gcd(-48n, 18n));
function modpow(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = 1n;
  base %= mod;
  while (exp > 0n) {
    if (exp & 1n) result = (result * base) % mod;
    base = (base * base) % mod;
    exp >>= 1n;
  }
  return result;
}
const prime = 2n ** 127n - 1n;
console.log(modpow(3n, prime - 1n, prime), modpow(2n, 10n ** 30n, 1000000007n), modpow(7n, 2n ** 200n, 2n ** 89n - 1n));
function isqrt(n: bigint): bigint {
  if (n < 2n) return n;
  let x = n;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return x;
}
console.log(isqrt(10n ** 60n), isqrt(2n * 10n ** 60n), isqrt(2n ** 127n - 1n));
console.log(fact(50) / fact(48), fact(25) % (10n ** 9n + 7n), fact(60) / (fact(30) * fact(30)));
let collatz = 2n ** 70n + 27n;
let steps = 0;
while (collatz !== 1n) {
  collatz = collatz % 2n === 0n ? collatz / 2n : collatz * 3n + 1n;
  steps++;
}
console.log(steps);
