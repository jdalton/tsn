// A bigint that may be absent.
let seq: bigint | undefined;
console.log(seq === undefined, seq ?? -1n);
function next(): bigint {
  if (seq === undefined) seq = 2n ** 63n - 2n;
  else seq++;
  return seq;
}
console.log(next(), next(), next(), next());
console.log(seq === undefined, seq !== undefined, seq ?? -1n, seq);
function scale(x: bigint, by?: bigint): bigint {
  return x * (by ?? 10n);
}
console.log(scale(5n), scale(5n, 2n ** 70n), scale(5n, 0n));
function find(xs: bigint[], want: bigint): bigint | null {
  for (const x of xs) if (x === want) return x;
  return null;
}
const r1 = find([1n, 2n ** 80n, 3n], 2n ** 80n);
const r2 = find([1n, 2n, 3n], 4n);
console.log(r1, r2, r1 === null, r2 === null, r1 !== null ? r1 + 1n : 0n);
const a: bigint | undefined = 0n;
let b: bigint | undefined = undefined;
console.log(a ?? 9n, b ?? 9n, a === b, a !== b);
b = 2n ** 64n;
const c: bigint | undefined = 4294967296n * 4294967296n;
console.log(b === c, b !== c, a === c);
if (b) console.log("b is set", b);
interface Opts {
  limit?: bigint;
}
const o1: Opts = {};
const o2: Opts = { limit: 7n };
console.log(o1.limit ?? 100n, o2.limit ?? 100n, o1.limit === undefined, o2.limit === 7n);
function kind(v: bigint | undefined): string {
  return typeof v;
}
console.log(kind(1n), kind(undefined), kind(2n ** 64n));
function bump(v: bigint | null): string {
  return typeof v === "bigint" ? "big " + (v + 1n) : "null";
}
console.log(bump(5n), bump(null), bump(2n ** 61n - 1n));
const list = [1n, 2n ** 64n, 3n];
console.log(list.at(-2), list.at(5) === undefined, list.find((x) => x > 5n) === 18446744073709551616n);
