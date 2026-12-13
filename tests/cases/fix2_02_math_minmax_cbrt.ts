// NaN and ±0 in two-argument Math.max / Math.min, and the last bit of Math.cbrt (see the original at cases-bug8/bug8_20_math_funcs).
// node: NaN NaN NaN NaN | 0 Infinity false | 0.7937005259840998 -0.7937005259840998
const p: number[] = [0, -0];
const a = p[0];
const b = p[1];
const m = Math.max(a, b);
console.log(Math.max(Number.NaN, 1), Math.min(1, Number.NaN), Math.max(Number.NaN, Number.NaN), Math.min(Number.NaN, 0));
console.log(m, 1 / m, Object.is(m, -0));
console.log(Math.min(a, b), 1 / Math.min(a, b), Math.max(-0, -0), Math.min(0, 0));
console.log(Math.max(Infinity, 1), Math.min(-Infinity, 1), Math.max(-1, -2), Math.min(3, 4));
console.log(Math.cbrt(0.5), Math.cbrt(-0.5), Math.cbrt(27), Math.cbrt(2), Math.cbrt(1e-10), Math.cbrt(1e10));
