// typeof, used as a condition: only 0n is falsy.
const zero = 0n;
const one = 1n;
const big = 2n ** 80n;
console.log(typeof zero, typeof big, typeof (one + big), typeof BigInt(3));
console.log(zero ? "t" : "f", one ? "t" : "f", big ? "t" : "f", -one ? "t" : "f", (big - big) ? "t" : "f");
console.log(!zero, !one, !!big, Boolean(zero), Boolean(big));
if (zero) console.log("no");
else console.log("0n is falsy");
let n = 3n;
let steps = 0;
while (n) {
  n -= 1n;
  steps++;
}
console.log(steps);
console.log(zero || 5n, one || 5n, zero && 5n, one && 5n);
console.log(zero ?? 7n, typeof zero === "bigint", typeof one === "number");
const pick = (flag: boolean): bigint => (flag ? big : -big);
console.log(pick(true), pick(false));
for (let i = 5n; i; i--) console.log(i);
