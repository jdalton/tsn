// Test for loops with different step sizes and accumulation, comparing sums of squares, step sums, and reciprocal sums.
function squareSum(n: number): number {
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    sum += i * i;
  }
  return sum;
}

function stepSum(start: number, end: number, step: number): number {
  let sum = 0;
  for (let i = start; i < end; i += step) {
    sum += i * (i % 7);
  }
  return sum;
}

console.log("square", squareSum(10), squareSum(100));
console.log("step", stepSum(0, 100, 2), stepSum(1, 100, 3));

let decreasing = 0;
for (let i = 50; i > 0; i -= 7) {
  decreasing += i;
}
console.log("decreasing", decreasing);

let harmonic = 0;
for (let i = 1; i <= 20; i++) {
  harmonic += 1 / i;
}
console.log("harmonic", harmonic);

for (let i = 1; i <= 5; i++) {
  console.log("row", i, i * i, i * i * i);
}
