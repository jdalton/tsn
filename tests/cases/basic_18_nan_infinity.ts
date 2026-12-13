// Test NaN and Infinity: how they arise, comparison, and printed results.
function safeDivide(a: number, b: number): number {
  return a / b;
}

function greater(a: number, b: number): boolean {
  return a > b;
}

console.log("inf", safeDivide(1, 0), safeDivide(-1, 0), safeDivide(0, 0));
console.log("consts", Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN);
console.log("cmp", Number.NaN === Number.NaN, Number.NaN !== Number.NaN);
console.log("isnan", Number.isNaN(safeDivide(0, 0)), Number.isNaN(42));

let infCount = 0;
let nanCount = 0;
for (let i = -5; i <= 5; i++) {
  const v = safeDivide(1, i);
  if (v === Infinity || v === -Infinity) {
    infCount++;
  }
  if (Number.isNaN(v)) {
    nanCount++;
  }
}
console.log("counts", infCount, nanCount);

console.log("ops", Infinity + 1, Infinity - Infinity, Infinity * 0, Infinity / Infinity);
console.log("cmp2", greater(Infinity, Number.MAX_VALUE), greater(-Infinity, -Number.MAX_VALUE));
console.log("nanops", Number.NaN + 1, Number.NaN * 0, Number.NaN / Number.NaN);
