// Test arrow functions: expression bodies, block bodies, index parameters, and returning arrow functions.
type Mapper = (n: number, i: number) => number;
type Predicate = (n: number) => boolean;

const offsets: number[] = [3, -1, 7, 2, -5];
const scale = (n: number): number => n * 3;
const shift: Mapper = (n, i) => n + offsets[i % offsets.length];
const isEven: Predicate = (n) => n % 2 === 0;
const clamp = (n: number, lo: number, hi: number): number =>
  n < lo ? lo : n > hi ? hi : n;

const classify = (n: number): string => {
  if (n > 20) return "big";
  if (n > 5) return "mid";
  return "small";
};

const makeBias = (amount: number): Mapper => (n, i) => n + amount * (i + 1);
const bias = makeBias(2);

let sum = 0;
let big = 0;
let mid = 0;
let small = 0;
let even = 0;
const tags: string[] = [];
for (let i = 0; i < 12; i++) {
  let v = scale(i);
  v = shift(v, i);
  v = bias(v, i);
  v = clamp(v, 0, 25);
  sum += v;
  if (isEven(v)) even++;
  const tag = classify(v);
  tags.push(tag);
  if (tag === "big") big++;
  else if (tag === "mid") mid++;
  else small++;
}
console.log("sum", sum, "even", even);
console.log("big", big, "mid", mid, "small", small);
console.log("tags", tags.join("-"));
