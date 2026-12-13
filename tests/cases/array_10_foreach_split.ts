// Test forEach: iterate payment records, split by index parity into two batches, and accumulate a checksum and threshold counts.
interface Payment { seq: number; cents: number }

const payments: Payment[] = [];
for (let i = 0; i < 22; i++) {
  payments.push({ seq: i + 1, cents: 1500 + ((i * 397) % 6800) });
}

const evenBatch: number[] = [];
const oddBatch: number[] = [];
let total = 0;
let over5000 = 0;
let checksum = 0;

payments.forEach((p, index) => {
  total += p.cents;
  checksum = (checksum + p.cents * (index + 1)) % 100000;
  if (p.cents >= 5000) over5000++;
  if (index % 2 === 0) {
    evenBatch.push(p.cents);
  } else {
    oddBatch.push(p.cents);
  }
});

let evenSum = 0;
evenBatch.forEach((v) => {
  evenSum += v;
});
let oddSum = 0;
oddBatch.forEach((v) => {
  oddSum += v;
});

const mean = Math.floor(total / payments.length);
console.log("payments", payments.length, "total", total, "mean", mean);
console.log("even", evenBatch.length, evenSum, "odd", oddBatch.length, oddSum);
console.log("split", evenSum + oddSum === total, "over5000", over5000);
console.log("checksum", checksum, "firstSeq", payments[0].seq, "lastSeq", payments[payments.length - 1].seq);
