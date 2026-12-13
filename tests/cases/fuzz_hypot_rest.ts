// Fuzz-fix leftover: Math.hypot is now a lib/js function with a ...rest parameter (V8's MathHypot algorithm); any number of arguments,
// spreads, and left-to-right argument evaluation all go through the general call machinery.
let calls = 0;
function next(): number { calls++; return calls * 10; }
console.log(Math.hypot(3, 4, 12), Math.hypot(), Math.hypot(5), Math.hypot(...[6, 8, 24]));
console.log(Math.hypot(NaN, Infinity, 1), Math.hypot(1, NaN), Math.hypot(0, -0), Math.hypot(1e200, 1e200));
const xs = [1, 2, 3];
console.log(Math.hypot(...xs), Math.hypot(1, ...xs, 4), Math.hypot(...xs, ...xs));
console.log(Math.hypot(next(), next(), next()), calls);
console.log(Math.cbrt(0.5), Math.cbrt(-0.5), Math.cbrt(27), Math.cbrt(2), Math.cbrt(1e-10), Math.cbrt(1e10), Math.cbrt(-0), Math.cbrt(NaN), Math.cbrt(Infinity));
