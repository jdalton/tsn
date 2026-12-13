export {};
// BigInt: literals, arithmetic, division / remainder signs, powers, bitwise and shifts (two's complement), comparisons
const a = 123456789012345678901234567890n;
const b = -987654321n;
console.log(a, b, 0n, -0n, 0x1fn, 0o17n, 0b101n, 1_000_000n);
console.log(a + b, a - b, a * b, a / b, a % b, b / 7n, b % 7n, -7n / 2n, -7n % 2n);
console.log(2n ** 100n, (-3n) ** 3n, 10n ** 0n);
console.log(5n & 3n, 5n | 3n, 5n ^ 3n, ~5n, ~-1n, -5n & 3n, -5n | 3n, -5n ^ 3n, -6n & -3n);
console.log(1n << 70n, -1n << 3n, 1024n >> 3n, -1025n >> 3n, -1n >> 100n, 5n << -1n);
const n2: any = 2, s1: any = "1", f0: any = false, b2: any = 2n;
console.log(a > b, b < 0n, 1n < 2, 2n > 1.5, b2 == n2, 2n === 2n, b2 !== 3n, 1n == s1, b2 < "3", 0n == f0, 3n >= 3, b2 === n2, b2 == "x", b2 < "x");
const z0: bigint = 0n, z1: bigint = 1n;
console.log(typeof a, !!z0, !!z1, z0 ? "t" : "f", `${a}`, "x" + 5n, "" + -12n, [1n, 2n, 3n, 4n, 5n, 6n, 70000n]);
let c = 10n;
c++;
c -= 3n;
c *= -2n;
let d = c--;
console.log(c, d, -c, +("5"));
const big = (x: bigint, y: bigint) => x * y + 1n;
let f = 1n;
for (let i = 1n; i <= 25n; i++) f *= i;
console.log(big(3n, 4n), f, f / 1000000007n, f % 1000000007n);
const o: Record<string, number> = {};
o[7n as unknown as string] = 1;
console.log(o, [10, 20][1n as unknown as number]);
// multi-limb division (normalization, qhat corrections), checked by q * d + r === n
const nums = [2n ** 200n + 12345n, a * a * a, -(3n ** 150n), 2n ** 64n - 1n, 18446744073709551616n * 4294967295n];
const dens = [12345678901234567890n, 2n ** 70n - 1n, -(2n ** 96n) + 7n, 4294967296n, 0xffffffffffffffffn, 3n ** 41n];
let ok = 0;
for (const n of nums) for (const den of dens) {
  const q = n / den, r = n % den;
  if (q * den + r === n && (r === 0n || (r < 0n) === (n < 0n)) && (r < 0n ? -r : r) < (den < 0n ? -den : den)) ok++;
  else console.log("bad", n, den, q, r);
}
console.log(ok, nums[0] / dens[1], nums[1] % dens[0], nums[2] / dens[2]);
