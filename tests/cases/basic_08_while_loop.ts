// Test while loops: process digits one by one, and count the steps of a Collatz sequence.
function digitSum(n: number): number {
  let v = n;
  let sum = 0;
  while (v > 0) {
    sum += v % 10;
    v = Math.floor(v / 10);
  }
  return sum;
}

function reverseNumber(n: number): number {
  let v = n;
  let r = 0;
  while (v > 0) {
    r = r * 10 + (v % 10);
    v = Math.floor(v / 10);
  }
  return r;
}

let total = 0;
let i = 1;
while (i <= 1000) {
  total += digitSum(i);
  i++;
}
console.log("digitSumTotal", total);

let runs = 0;
let value = 27;
while (value !== 1) {
  if (value % 2 === 0) {
    value = value / 2;
  } else {
    value = value * 3 + 1;
  }
  runs++;
}
console.log("collatz", runs, value);
console.log("reverse", reverseNumber(12345), reverseNumber(1000), reverseNumber(7));

let countdown = 10;
while (countdown > 0) {
  countdown -= 3;
}
console.log("countdown", countdown);
