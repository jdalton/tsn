// Test if/else if/else multi-branch, counting hits per temperature range.
function classifyTemp(t: number): string {
  if (t < -10) {
    return "extreme-cold";
  } else if (t < 0) {
    return "freezing";
  } else if (t < 15) {
    return "cold";
  } else if (t < 25) {
    return "mild";
  } else if (t < 35) {
    return "warm";
  } else {
    return "hot";
  }
}

let extremeCold = 0;
let freezing = 0;
let cold = 0;
let mild = 0;
let warm = 0;
let hot = 0;
for (let t = -30; t <= 40; t += 5) {
  const level = classifyTemp(t);
  if (level === "extreme-cold") {
    extremeCold++;
  } else if (level === "freezing") {
    freezing++;
  } else if (level === "cold") {
    cold++;
  } else if (level === "mild") {
    mild++;
  } else if (level === "warm") {
    warm++;
  } else {
    hot++;
  }
  if (t % 10 === 0) {
    console.log(t, level);
  }
}
console.log("buckets", extremeCold, freezing, cold, mild, warm, hot);
