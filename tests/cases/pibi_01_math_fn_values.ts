// Math functions used as values beyond the C-mapped unary ones (pi's tui/src/oklab.ts: `.map(Math.cbrt)`): every Math function that
// takes fixed number arguments is a first-class function value (stored, passed to array methods, called through an object).
const xs = [8, -27, 0.001, 2, -0];
console.log(xs.map(Math.cbrt).join(","));
console.log(xs.map(Math.expm1).map((v) => v.toFixed(6)).join(","), xs.map(Math.tanh).map((v) => v.toFixed(9)).join(","));
console.log([1, 0.5, 100].map(Math.log1p).join(","), [1, 2, 3].map(Math.asinh).join(","), [1, 2].map(Math.acosh).join(","));
console.log([0.5, -0.25].map(Math.atanh).join(","), [1, 0, 0x80000000].map(Math.clz32).join(","), [5.5, 1 / 3].map(Math.fround).join(","));
console.log([-1.5, 2.5].map(Math.floor).join(","), [-1.5, 2.5].map(Math.ceil).join(","), [-1.5, 2.5].map(Math.trunc).join(","));
const cbrt = Math.cbrt;
const pow: (a: number, b: number) => number = Math.pow;
const ops: Record<string, (a: number, b: number) => number> = { pow: Math.pow, atan2: Math.atan2, imul: Math.imul };
console.log(cbrt(64), pow(2, 10), ops.pow(3, 3), ops.atan2(1, 1), ops.imul(0x7fffffff, 3));
const table = { root: Math.cbrt, sq: Math.sqrt, trunc: Math.trunc };
console.log(table.root(125), table.sq(81), table.trunc(-4.7));
function apply(f: (x: number) => number, v: number): number {
  return f(v);
}
console.log(apply(Math.cbrt, 1000), apply(Math.sign, -3), apply(Math.ceil, 1.2));
console.log(typeof Math.cbrt, typeof Math.random, Math.random() < 1);
