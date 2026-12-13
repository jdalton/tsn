// Test arithmetic and precision loss near the safe-integer boundary.
const max = Number.MAX_SAFE_INTEGER;
console.log("max", max, max + 1, max + 2, max + 3);
console.log("min", Number.MIN_SAFE_INTEGER, Number.MIN_SAFE_INTEGER - 1);
console.log("exact", max - 1, max - 2);
console.log("mul", max * 2);
console.log("div", max / 2, (max - 1) / 2);
console.log("mod", max % 10, max % 1000);

let sum = 0;
for (let i = 0; i < 10; i++) {
  sum += max;
}
console.log("sum", sum);

function addUp(n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) {
    s += 1;
  }
  return s;
}
console.log("count", addUp(100000));

const parsed = parseInt("9007199254740993", 10);
console.log("parsed", parsed, parsed === max + 2);

console.log("pow", 2 ** 53, 2 ** 53 + 1, 2 ** 54);
