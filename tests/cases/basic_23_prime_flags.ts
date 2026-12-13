// Test controlling loops with flags: prime counting, the largest prime, and twin prime pairs.
function isPrime(n: number): boolean {
  if (n < 2) {
    return false;
  }
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) {
      return false;
    }
  }
  return true;
}

let count = 0;
let sum = 0;
let largest = 0;
for (let n = 2; n < 500; n++) {
  if (!isPrime(n)) {
    continue;
  }
  count++;
  sum += n;
  largest = n;
}
console.log("primes", count, "sum", sum, "largest", largest);

let twins = 0;
let lastPrime = -1;
for (let n = 2; n < 500; n++) {
  if (isPrime(n)) {
    if (lastPrime >= 0 && n - lastPrime === 2) {
      twins++;
    }
    lastPrime = n;
  }
}
console.log("twins", twins);

let found = 0;
let foundAt = -1;
for (let n = 100; n < 300; n++) {
  if (isPrime(n) && isPrime(n + 2)) {
    found++;
    if (foundAt < 0) {
      foundAt = n;
    }
  }
}
console.log("twinRange", found, "first", foundAt);
