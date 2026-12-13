// Test nested ternary operations, and their use in assignments, arguments, and loop branches.
function sign(n: number): string {
  return n > 0 ? "positive" : n < 0 ? "negative" : "zero";
}

function maxOf(a: number, b: number): number {
  return a > b ? a : b;
}

function grade(score: number): string {
  return score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";
}

let positive = 0;
let negative = 0;
let zero = 0;
for (let i = -5; i <= 5; i++) {
  const s = sign(i);
  if (s === "positive") {
    positive++;
  } else if (s === "negative") {
    negative++;
  } else {
    zero++;
  }
  console.log(i, s, i % 2 === 0 ? "even" : "odd");
}
console.log("signs", positive, negative, zero);

let gradeSum = 0;
for (let score = 55; score <= 95; score += 10) {
  const g = grade(score);
  gradeSum += g === "A" ? 4 : g === "B" ? 3 : g === "C" ? 2 : g === "D" ? 1 : 0;
  console.log("grade", score, g);
}
console.log("gradeSum", gradeSum);

console.log("max", maxOf(3, 9), maxOf(9, 3), maxOf(7, 7));
console.log("pick", 1 < 2 ? "yes" : "no", 2 < 1 ? "yes" : "no");
