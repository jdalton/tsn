export {};
// Round 5 (w173): Math.abs / floor / ceil / trunc / sqrt of a proven non-string primitive, called as the C function
// (IPred::MathFn): -0, NaN, infinities, booleans, undefined / null arguments.
const xs: (number | boolean | undefined | null)[] = [-0, 0, -0.5, 0.5, -1.5, 2.5, NaN, Infinity, -Infinity, 1e300, -4, true, false, undefined, null];
for (let i = 0; i < xs.length; i++) {
  const x = xs[i] as number;
  const r = [Math.abs(x), Math.floor(x), Math.ceil(x), Math.trunc(x), Math.sqrt(x)];
  console.log(String(xs[i]), r.map((v) => (Object.is(v, -0) ? "-0" : String(v))).join(" "));
}
let acc = 0;
for (let i = 1; i < 1000; i++) acc += Math.sqrt(i) + Math.floor(i / 7) - Math.abs(-i) + Math.trunc(-i / 3) + Math.ceil(i / 9);
console.log(acc);
