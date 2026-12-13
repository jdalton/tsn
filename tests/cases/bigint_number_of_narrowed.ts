// Number(x) where x is narrowed to bigint from unknown / bigint | undefined (pi's schema coerce.ts tryNumber).
const MAX_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_BIGINT = BigInt(Number.MIN_SAFE_INTEGER);
function bigIntOfString(value: string): bigint | undefined {
  if (/^-?(0|[1-9]\d*)n$/.test(value)) return BigInt(value.slice(0, -1));
  if (/^-?(0|[1-9]\d*)$/.test(value)) return BigInt(value);
  return undefined;
}
function tryNumber(value: unknown): { value: number } | undefined {
  if (typeof value === "bigint") return value <= MAX_BIGINT && value >= MIN_BIGINT ? { value: Number(value) } : undefined;
  if (typeof value === "number") return { value };
  if (typeof value !== "string") return undefined;
  const big = bigIntOfString(value);
  return big !== undefined && big <= MAX_BIGINT && big >= MIN_BIGINT ? { value: Number(big) } : undefined;
}
const inputs: unknown[] = [12n, -7n, 2n ** 60n, 3, "42n", "-5", "99999999999999999999", "x", true];
for (const v of inputs) {
  const r = tryNumber(v);
  console.log(r === undefined ? "undefined" : r.value);
}
function wide(x: bigint | number): number {
  return Number(x);
}
console.log(wide(5n), wide(2.5), wide(-(2n ** 70n)));
const maybe: bigint | undefined = inputs.length > 3 ? 123456789012345678901234567890n : undefined;
console.log(Number(maybe), Number(undefined as bigint | undefined));
