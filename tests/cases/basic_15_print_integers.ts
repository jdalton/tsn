// Test integer printing formats: positive/negative integers, powers of 2, and values near the safe-integer boundary.
function sumRange(start: number, end: number): number {
  let sum = 0;
  for (let i = start; i <= end; i++) {
    sum += i;
  }
  return sum;
}

console.log("small", 0, 1, -1, 42, -42);
console.log("range", sumRange(1, 100), sumRange(-100, 100));
console.log("powers", 2 ** 10, 2 ** 31, 2 ** 32);
console.log("safe", Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER - 1);
console.log("safePlus", Number.MAX_SAFE_INTEGER + 1, Number.MAX_SAFE_INTEGER + 2);
console.log("min", Number.MIN_SAFE_INTEGER, Number.MIN_SAFE_INTEGER - 1);

let big = Number.MAX_SAFE_INTEGER;
let digits = 0;
while (big > 0) {
  big = Math.floor(big / 10);
  digits++;
}
console.log("maxDigits", digits);

const exact = 4503599627370496;
console.log("pow52", exact, exact + 1, exact + 2);
console.log("parse", Number("123456789"), parseInt("987654321", 10));
