// Test break and continue controlling loop flow, and early exit in nested loops.
function firstDivisor(n: number): number {
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) {
      return d;
    }
  }
  return n;
}

let kept = 0;
let sum = 0;
for (let i = 0; i < 100; i++) {
  if (i % 3 === 0) {
    continue;
  }
  if (i > 80) {
    break;
  }
  kept++;
  sum += i;
}
console.log("kept", kept, "sum", sum);

let primes = 0;
let primeSum = 0;
for (let n = 2; n <= 200; n++) {
  if (firstDivisor(n) !== n) {
    continue;
  }
  primes++;
  primeSum += n;
}
console.log("primes", primes, "primeSum", primeSum);

let found = false;
let target = -1;
for (let i = 0; i < 10 && !found; i++) {
  for (let j = 0; j < 10; j++) {
    if (i * j === 42) {
      target = i * 100 + j;
      found = true;
      break;
    }
  }
}
console.log("found", found, "target", target);
