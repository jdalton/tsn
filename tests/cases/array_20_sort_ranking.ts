// Test sort with a comparator: rank by amount descending, and by id ascending when equal, then aggregate the top five.
interface Row { id: number; amount: number; days: number }

const rows: Row[] = [];
for (let i = 0; i < 18; i++) {
  rows.push({ id: 6100 + i, amount: 200 + ((i * 137) % 900), days: (i * 3) % 12 });
}

const ranked: Row[] = [];
for (const r of rows) ranked.push(r);
ranked.sort((a, b) => {
  if (a.amount !== b.amount) return b.amount - a.amount;
  return a.id - b.id;
});

const topFive: number[] = [];
let topSum = 0;
for (let i = 0; i < 5; i++) {
  topFive.push(ranked[i].id);
  topSum += ranked[i].amount;
}

let total = 0;
for (const r of rows) total += r.amount;

let ordered = true;
for (let i = 1; i < ranked.length; i++) {
  if (ranked[i - 1].amount < ranked[i].amount) ordered = false;
  if (ranked[i - 1].amount === ranked[i].amount && ranked[i - 1].id > ranked[i].id) ordered = false;
}

const nums: number[] = [42, 7, 91, 13, 64, 28, 55];
nums.sort((a, b) => a - b);
const asc = nums.join(",");
nums.sort((a, b) => b - a);
const desc = nums.join(",");

console.log("rows", rows.length, "total", total, "topSum", topSum);
console.log("topFive", topFive.join(","), "best", ranked[0].id, ranked[0].amount);
console.log("ordered", ordered, "bestDays", ranked[0].days, "worst", ranked[ranked.length - 1].amount);
console.log("asc", asc);
console.log("desc", desc);
