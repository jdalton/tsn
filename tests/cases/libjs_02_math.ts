// Testing Math functions written in TypeScript: cube-root results on integers, fractions, negatives, and special values.
console.log(Math.cbrt(27), Math.cbrt(-8), Math.cbrt(0), Math.cbrt(1), Math.cbrt(1000), Math.cbrt(2));
console.log(Math.cbrt(0.001), Math.cbrt(-0.125), Math.cbrt(1e300), Math.cbrt(NaN), Math.cbrt(Infinity));
let sum = 0;
for (let i = 1; i <= 20; i++) sum += Math.cbrt(i * i * i);
console.log(sum);
