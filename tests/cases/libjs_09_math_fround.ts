// Testing Math.fround: fractional rounding, ties-to-even, near the largest single-precision value, subnormal numbers, 0, -0, NaN, infinity.
console.log(Math.fround(0), Math.fround(-0), Math.fround(1), Math.fround(-1));
console.log(Math.fround(0.1), Math.fround(1.1), Math.fround(1.337), Math.fround(-2.7183));
console.log(Math.fround(1.5), Math.fround(2.5), Math.fround(3.5), Math.fround(0.5));
console.log(Math.fround(1.0000000596046448), Math.fround(1.0000001192092896));
console.log(Math.fround(16777216), Math.fround(16777217), Math.fround(33554432), Math.fround(33554433));
console.log(Math.fround(NaN), Math.fround(Infinity), Math.fround(-Infinity), Math.fround(1e300));
console.log(Math.fround(3.4028234663852886e38), Math.fround(3.4028235677973366e38), Math.fround(1e39));
console.log(Math.fround(1e-40), Math.fround(1e-45), Math.fround(1.4e-45), Math.fround(7e-46));
console.log(Math.fround(1.1754943508222875e-38), Math.fround(1.1754942106924411e-38));
console.log(Math.fround(-0.1), Math.fround(-1e-46), Math.fround(-1e39));
let fsum = 0;
for (let i = 1; i <= 40; i++) fsum += Math.fround(i / 7);
console.log(fsum);
console.log(Math.fround(Math.fround(0.1) + Math.fround(0.2)), Math.fround(0.30000001192092896));
