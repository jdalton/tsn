// Testing hyperbolic functions: Math.tanh, Math.asinh, Math.acosh, Math.atanh.
// Covering fractions, negatives, 0, -0, NaN, infinity, out-of-range (acosh below 1, atanh with absolute value above 1), and several magnitudes.
console.log(Math.tanh(0), Math.tanh(-0), Math.tanh(1), Math.tanh(-1));
console.log(Math.tanh(0.5), Math.tanh(-0.5), Math.tanh(2), Math.tanh(-2), Math.tanh(0.0001));
console.log(Math.tanh(22), Math.tanh(-22), Math.tanh(100), Math.tanh(-100), Math.tanh(1e-10));
console.log(Math.tanh(NaN), Math.tanh(Infinity), Math.tanh(-Infinity), Math.tanh(0.9999999999999999));
let tsum = 0;
for (let i = -10; i <= 10; i++) tsum += Math.tanh(i / 3);
console.log(tsum);

console.log(Math.asinh(0), Math.asinh(-0), Math.asinh(1), Math.asinh(-1));
console.log(Math.asinh(0.5), Math.asinh(-0.5), Math.asinh(2), Math.asinh(-2), Math.asinh(1e-10));
console.log(Math.asinh(22), Math.asinh(-22), Math.asinh(268435456), Math.asinh(1e300), Math.asinh(-1e300));
console.log(Math.asinh(NaN), Math.asinh(Infinity), Math.asinh(-Infinity), Math.asinh(1.0000000000000002));
let asum = 0;
for (let i = 1; i <= 30; i++) asum += Math.asinh(i) * (i % 2 === 0 ? 1 : -1);
console.log(asum);

console.log(Math.acosh(1), Math.acosh(2), Math.acosh(1.5), Math.acosh(0.5), Math.acosh(-1));
console.log(Math.acosh(0.9999999999999999), Math.acosh(1.0000000000000002), Math.acosh(3), Math.acosh(100));
console.log(Math.acosh(268435456), Math.acosh(1e300), Math.acosh(NaN), Math.acosh(Infinity));
console.log(Math.acosh(2.0000019073486328), Math.acosh(1e-10));
let csum = 0;
for (let i = 1; i <= 20; i++) csum += Math.acosh(1 + i / 5);
console.log(csum);

console.log(Math.atanh(0), Math.atanh(-0), Math.atanh(0.5), Math.atanh(-0.5));
console.log(Math.atanh(0.25), Math.atanh(-0.25), Math.atanh(0.75), Math.atanh(-0.75), Math.atanh(1e-10));
console.log(Math.atanh(0.9999999999999999), Math.atanh(1), Math.atanh(-1), Math.atanh(2), Math.atanh(-2));
console.log(Math.atanh(NaN), Math.atanh(Infinity), Math.atanh(-Infinity), Math.atanh(5e-324));
let hsum = 0;
for (let i = 1; i <= 30; i++) hsum += Math.atanh(i / 40);
console.log(hsum);
