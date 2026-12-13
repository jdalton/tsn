// Test higher-order functions: take a function and return a new one, used for composition, repetition and conditional wrapping.
type NumOp = (n: number) => number;

function compose(inner: NumOp, outer: NumOp): NumOp {
  return (n: number): number => outer(inner(n));
}

function repeat(op: NumOp, times: number): NumOp {
  return (n: number): number => {
    let value = n;
    for (let i = 0; i < times; i++) {
      value = op(value);
    }
    return value;
  };
}

function guarded(op: NumOp, limit: number): NumOp {
  return (n: number): number => (n > limit ? n : op(n));
}

const increment: NumOp = (n: number): number => n + 1;
const square: NumOp = (n: number): number => n * n;
const addTen: NumOp = (n: number): number => n + 10;

const twice = repeat(compose(increment, square), 2);
const safeThrice = guarded(repeat(increment, 3), 100);
const combined = compose(compose(increment, square), compose(addTen, increment));

let sumTwice = 0;
let sumSafe = 0;
let sumCombined = 0;
let max = 0;
const samples: string[] = [];
for (let i = 1; i <= 10; i++) {
  const a = twice(i);
  const b = safeThrice(i);
  const c = combined(i);
  sumTwice += a;
  sumSafe += b;
  sumCombined += c;
  if (c > max) max = c;
  if (i <= 4) samples.push(String(a) + ":" + String(b));
}
console.log("twice", sumTwice, "safe", sumSafe, "combined", sumCombined);
console.log("max", max, "samples", samples.join(","));
console.log("guardHeld", safeThrice(200) === 200, "squareGrew", twice(5) > 5 * 5);
