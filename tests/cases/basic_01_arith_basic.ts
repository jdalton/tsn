// Test basic arithmetic + - * / %, verifying each step's result with loop accumulation.
function arithmeticSum(n: number): number {
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    sum += i;
    sum += i * 2;
    sum -= i - 1;
  }
  return sum;
}

function applyOps(a: number, b: number): number {
  let r = a + b;
  r = r * 3;
  r = r - b;
  r = r / 2;
  r = r % 1000;
  return r;
}

const total = arithmeticSum(100);
console.log("sum", total);

let acc = 0;
for (let i = 1; i <= 20; i++) {
  acc += applyOps(i, i + 7);
}
console.log("acc", acc);

console.log(7 + 5, 7 - 5, 7 * 5, 7 / 5, 7 % 5);
console.log("mixed", 3 * 4 + 2 * 5 - 6 / 3);
console.log("mod", 17 % 5, 18 % 6, 19 % 7);

let table = 0;
for (let i = 1; i <= 9; i++) {
  for (let j = 1; j <= 9; j++) {
    table += (i * j) % 7;
  }
}
console.log("table", table);
