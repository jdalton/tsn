// Test break ending a while loop early, budget decrement, and statistics after continue skips some batches.
let budget = 140;
let scanned = 0;
let skipped = 0;
let used = 0;
let found = -1;
let trace = "";
while (budget > 0) {
  scanned++;
  const cost = 7 + (scanned % 4);
  if (scanned % 5 === 0) {
    skipped++;
    budget -= cost;
    trace += "s" + scanned;
    continue;
  }
  budget -= cost;
  used += cost;
  if (scanned === 13) {
    found = scanned;
    trace += "b" + scanned;
    break;
  }
  trace += "." + scanned;
}
console.log("scanned", scanned, "skipped", skipped, "used", used, "budget", budget, "found", found);
console.log("trace", trace);

let index = 0;
let firstMatch = -1;
while (index < 50) {
  index++;
  if (index * index > 400) {
    firstMatch = index;
    break;
  }
}
console.log("index", index, "firstMatch", firstMatch);

let retries = 0;
let recovered = false;
while (retries < 6) {
  retries++;
  if (retries * 3 === 12) {
    recovered = true;
    break;
  }
}
console.log("retries", retries, "recovered", recovered);
