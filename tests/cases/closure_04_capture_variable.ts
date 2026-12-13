// Test closure-captured variables: the function returned by a factory can still read captured variables after the outer function returns.
function makeMultiplier(factor: number): (n: number) => number {
  return (n: number): number => n * factor;
}

function makeAdder(base: number): (n: number) => number {
  let calls = 0;
  return (n: number): number => {
    calls++;
    return base + n * calls;
  };
}

const factors: number[] = [2, 3, 5, 7];
const multipliers: ((n: number) => number)[] = [];
for (const f of factors) {
  multipliers.push(makeMultiplier(f));
}

let sum = 0;
let max = 0;
const parts: string[] = [];
for (let i = 1; i <= 6; i++) {
  for (let k = 0; k < multipliers.length; k++) {
    const value = multipliers[k](i * 10);
    sum += value;
    if (value > max) max = value;
    parts.push(String(value));
  }
}

const add10 = makeAdder(10);
const add100 = makeAdder(100);
let chained = 0;
for (let i = 1; i <= 5; i++) {
  chained += add10(i);
  chained += add100(i);
  chained += add10(i * 2);
}
console.log("sum", sum, "max", max);
console.log("chained", chained, "parts", parts.length);
console.log("samples", parts[0], parts[7], parts[parts.length - 1]);
