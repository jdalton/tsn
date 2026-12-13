// Comparison between bigints, across the "small / large value" boundary.
const vals: bigint[] = [-(2n ** 70n), -(2n ** 64n), -(2n ** 61n) - 1n, -(2n ** 61n), -1n, 0n, 1n, 2n ** 61n - 1n, 2n ** 61n, 2n ** 64n, 2n ** 70n];
for (const a of vals) {
  let row = "";
  for (const b of vals) row += a < b ? "<" : a > b ? ">" : "=";
  console.log(row);
}
const x = 10n ** 30n;
const y = 10n ** 15n * 10n ** 15n;
console.log(x === y, x !== y, x == y, x != y, x <= y, x >= y, x < y, x > y);
console.log(x + 1n === y, x + 1n > y, x - 1n < y, -x < x, -x === -y);
const five: bigint = 5n;
const six: bigint = 6n;
const zero: bigint = 0n;
console.log(five === 5n, five !== six, five === six - 1n, 2n ** 61n === 2305843009213693952n, zero === -0n, -zero === zero);
const sorted = vals.slice().sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
console.log(sorted.join(" "));
let mx = vals[0];
for (const v of vals) if (v > mx) mx = v;
console.log(mx);
