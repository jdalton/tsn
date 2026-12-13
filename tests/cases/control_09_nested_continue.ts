// Test that continue in nested loops skips only the current inner item, break exits only the inner loop, and conditional accumulation.
let pairs = 0;
let skipped = 0;
let sum = 0;
let trace = "";
for (let row = 0; row < 5; row++) {
  trace += "r" + row + "(";
  for (let col = 0; col < 6; col++) {
    if ((row + col) % 4 === 0) {
      skipped++;
      trace += "x";
      continue;
    }
    if (row === 3 && col === 4) {
      trace += "B";
      break;
    }
    pairs++;
    sum += row * 6 + col;
    trace += col;
  }
  trace += ")";
}
console.log("pairs", pairs, "skipped", skipped, "sum", sum);
console.log("trace", trace);

let groups = 0;
let cells = 0;
let total = 0;
for (let g = 0; g < 4; g++) {
  groups++;
  let c = 0;
  while (c < 4) {
    c++;
    if (c === g) {
      continue;
    }
    cells++;
    total += g * 4 + c;
  }
}
console.log("groups", groups, "cells", cells, "total", total);
