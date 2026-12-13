// Testing Math.hypot (two-argument form): positives and negatives, 0, -0, NaN, infinity, widely differing magnitudes, fractions, and overflow boundaries.
console.log(Math.hypot(3, 4), Math.hypot(-3, -4), Math.hypot(4, 3), Math.hypot(-3, 4));
console.log(Math.hypot(0, 0), Math.hypot(-0, -0), Math.hypot(0, 4), Math.hypot(4, 0), Math.hypot(0.5, 0));
console.log(Math.hypot(1, 1), Math.hypot(5, 12), Math.hypot(1.5, 2), Math.hypot(0.1, 0.2));
console.log(Math.hypot(NaN, 3), Math.hypot(3, NaN), Math.hypot(Infinity, 3), Math.hypot(3, -Infinity));
console.log(Math.hypot(3, NaN), Math.hypot(Infinity, Infinity), Math.hypot(-Infinity, -Infinity));
console.log(Math.hypot(1e200, 1e200), Math.hypot(1e-200, 1e-200), Math.hypot(1e300, 1));
console.log(Math.hypot(1e-320, 1e-320), Math.hypot(5e-324, 5e-324), Math.hypot(1e308, 1e308));
console.log(Math.hypot(1e16, 1), Math.hypot(1, 1e16), Math.hypot(3.5, 0.25));
let hsum = 0;
for (let i = 1; i <= 30; i++) hsum += Math.hypot(i, i * 2);
console.log(hsum);
console.log(Math.hypot(1e-10, 1e10), Math.hypot(7, 24), Math.hypot(-7, 24));
