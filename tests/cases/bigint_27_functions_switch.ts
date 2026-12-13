// Function parameters and return values, closures, switch.
function classify(v: bigint): string {
  switch (v) {
    case 0n:
      return "zero";
    case 1n:
      return "one";
    case 18446744073709551616n:
      return "2^64";
    case -1n:
      return "minus one";
    default:
      return "other";
  }
}
console.log(classify(0n), classify(1n), classify(2n ** 64n), classify(-1n), classify(2n ** 64n + 1n), classify(1n - 1n));
function makeCounter(start: bigint, step: bigint): () => bigint {
  let cur = start;
  return () => {
    cur += step;
    return cur;
  };
}
const c = makeCounter(2n ** 61n - 2n, 1n);
console.log(c(), c(), c(), c());
const d = makeCounter(0n, -(10n ** 20n));
console.log(d(), d());
function fib(n: number): bigint {
  let a = 0n, b = 1n;
  for (let i = 0; i < n; i++) {
    const t = a + b;
    a = b;
    b = t;
  }
  return a;
}
console.log(fib(10), fib(93), fib(94), fib(300));
const apply = (f: (x: bigint) => bigint, n: number, x: bigint): bigint => {
  for (let i = 0; i < n; i++) x = f(x);
  return x;
};
console.log(apply((x) => x * x, 6, 3n), apply((x) => -x * 2n, 65, 1n));
function minmax(xs: bigint[]): { min: bigint; max: bigint } {
  let min = xs[0], max = xs[0];
  for (const x of xs) {
    if (x < min) min = x;
    if (x > max) max = x;
  }
  return { min, max };
}
const mm = minmax([5n, -(2n ** 65n), 2n ** 65n, 0n]);
console.log(mm.min, mm.max, mm.max - mm.min);
function ack(m: bigint, n: bigint): bigint {
  return m === 0n ? n + 1n : n === 0n ? ack(m - 1n, 1n) : ack(m - 1n, ack(m, n - 1n));
}
console.log(ack(2n, 3n));
