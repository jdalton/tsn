// Generic functions instantiated with bigint.
function show<T>(x: T): string {
  if (typeof x === "number") return "num " + (x + 1);
  if (typeof x === "bigint") return "big " + (x + 1n);
  if (typeof x === "string") return "str " + x;
  return "other";
}
console.log(show(1), show(1n), show(2n ** 64n), show("s"));
function first<T>(xs: T[]): T {
  return xs[0];
}
function pair<A, B>(a: A, b: B): string {
  return `${a}/${b}`;
}
console.log(first([2n ** 70n, 1n]) + 1n, first([1, 2]) + 1, pair(1n, 2), pair("x", -(2n ** 64n)));
function maxOf<T>(xs: T[], gt: (a: T, b: T) => boolean): T {
  let m = xs[0];
  for (const x of xs) if (gt(x, m)) m = x;
  return m;
}
console.log(maxOf([3n, 2n ** 65n, -1n], (a, b) => a > b), maxOf([3, 9, 1], (a, b) => a > b));
function count<T>(xs: T[], want: T): number {
  let n = 0;
  for (const x of xs) if (x === want) n++;
  return n;
}
console.log(count([1n, 2n ** 64n, 1n << 64n, 3n], 18446744073709551616n), count([1, 1, 2], 1), count(["a"], "a"));
class Box<T> {
  private v: T;
  constructor(v: T) {
    this.v = v;
  }
  get(): T {
    return this.v;
  }
}
const b = new Box<bigint>(2n ** 62n);
console.log(b.get(), b.get() * 4n, new Box<number>(1.5).get(), new Box<string>("s").get());
function dedupe<T>(xs: T[]): T[] {
  return Array.from(new Set<T>(xs));
}
console.log(dedupe([1n, 1n, 2n ** 64n, 2n ** 32n * 2n ** 32n]).join(" "), dedupe([1, 1, 2]).join(" "));
