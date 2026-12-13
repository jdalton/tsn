// Test closures holding mutable state: an accumulator maintains the sum, count, maximum and minimum.
interface Accumulator {
  add: (n: number) => number;
  sub: (n: number) => number;
  sum: () => number;
  report: () => string;
  reset: () => void;
}

function makeAccumulator(): Accumulator {
  let total = 0;
  let count = 0;
  let max = -1000000;
  let min = 1000000;
  return {
    add: (n: number): number => {
      total += n;
      count++;
      if (n > max) max = n;
      if (n < min) min = n;
      return total;
    },
    sub: (n: number): number => {
      total -= n;
      count++;
      if (-n > max) max = -n;
      if (-n < min) min = -n;
      return total;
    },
    sum: (): number => total,
    report: (): string =>
      "count=" + String(count) + ",sum=" + String(total) + ",min=" + String(min) + ",max=" + String(max),
    reset: (): void => {
      total = 0;
      count = 0;
      max = -1000000;
      min = 1000000;
    },
  };
}

const acc = makeAccumulator();
const checks: number[] = [];
for (let i = 1; i <= 10; i++) {
  checks.push(acc.add(i * 3));
  if (i % 3 === 0) {
    checks.push(acc.sub(i));
  }
}
const before = acc.report();
const beforeSum = acc.sum();
acc.reset();
acc.add(7);
acc.sub(2);
console.log("before", before);
console.log("beforeSum", beforeSum, "checks", checks.length);
console.log("afterReset", acc.report());
console.log("positive", beforeSum > 0, "emptyCheck", acc.sum() === 5);
