// Test labeled break outer and continue outer precisely jumping across two loop levels and the accumulated results.
let innerRuns = 0;
let outerRuns = 0;
let collected = 0;
let trace = "";
outer: for (let i = 0; i < 8; i++) {
  outerRuns++;
  for (let j = 0; j < 8; j++) {
    innerRuns++;
    const v = i * 10 + j;
    if (j > 0 && (i + j) % 9 === 0) {
      trace += "C" + i + "" + j;
      continue outer;
    }
    if (v === 43) {
      trace += "B" + i + "" + j;
      break outer;
    }
    collected += v;
    trace += ".";
  }
  trace += "|";
}
console.log("outerRuns", outerRuns, "innerRuns", innerRuns, "collected", collected);
console.log("trace", trace);

let rowCount = 0;
let cellCount = 0;
let kept = 0;
scan: for (let a = 0; a < 6; a++) {
  rowCount++;
  for (let b = 0; b < 6; b++) {
    cellCount++;
    if (b === 2) {
      continue scan;
    }
    if (a * 6 + b > 20) {
      break scan;
    }
    kept += a * 6 + b;
  }
}
console.log("rowCount", rowCount, "cellCount", cellCount, "kept", kept);
