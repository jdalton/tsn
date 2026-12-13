// % on doubles beyond 2^53 (an LCG whose product is not exactly representable), fractions, -0 dividends and huge exponent gaps:
// tsn_mod (rt/tsn_rt.h): the int64 path for integral operands and fmod for the rest must give JS's exact result, sign of zero included.
let seed = 7;
const lcg = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
let acc = 0;
for (let i = 0; i < 1000; i++) acc += lcg();
console.log(seed, acc);
const xs = [1e308, -1e308, 5e-324, -5e-324, 1.5, -1.5, 0.1, -0.1, 123456789.123, 2 ** 60 + 2 ** 10, -(2 ** 70), 7.25e15];
const ys = [3, -3, 0.1, 1e-300, 2147483648, 1e300, 0.7, -2.5, 5e-324];
const out: string[] = [];
for (const x of xs) for (const y of ys) { const r = x % y; out.push(Object.is(r, -0) ? "-0" : String(r)); }
console.log(out.join(" "));
console.log(Object.is(-0 % 0.5, -0), Object.is(-1 % 0.5, -0), Object.is(-3.5 % 3.5, -0), 3.5 % -0, -7.5 % Infinity);
