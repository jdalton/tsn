// Tests typeof narrowing: one number | string | boolean union handled separately by type.
type Scalar = number | string | boolean;

function describe(value: Scalar): string {
  if (typeof value === "number") {
    return "n:" + value;
  }
  if (typeof value === "string") {
    return "s:" + value.length;
  }
  return "b:" + (value ? "1" : "0");
}

const values: Scalar[] = [
  12,
  "alpha",
  false,
  3.5,
  "backend",
  true,
  -7,
  "",
  true,
  0.25,
  "x",
  false,
  100,
  "union",
  true,
  -1.5,
  "tsn",
  false,
];

let numbers = 0;
let strings = 0;
let booleans = 0;
let numericSum = 0;
let stringChars = 0;
let truthy = 0;
let head = "";
for (const value of values) {
  if (typeof value === "number") {
    numbers++;
    numericSum += value;
    if (value > 0) truthy++;
  } else if (typeof value === "string") {
    strings++;
    stringChars += value.length;
    if (value.length > 0) truthy++;
  } else {
    booleans++;
    if (value) truthy++;
  }
  if (numbers + strings + booleans <= 6) {
    head = head.length === 0 ? describe(value) : head + "|" + describe(value);
  }
}
const avg = numericSum / numbers;
console.log("count", values.length, "numbers", numbers, "strings", strings, "booleans", booleans);
console.log("sum", numericSum, "chars", stringChars, "truthy", truthy);
console.log("avg", avg, "head", head);
