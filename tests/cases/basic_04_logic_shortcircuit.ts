// Test short-circuit evaluation of && || !, using call counts to confirm whether the right side runs.
let calls = 0;

function above(value: number, threshold: number): boolean {
  calls++;
  return value > threshold;
}

let both = 0;
let either = 0;
for (let i = 0; i < 20; i++) {
  if (above(i, 5) && above(i, 10)) {
    both++;
  }
  if (above(i, 15) || above(i, 2)) {
    either++;
  }
}
console.log("both", both, "either", either, "calls", calls);

function negate(n: number): boolean {
  return !(n > 0);
}

let negatives = 0;
for (let i = -10; i <= 10; i++) {
  if (negate(i) && !(i === 0)) {
    negatives++;
  }
}
console.log("negatives", negatives);
function logicText(a: boolean, b: boolean): string {
  return `${a && b} ${a || b} ${!a} ${!b}`;
}
console.log("chain", logicText(5 > 3, 5 < 3));
function fallback(a: number, b: number): number {
  return a || b;
}
function bothValue(a: number, b: number): number {
  return a && b;
}
function textFallback(a: string, b: string): string {
  return a || b;
}
console.log("values", fallback(0, 42), bothValue(7, 9), textFallback("", "fallback"));
