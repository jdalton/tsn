// Math functions whose last bit V8 computes with its own fdlibm port (src/base/ieee754.cc), not with the C library.
// Before: the compiler's table pointed Math.log / exp / sin / cos / log2 / log10 at the C library, and glibc is correctly rounded
// where V8 is not, so ~2% of results differed in the last bit (cbrt-like accuracy: `Math.log(3)` printed 1.0986122886681098 where
// Node prints 1.0986122886681096). Now rt/tsn_fdlibm.h holds V8 12.4's ieee754.cc translated to C, and tsn_sin / tsn_log / ...
// call it. Tan / sinh / cosh / asin / acos used to be refused ("not supported yet"); they are answered by the same port.
// Every line below is a value where the two disagreed or a boundary of the reduction (large arguments, subnormals, ±0, ±Inf, NaN).
const xs: number[] = [3, 0.5, -0.5, 1e10, 1e-10, 1.5, 2.5, 0.1, 1e300, 1e-300, 5e-324, 709, 710, -745, -746, 22, 23, 33, 1e21,
  0.49999999999999994, 2.2250738585072014e-308, -0];
const out: string[] = [];
for (const x of xs) {
  out.push([x, Math.sin(x), Math.cos(x), Math.tan(x), Math.exp(x), Math.log(x), Math.log2(x), Math.log10(x),
    Math.asin(x), Math.acos(x), Math.sinh(x), Math.cosh(x), Math.tanh(x), Math.atan(x), Math.cbrt(x)].join(" "));
}
console.log(out.join("\n"));
for (let i = 0; i < xs.length; i++) {
  const y = [0, 0.5, 1, 1.5, 2, 2.5, 3, 10, -1, -2.5][i % 10];
  console.log(`pow ${xs[i]} ${y} ${Math.pow(xs[i], y)} ${xs[i]! ** y} ${Math.atan2(xs[i], y)}`);
}
// the special cases of `**` / Math.pow that the implementation answers before the general path
console.log([Math.pow(NaN, 0), NaN ** 0, Math.pow(1, Infinity), (-1) ** -Infinity, Math.pow(-2, 0.5), Math.pow(-0.5, 1.5),
  Math.pow(Infinity, -1), Math.pow(-Infinity, 3), Math.pow(-Infinity, 0.5), Math.pow(2, 1024), Math.pow(0, -1)].join(" "));
// Math functions as values (the other path through the same table) and through a dynamic lookup
console.log(xs.slice(0, 6).map(Math.sin).join(" "), xs.slice(0, 6).map(Math.log10).join(" "));
const f1: (x: number) => number = Math.tan, f2: (x: number) => number = Math.sinh, f3: (x: number) => number = Math.cosh;
const f4: (x: number) => number = Math.asin, f5: (x: number) => number = Math.acos, f6: (x: number) => number = Math.log2;
console.log([f1(0.5), f2(0.5), f3(0.5), f4(0.5), f5(0.5), f6(3)].join(" "));
// still exact operations, still the inlined runtime code
console.log([Math.floor(-0.5), Math.ceil(-0.5), Math.trunc(-0.5), Math.round(-0.5), Math.sqrt(-0), Math.abs(-0),
  Math.max(-0, 0), Math.min(-0, 0), Math.hypot(3, 4), Math.fround(1.1)].join(" "));
