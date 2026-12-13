// Test filter selecting overdue bills: first select those overdue over 30 days, then those with amount at least 500 (severely overdue).
interface Invoice { id: number; days: number; amount: number }

const invoices: Invoice[] = [];
for (let i = 0; i < 24; i++) {
  invoices.push({ id: 7000 + i, days: (i * 11) % 90, amount: 120 + ((i * 53) % 780) });
}

const overdue = invoices.filter((iv) => iv.days > 30);
const severe = overdue.filter((iv) => iv.amount >= 500);
const small = overdue.filter((iv) => iv.amount < 500);

let overdueSum = 0;
let oldestDays = 0;
let oldestId = 0;
for (const iv of overdue) {
  overdueSum += iv.amount;
  if (iv.days > oldestDays) {
    oldestDays = iv.days;
    oldestId = iv.id;
  }
}

let severeSum = 0;
for (const iv of severe) severeSum += iv.amount;
let smallSum = 0;
for (const iv of small) smallSum += iv.amount;

const kept = overdue[3];

console.log("all", invoices.length, "overdue", overdue.length, "severe", severe.length);
console.log("overdueSum", overdueSum, "severeSum", severeSum, "smallSum", smallSum);
console.log("oldest", oldestId, oldestDays, "split", severeSum + smallSum === overdueSum);
console.log("sample", kept.id, kept.amount, "firstOverdue", overdue[0].id);
