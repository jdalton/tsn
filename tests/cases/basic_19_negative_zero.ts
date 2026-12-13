// Test printing negative zero, and how 0 and -0 differ in division.
function negZero(): number {
  return -0;
}

function negate(n: number): number {
  return -n;
}

const zero = 0;
const minusZero = -0;
console.log("literal", -0, 0, zero, minusZero);
console.log("returned", negZero(), negate(0), negate(-0));
console.log("math", -1 * 0, 0 * -1, 0 / -5, -1 * zero);
console.log("recip", 1 / -0, 1 / 0);
console.log("compare", 0 === -0, -0 === 0, -0 < 0, -0 >= 0);

let product = -1;
for (let i = 0; i < 3; i++) {
  product *= 0;
}
console.log("product", product, 1 / product);

let acc = 0;
for (let i = 0; i < 5; i++) {
  acc += negZero();
}
console.log("acc", acc, 1 / acc);

const values = [0, -0, 3, -3];
let negCount = 0;
for (const v of values) {
  if (1 / v === -Infinity) {
    negCount++;
  }
}
console.log("negCount", negCount);
