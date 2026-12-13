// Test closures in loops: each iteration's let and const bindings capture different values.
const squares: (() => number)[] = [];
for (let i = 1; i <= 6; i++) {
  squares.push((): number => i * i);
}

const offsets: (() => number)[] = [];
for (const v of [10, 20, 30, 40]) {
  offsets.push((): number => v + 1);
}

const scaled: (() => number)[] = [];
for (let i = 0; i < 5; i++) {
  const current = i * 10;
  scaled.push((): number => current + 5);
}

let sum = 0;
let max = 0;
const values: string[] = [];
for (let i = 0; i < squares.length; i++) {
  const value = squares[i]();
  sum += value;
  if (value > max) max = value;
  values.push(String(value));
}
for (let i = 0; i < offsets.length; i++) {
  sum += offsets[i]();
}
for (let i = 0; i < scaled.length; i++) {
  const value = scaled[i]();
  sum += value;
  if (value > max) max = value;
}

const doubleCheck = squares[2]() + squares[3]();
console.log("sum", sum, "max", max);
console.log("squares", values.join(","));
console.log("offsets", offsets[0](), offsets[3](), "doubleCheck", doubleCheck);
console.log("distinct", squares[0]() !== squares[1]());
