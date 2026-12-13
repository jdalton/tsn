// A bigint held in a value of unknown type.
function describe(v: unknown): string {
  if (typeof v === "bigint") return `bigint ${v}`;
  if (typeof v === "number") return `number ${v}`;
  if (typeof v === "string") return `string ${v}`;
  return typeof v;
}
console.log(describe(5n), describe(2n ** 80n), describe(5), describe("5"), describe(true), describe(undefined));
function isZero(v: unknown): boolean {
  return v === 0n;
}
console.log(isZero(0n), isZero(0), isZero(1n), isZero("0"), isZero(2n ** 70n - 2n ** 70n));
type Bound = number | bigint;
function kind(b: Bound): string {
  return typeof b === "bigint" ? "big:" + b : "num:" + b;
}
console.log(kind(1n), kind(1), kind(2n ** 64n), kind(1.5));
const mixed: Bound[] = [1, 2n, 3.5, 2n ** 70n];
for (const b of mixed) console.log(kind(b), String(b), `${b}`);
function toBig(v: unknown): bigint | undefined {
  if (typeof v === "bigint") return v;
  if (typeof v === "boolean") return v ? 1n : 0n;
  if (typeof v === "number") return BigInt(Math.trunc(v));
  if (typeof v === "string") return BigInt(v);
  return undefined;
}
console.log(toBig(7n), toBig(true), toBig(12.9), toBig("123456789012345678901234567890"), toBig(null));
const same = (a: unknown, b: unknown): boolean => a === b;
console.log(same(2n ** 64n, 18446744073709551616n), same(1n, 1), same(1n, 1n), same(1n, "1"), same(0n, false));
const truthy = (v: unknown): boolean => (v ? true : false);
console.log(truthy(0n), truthy(1n), truthy(2n ** 64n));
