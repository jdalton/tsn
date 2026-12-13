// Test the comma operator's evaluation order and return value, plus the actual effects of the compound assignments += -= *= %= ||= ??=.
let x = 7;
let y = 3;
const combined = (x += 2, y *= 2, x + y);
console.log("combined", combined, "x", x, "y", y);

let total = 10;
total += 5;
total -= 2;
total *= 3;
total %= 17;
console.log("total", total);

let label: string | null = null;
label ??= "queued";
label ??= "ignored";
console.log("label", label);

let count = 0;
count ||= 4;
count += 1;
console.log("count", count);

let zero = 0;
zero ??= 9;
console.log("zero", zero);

let fallback = 0;
fallback ||= 7;
console.log("fallback", fallback);

let quota: number | null = null;
quota ??= 40;
quota ??= 99;
console.log("quota", quota);

let note: string | null = "";
note ||= "empty-default";
note ??= "kept";
console.log("note", note);

let trace = "";
function bump(n: number): number {
  trace += "b" + n;
  return n + 1;
}
const picked = (bump(1), bump(2), bump(3));
console.log("picked", picked, "trace", trace);

let a = 1;
let b = 2;
const last = (a = a + b, b = a - b, a * 2);
console.log("last", last, "a", a, "b", b);

let iSum = 0;
let jSum = 0;
let pairs = "";
for (let i = 0, j = 10; i < j; i++, j--) {
  iSum += i;
  jSum += j;
  pairs += i + "" + j + ".";
}
console.log("iSum", iSum, "jSum", jSum, "pairs", pairs);
