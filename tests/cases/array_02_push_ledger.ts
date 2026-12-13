// Test push appending elements: generate a daily ledger and accumulate a balance series, counting extrema and up/down days.
interface Entry { day: number; delta: number }

const entries: Entry[] = [];
for (let i = 1; i <= 20; i++) {
  const delta = ((i * 37) % 91) - 45;
  entries.push({ day: i, delta });
}

const balances: number[] = [];
let acc = 1000;
for (const e of entries) {
  acc += e.delta;
  balances.push(acc);
}

const labels: string[] = [];
for (let i = 0; i < entries.length; i += 5) {
  labels.push("d" + entries[i].day + "=" + balances[i]);
}

let min = balances[0];
let max = balances[0];
for (const b of balances) {
  if (b < min) min = b;
  if (b > max) max = b;
}

let ups = 0;
for (let i = 1; i < balances.length; i++) {
  if (balances[i] > balances[i - 1]) ups++;
}

const deposits: number[] = [];
for (const e of entries) {
  if (e.delta > 0) deposits.push(e.delta);
}
let depositSum = 0;
for (const d of deposits) depositSum += d;

console.log("entries", entries.length, "final", acc);
console.log("min", min, "max", max, "range", max - min);
console.log("upDays", ups, "flatOrDown", balances.length - 1 - ups);
console.log("deposits", deposits.length, depositSum);
console.log(labels.join("|"));
