// Test currying: a multi-parameter function returns functions level by level, so different configurations can reuse the same logic.
type Adder3 = (a: number) => (b: number) => (c: number) => number;
type Tagger = (prefix: string) => (id: number) => string;
type Scale = (factor: number) => (offset: number) => (n: number) => number;

const add3: Adder3 = (a: number) => (b: number) => (c: number): number => a + b + c;
const tag: Tagger = (prefix: string) => (id: number): string => prefix + "#" + id;
const scale: Scale = (factor: number) => (offset: number) => (n: number): number =>
  n * factor + offset;

const fromHundred = add3(100);
const plusTen = fromHundred(10);
const scaleTriple = scale(3)(5);
const scaleDouble = scale(2)(-1);

let sum = 0;
let max = 0;
const labels: string[] = [];
for (let i = 1; i <= 8; i++) {
  const a = plusTen(i);
  const b = scaleTriple(i);
  const c = scaleDouble(i);
  sum += a + b + c;
  if (b > max) max = b;
  labels.push(tag("job")(i));
}
const mixed = add3(1)(2)(3) + add3(10)(20)(30);
console.log("sum", sum, "max", max, "mixed", mixed);
console.log("labels", labels.join("|"));
console.log("scaled", scaleTriple(1), scaleDouble(1), scale(10)(0)(4));
