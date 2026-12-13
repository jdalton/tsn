// Shifts: left shift grows, right shift rounds toward negative infinity; a negative shift count is the opposite direction.
console.log(1n << 0n, 1n << 1n, 1n << 31n, 1n << 32n, 1n << 61n, 1n << 62n, 1n << 63n, 1n << 64n, 1n << 100n);
console.log(-1n << 61n, -1n << 62n, -1n << 63n, -1n << 64n, -3n << 100n);
console.log(5n >> 1n, -5n >> 1n, -1n >> 1n, -1n >> 100n, 1n >> 100n, -4n >> 2n, -5n >> 2n);
const big = 2n ** 100n + 12345n;
console.log(big >> 1n, big >> 32n, big >> 64n, big >> 99n, big >> 100n, big >> 101n, big >> 1000n);
console.log(-big >> 1n, -big >> 32n, -big >> 64n, -big >> 100n, -big >> 101n, -big >> 1000n);
console.log(-(2n ** 64n) >> 64n, -(2n ** 64n) >> 63n, -(2n ** 64n + 1n) >> 64n, -(2n ** 64n) >> 65n);
console.log(8n << -1n, 8n >> -1n, -8n << -2n, big << -64n, 1n >> -70n);
console.log(0n << 1000n, 0n >> 1000n, 3n << 62n, 3n << 61n, 3n << 60n, 3n << 59n);
let v = 1n;
for (let i = 0; i < 5; i++) {
  v <<= 33n;
  console.log(v);
}
for (let i = 0; i < 5; i++) {
  v >>= 33n;
  console.log(v);
}
