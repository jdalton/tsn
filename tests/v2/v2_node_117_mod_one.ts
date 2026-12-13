export {};
// `x % 1` — what a schema validator writes as `!(x % 1)` / `x % 1 === 0` — takes a libm-free path in the runtime
// (rt/tsn2_opt.h tsn2p_fmod: |b| == 1, |a| < 2^52, a - trunc(a)), and every result must be Node's exactly: the sign of a
// zero (`-1 % 1` is -0), a fraction's sign, integral values up to and past 2^53, denormals, NaN and the infinities.
const cases: number[] = [
  0, -0, 1, -1, 2, -2, 1.5, -1.5, 0.5, -0.5, 0.1, -0.1, 1.0000000000000002, -1.0000000000000002,
  2 ** 52, -(2 ** 52), 2 ** 52 - 0.5, -(2 ** 52 - 0.5), 2 ** 52 + 0.5, 2 ** 53, -(2 ** 53), 2 ** 53 + 2, -(2 ** 53 + 2),
  2 ** 63, -(2 ** 63), 1e30, -1e30, Number.MAX_VALUE, -Number.MAX_VALUE, Number.MIN_VALUE, -Number.MIN_VALUE,
  5e-324, -5e-324, 123456.789, -123456.789, NaN, Infinity, -Infinity,
];
function repr(r: number): string {
  if (Number.isNaN(r)) return "NaN";
  if (Object.is(r, -0)) return "-0";
  return String(r);
}
for (const x of cases) {
  const r = x % 1;
  const rm = x % -1;
  console.log(repr(x), "|", repr(r), Object.is(r, 0) || Object.is(r, -0) ? "zero" : "nonzero", Number.isNaN(r) ? "nan" : "num",
    "|", repr(rm), Object.is(rm, 0) || Object.is(rm, -0) ? "zero" : "nonzero");
}
// the shapes a validator uses
for (const x of [0, 1, -1, 2, -2, 2.5, -2.5, 1e21, 2 ** 53, NaN, Infinity]) {
  console.log("!(x % 1):", String(x), x % 1 === 0, !(x % 1), Object.is(x % 1, -0));
}
// a non-constant divisor reaches the same operation, and a fraction of a fraction
let total = 0;
for (let i = -1000; i <= 1000; i++) {
  const x = i + 0.25;
  total += (x % 1) * 4;
  if (i % 100 === 0) console.log("frac:", repr(x), repr(x % 1), repr((x % 1) * 4));
}
console.log("total:", total);
