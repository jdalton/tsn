export {};
function collatz(n: number): number {
  let steps = 0;
  while (n !== 1) {
    n = n % 2 === 0 ? n / 2 : 3 * n + 1;
    steps++;
  }
  return steps;
}
let best = 0, arg = 0;
for (let i = 1; i < 30000; i++) {
  const c = collatz(i);
  if (c > best) { best = c; arg = i; }
}
console.log(arg, best);
let acc = 0;
do { acc += 3; } while (acc < 100);
console.log(acc, 123456789012, 0.000001, 1234.5678, 100 / 3, 2 ** 53 + 1);
