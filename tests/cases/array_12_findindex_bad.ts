// Test findIndex: locate the first out-of-range reading and the first missing sentinel value, and handle the -1 return.
interface Reading { id: number; value: number }

const readings: Reading[] = [];
for (let i = 0; i < 18; i++) {
  readings.push({ id: 400 + i, value: 5 + ((i * 17) % 110) });
}

const badIndex = readings.findIndex((r) => r.value < 0 || r.value > 100);
const sentinelIndex = readings.findIndex((r) => r.value === 999);
const firstOk = readings.findIndex((r) => r.value >= 0 && r.value <= 100);

let prefix = 0;
let suffix = 0;
if (badIndex >= 0) {
  for (let i = 0; i < badIndex; i++) prefix += readings[i].value;
  for (let i = badIndex + 1; i < readings.length; i++) suffix += readings[i].value;
}

const badId = badIndex >= 0 ? readings[badIndex].id : -1;
const badValue = badIndex >= 0 ? readings[badIndex].value : 0;
const okId = firstOk >= 0 ? readings[firstOk].id : -1;

console.log("readings", readings.length, "badIndex", badIndex, "badId", badId, badValue);
console.log("prefix", prefix, "suffix", suffix, "sum", prefix + suffix + badValue);
console.log("sentinel", sentinelIndex, "okIndex", firstOk, "okId", okId);
console.log("missing", sentinelIndex === -1);

const skus: string[] = ["A-1", "B-2", "C-3", "D-4"];
const pos = skus.findIndex((s) => s === "C-3");
console.log("pos", pos, "target", skus[pos], "after", skus[pos + 1]);
