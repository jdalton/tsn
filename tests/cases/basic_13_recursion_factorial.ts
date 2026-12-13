// Test recursion: factorial, recursive sum, and recursively counting digits.
function factorial(n: number): number {
  if (n <= 1) {
    return 1;
  }
  return n * factorial(n - 1);
}

function sumTo(n: number): number {
  return n === 0 ? 0 : n + sumTo(n - 1);
}

function digitCount(n: number): number {
  if (n < 10) {
    return 1;
  }
  return 1 + digitCount(Math.floor(n / 10));
}

let total = 0;
for (let i = 1; i <= 10; i++) {
  total += factorial(i);
}
console.log("factTotal", total);
console.log("fact", factorial(5), factorial(10), factorial(13));
console.log("sumTo", sumTo(100), sumTo(1000));
console.log("digits", digitCount(0), digitCount(9), digitCount(123456));

let chain = 0;
for (let n = 1; n <= 100; n++) {
  chain += digitCount(n) * n;
}
console.log("chain", chain);
