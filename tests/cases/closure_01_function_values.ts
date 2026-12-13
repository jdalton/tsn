// Test functions as values: assigned to variables, stored in arrays, passed as arguments to higher-order functions.
type Transform = (value: number) => number;

function applyAll(values: number[], fn: Transform): number[] {
  const out: number[] = [];
  for (const v of values) {
    out.push(fn(v));
  }
  return out;
}

function total(values: number[]): number {
  let sum = 0;
  for (const v of values) {
    sum += v;
  }
  return sum;
}

const double: Transform = (v: number): number => v * 2;
const increment: Transform = function (v: number): number {
  return v + 1;
};
const negate: Transform = (v: number): number => -v;
const transforms: Transform[] = [double, increment, negate];

let grand = 0;
let positive = 0;
let trace = "";
for (let round = 0; round < 4; round++) {
  let data: number[] = [];
  for (let i = 1; i <= 9; i++) {
    data.push(i * 3 + round);
  }
  for (const fn of transforms) {
    data = applyAll(data, fn);
    grand += total(data);
    for (const v of data) {
      if (v > 0) positive++;
    }
  }
  trace += data.join(",") + "|";
}
console.log("grand", grand);
console.log("positive", positive, "rounds", 4);
console.log("trace", trace);
