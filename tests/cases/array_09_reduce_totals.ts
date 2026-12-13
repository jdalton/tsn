// Test reduce: in one reduction compute total payable, largest single amount, smallest single amount, and weighted average.
const amounts: number[] = [];
for (let i = 0; i < 20; i++) {
  amounts.push(40 + ((i * 61) % 300));
}

const total = amounts.reduce((acc, v) => acc + v, 0);
const max = amounts.reduce((acc, v) => (v > acc ? v : acc), 0);
const min = amounts.reduce((acc, v) => (v < acc ? v : acc), amounts[0]);
const weighted = amounts.reduce((acc, v, i) => acc + v * (i + 1), 0);
const weightSum = amounts.reduce((acc, _v, i) => acc + i + 1, 0);
const digits = amounts.reduce((acc, v) => (v % 10 === 0 ? acc + 1 : acc), 0);
const joined = amounts.reduce((s, v, i) => (i === 0 ? String(v) : s + "-" + v), "");

const avg = Math.floor(total / amounts.length);
const weightedAvg = Math.floor(weighted / weightSum);
console.log("count", amounts.length, "total", total, "avg", avg);
console.log("max", max, "min", min, "span", max - min);
console.log("weighted", weighted, "weights", weightSum, "weightedAvg", weightedAvg);
console.log("roundTens", digits, "joinLength", joined.length, "head", joined.substring(0, 11));
console.log("sane", total >= max && max >= min && min > 0);
