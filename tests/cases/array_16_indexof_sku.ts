// Test indexOf / lastIndexOf: locate items in a SKU list with duplicates, counting occurrences and corresponding prices.
const skus: string[] = ["A-100", "B-210", "C-320", "B-210", "D-430", "E-540", "B-210", "F-650", "G-760", "H-870", "I-980", "J-1090"];
const prices: number[] = [120, 240, 360, 480, 600, 720, 840, 960, 1080, 1200, 1320, 1440];

const target = "B-210";
const first = skus.indexOf(target);
const last = skus.lastIndexOf(target);
const missing = skus.indexOf("Z-000");

let occurrences = 0;
let priceSum = 0;
let cursor = 0;
while (true) {
  const at = skus.indexOf(target, cursor);
  if (at < 0) break;
  occurrences++;
  priceSum += prices[at];
  cursor = at + 1;
}

const firstPrice = first >= 0 ? prices[first] : 0;
const lastPrice = last >= 0 ? prices[last] : 0;
const missingPrice = missing >= 0 ? prices[missing] : -1;
let firstAt = skus.indexOf("A-100");
let lastAt = skus.lastIndexOf("J-1090");

console.log("skus", skus.length, "first", first, "last", last, "count", occurrences);
console.log("priceSum", priceSum, "firstPrice", firstPrice, "lastPrice", lastPrice);
console.log("missing", missing, missingPrice, "edges", firstAt, lastAt);
console.log("sameSlot", skus[first] === skus[last], "pricesDiffer", firstPrice !== lastPrice);
