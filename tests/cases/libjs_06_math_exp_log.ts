// Testing Math.expm1 and Math.log1p: fractions, negatives, 0, -0, NaN, infinity, and very small magnitudes (precision must not be lost).
console.log(Math.expm1(0), Math.expm1(-0), Math.expm1(1), Math.expm1(-1));
console.log(Math.expm1(0.5), Math.expm1(-0.5), Math.expm1(2), Math.expm1(22), Math.expm1(-22));
console.log(Math.expm1(0.000001), Math.expm1(-0.000001), Math.expm1(1e-10), Math.expm1(-1e-10));
console.log(Math.expm1(NaN), Math.expm1(Infinity), Math.expm1(-Infinity));
console.log(Math.expm1(100), Math.expm1(-100), Math.expm1(709.782712893384), Math.expm1(-745.2));
console.log(Math.expm1(38.81622314453125), Math.expm1(-38.81622314453125));
console.log(Math.expm1(0.3465735912322998), Math.expm1(1.0397205352783203), Math.expm1(5e-324));
let sum = 0;
for (let i = -20; i <= 20; i++) sum += Math.expm1(i / 4);
console.log(sum);

console.log(Math.log1p(0), Math.log1p(-0), Math.log1p(-1), Math.log1p(1), Math.log1p(-0.5));
console.log(Math.log1p(0.000001), Math.log1p(-0.000001), Math.log1p(1e-10), Math.log1p(-1e-10));
console.log(Math.log1p(NaN), Math.log1p(Infinity), Math.log1p(-2), Math.log1p(-1.5));
console.log(Math.log1p(2), Math.log1p(100), Math.log1p(1e10), Math.log1p(0.4142136573791504));
console.log(Math.log1p(-0.2928934097290039), Math.log1p(0.4142131805419922), Math.log1p(9007199254740992));
console.log(Math.log1p(5e-324), Math.log1p(-5e-324), Math.log1p(0.25), Math.log1p(-0.25));
let acc = 0;
for (let i = 1; i <= 40; i++) acc += Math.log1p(i / 10);
console.log(acc);
