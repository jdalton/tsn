// Test arithmetic involving negative numbers and the sign rule of modulo, accumulating in a loop with alternating signs.
function alternating(n: number): number {
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    if (i % 2 === 0) {
      sum -= i * 3;
    } else {
      sum += i * 2;
    }
  }
  return sum;
}

function signedMod(a: number, b: number): number {
  return a % b;
}

console.log("alt", alternating(50));
console.log("negmod", signedMod(-17, 5), signedMod(17, -5), signedMod(-17, -5));
console.log("negdiv", -7 / 2, -8 / 2, 7 / -2, -7 / -2);

let left = 0;
let right = 0;
for (let i = -10; i <= 10; i++) {
  if (i < 0) {
    left += i;
  } else {
    right += i;
  }
}
console.log("left", left, "right", right, "total", left + right);

let prod = 1;
for (let i = 1; i <= 10; i++) {
  prod *= -2;
}
console.log("prod", prod);

console.log("neg", -5 + -3, -5 - -3, -5 * -3, -(5 * 3));
