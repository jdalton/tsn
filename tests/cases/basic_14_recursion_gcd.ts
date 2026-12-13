// Test several recursion forms: Euclid's algorithm, fast exponentiation, and the Fibonacci sequence.
function gcd(a: number, b: number): number {
  if (b === 0) {
    return a;
  }
  return gcd(b, a % b);
}

function power(base: number, exp: number): number {
  if (exp === 0) {
    return 1;
  }
  if (exp % 2 === 0) {
    const half = power(base, exp / 2);
    return half * half;
  }
  return base * power(base, exp - 1);
}

function fib(n: number): number {
  if (n < 2) {
    return n;
  }
  return fib(n - 1) + fib(n - 2);
}

let gcdSum = 0;
for (let i = 1; i <= 50; i++) {
  gcdSum += gcd(i * 6, i * 15);
}
console.log("gcdSum", gcdSum);
console.log("power", power(2, 10), power(3, 13), power(5, 0));
console.log("fib", fib(10), fib(20), fib(25));

let stepSum = 0;
for (let n = 1; n <= 30; n++) {
  stepSum += gcd(n, 30) + (n % 2 === 0 ? fib(n % 12) : 1);
}
console.log("stepSum", stepSum);
