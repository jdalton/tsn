// Test comparison operators < <= > >= === !==, counting how many times each branch is hit.
function compareCounts(limit: number): string {
  let lt = 0;
  let le = 0;
  let gt = 0;
  let ge = 0;
  let eq = 0;
  let ne = 0;
  const mid = limit / 2;
  for (let i = -limit; i <= limit; i++) {
    if (i < mid) lt++;
    if (i <= mid) le++;
    if (i > mid) gt++;
    if (i >= mid) ge++;
    if (i === mid) eq++;
    if (i !== mid) ne++;
  }
  return `lt=${lt} le=${le} gt=${gt} ge=${ge} eq=${eq} ne=${ne}`;
}

console.log("counts", compareCounts(10));

let smaller = 0;
let larger = 0;
for (let i = 1; i <= 50; i++) {
  const a = (i * 13) % 31;
  const b = (i * 17) % 29;
  if (a < b) {
    smaller++;
  } else if (a > b) {
    larger++;
  }
}
console.log("smaller", smaller, "larger", larger);

function sameText(a: string, b: string): boolean {
  return a === b;
}
console.log("eq", 10 / 2 === 5, 0.1 + 0.2 === 0.3, sameText("abc", "abc"), sameText("abc", "abd"));
console.log("ord", 3 < 5, 5 <= 5, 9 > 2, 2 >= 3);
