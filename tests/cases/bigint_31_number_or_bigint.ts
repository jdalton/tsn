// Mixed number | bigint values: comparison, BigInt(), Number() (the numeric-constraint approach in pi's schema).
type Bound = number | bigint;
function lt(a: Bound, b: Bound): boolean {
  return a < b;
}
function cmp(a: Bound, b: Bound): string {
  return `${a < b ? "<" : ""}${a > b ? ">" : ""}${a <= b ? "le" : ""}${a >= b ? "ge" : ""}`;
}
console.log(lt(1n, 2), lt(2, 1n), lt(1.5, 2n), lt(2n, 1.5), lt(1n, 1), lt(2n ** 64n, 1e30), lt(1e30, 2n ** 64n));
const vals: Bound[] = [-(2n ** 70n), -1.5, -1n, 0, 0n, 0.5, 1n, 2 ** 53, 2n ** 53n + 1n, 1e21, 10n ** 21n + 1n, Infinity, NaN];
for (const a of vals) {
  const row: string[] = [];
  for (const b of vals) row.push(cmp(a, b));
  console.log(row.join(" "));
}
function inRange(v: Bound, min: Bound, max: Bound): boolean {
  return !(v < min) && !(v > max);
}
console.log(inRange(5n, 0, 10), inRange(5, 0n, 10n), inRange(2n ** 64n, 0, 2 ** 64), inRange(2n ** 64n + 1n, 0, 2 ** 64), inRange(0.5, 1n, 2n));
function isMultiple(v: Bound, d: Bound): boolean {
  if (typeof v === "bigint" || typeof d === "bigint") {
    if ((typeof v === "number" && !Number.isInteger(v)) || (typeof d === "number" && !Number.isInteger(d))) return false;
    const divisor = BigInt(d);
    return divisor !== 0n && BigInt(v) % divisor === 0n;
  }
  return v % d === 0;
}
console.log(isMultiple(10n, 5), isMultiple(10, 5n), isMultiple(10n, 3n), isMultiple(2n ** 70n, 2 ** 20), isMultiple(7n, 0), isMultiple(7n, 0.5), isMultiple(9, 3));
function toNum(v: Bound): number {
  return Number(v);
}
console.log(toNum(5n), toNum(5.5), toNum(2n ** 53n + 1n), toNum(2n ** 1024n));
function tryNumber(value: unknown): number | undefined {
  if (typeof value === "bigint") return value <= BigInt(Number.MAX_SAFE_INTEGER) && value >= BigInt(Number.MIN_SAFE_INTEGER) ? Number(value) : undefined;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number") return value;
  return undefined;
}
console.log(tryNumber(5n), tryNumber(2n ** 53n), tryNumber(-(2n ** 53n) + 1n), tryNumber(true), tryNumber(1.5), tryNumber("x"));
