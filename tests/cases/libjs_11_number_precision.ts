// Testing Number's toExponential and toPrecision: digits from 0/1 to 100, positives and negatives, 0, -0, fractions,
// large numbers like 1e21, small numbers like 1e-7, NaN, infinity, and whether it throws when the digits are out of range.
console.log((123.456).toExponential(0), (123.456).toExponential(1), (123.456).toExponential(2));
console.log((123.456).toExponential(5), (0.000123456).toExponential(3), (1).toExponential(3));
console.log((0).toExponential(0), (0).toExponential(2), (-0).toExponential(2), (1).toExponential(0));
console.log((-123.456).toExponential(2), (-0.5).toExponential(0), (0.5).toExponential(0));
console.log((2.5).toExponential(0), (3.5).toExponential(0), (1.25).toExponential(1), (-1.25).toExponential(1));
console.log((123.456).toExponential(), (0.1).toExponential(), (100).toExponential(), (1e21).toExponential());
console.log((5e-324).toExponential(3), (1.7976931348623157e308).toExponential(5));
console.log((1 / 3).toExponential(17), (2 / 3).toExponential(20), (1 / 7).toExponential(40));
console.log((NaN).toExponential(2), (Infinity).toExponential(2), (-Infinity).toExponential(2));
console.log((123.456).toExponential(100));

console.log((123.456).toPrecision(1), (123.456).toPrecision(2), (123.456).toPrecision(6));
console.log((0).toPrecision(1), (0).toPrecision(2), (-0).toPrecision(3), (1).toPrecision(3));
console.log((-123.456).toPrecision(2), (9.99).toPrecision(2), (-9.99).toPrecision(2), (1250).toPrecision(2));
console.log((0.000001).toPrecision(2), (0.0000001).toPrecision(2), (1e21).toPrecision(3));
console.log((1e-7).toPrecision(2), (1234).toPrecision(2), (99.5).toPrecision(2), (-99.5).toPrecision(2));
console.log((123.456).toPrecision(), (1e21).toPrecision(), (0.5).toPrecision());
console.log((1 / 3).toPrecision(17), (1 / 7).toPrecision(20), (2 / 3).toPrecision(50));
console.log((5e-324).toPrecision(3), (1.7976931348623157e308).toPrecision(5));
console.log((NaN).toPrecision(2), (Infinity).toPrecision(2), (-Infinity).toPrecision(2));
console.log((1.005).toPrecision(4), (2.675).toPrecision(4), (0.1 + 0.2).toPrecision(17));
console.log((1).toExponential(0), (2).toPrecision(1), (1.5).toExponential(2), (1.5).toPrecision(2));
console.log((123456789).toExponential(3), (123456789).toPrecision(3), (0.000012345678).toPrecision(4));
