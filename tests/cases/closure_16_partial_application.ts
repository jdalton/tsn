// Test partial application: fix some arguments to get new functions, then compose them into a computation task.
type Op3 = (a: number, b: number, c: number) => number;
type Op2 = (a: number, b: number) => number;

function partialFirst(fn: Op3, a: number): Op2 {
  return (b: number, c: number): number => fn(a, b, c);
}

function partialLast(fn: Op3, c: number): Op2 {
  return (a: number, b: number): number => fn(a, b, c);
}

const weighted: Op3 = (a: number, b: number, c: number): number => a * 100 + b * 10 + c;
const subtract: Op3 = (a: number, b: number, c: number): number => a - b - c;
const mix: Op3 = (a: number, b: number, c: number): number => (a + b) * c;

const withThree = partialFirst(weighted, 3);
const fromThousand = partialFirst(subtract, 1000);
const minusFive = partialLast(subtract, 5);
const timesFour = partialLast(mix, 4);

let sum = 0;
let max = 0;
const values: string[] = [];
for (let i = 1; i <= 9; i++) {
  const a = withThree(i, i + 1);
  const b = fromThousand(i, i * 2);
  const c = minusFive(i, i * 3);
  const d = timesFour(i, i + 2);
  sum += a + b + c + d;
  if (b > max) max = b;
  values.push(String(a) + "/" + String(b));
}
console.log("sum", sum, "max", max);
console.log("values", values.join(","));
console.log("spot", withThree(1, 2), fromThousand(3, 4), minusFive(10, 20), timesFour(2, 8));
