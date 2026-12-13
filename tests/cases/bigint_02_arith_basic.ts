// Addition, subtraction, multiplication: small and large values.
const a = 1234567890123n;
const b = 987654321n;
console.log(a + b, a - b, b - a, a * b);
console.log(-a + b, -a - b, -a * b, -a * -b);
console.log(0n + 0n, 0n * a, a - a, -(a - a));
function fact(n: bigint): bigint {
  return n <= 1n ? 1n : n * fact(n - 1n);
}
for (let i = 0n; i <= 30n; i += 5n) console.log(`${i}! = ${fact(i)}`);
let x = 1n, y = 1n;
for (let i = 0; i < 200; i++) {
  const t = x + y;
  x = y;
  y = t;
}
console.log(y);
let acc = 0n;
for (let i = 1n; i <= 1000n; i++) acc += i * i;
console.log(acc);
console.log(99999999999999999999n * 99999999999999999999n);
console.log((10n ** 40n + 1n) * (10n ** 40n - 1n));
console.log(10n ** 30n - 10n ** 30n, 10n ** 30n - (10n ** 30n - 1n));
