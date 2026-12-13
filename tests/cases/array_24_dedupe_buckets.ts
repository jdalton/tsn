// Test order-preserving dedupe and bucketing: use includes to remove duplicate orders, then bucket by amount range and count entries and amounts.
interface Txn { id: number; cents: number }

const raw: Txn[] = [];
for (let i = 0; i < 26; i++) {
  raw.push({ id: 500 + ((i * 9) % 14), cents: 200 + ((i * 53) % 700) });
}

const seenIds: number[] = [];
const unique: Txn[] = [];
for (const t of raw) {
  if (!seenIds.includes(t.id)) {
    seenIds.push(t.id);
    unique.push(t);
  }
}

const limits: number[] = [300, 500, 700];
const buckets: number[][] = [];
const bucketSums: number[] = [0, 0, 0, 0];
for (let b = 0; b < 4; b++) {
  const list: number[] = [];
  buckets.push(list);
}
let total = 0;
for (const t of unique) {
  let b = 0;
  while (b < limits.length && t.cents >= limits[b]) b++;
  buckets[b].push(t.id);
  bucketSums[b] += t.cents;
  total += t.cents;
}

const names: string[] = ["low", "mid", "high", "top"];
const parts: string[] = [];
for (let b = 0; b < buckets.length; b++) {
  parts.push(names[b] + ":" + buckets[b].length + "/" + bucketSums[b]);
}

let bucketTotal = 0;
for (const s of bucketSums) bucketTotal += s;
let bucketCount = 0;
for (const list of buckets) bucketCount += list.length;

console.log("raw", raw.length, "unique", unique.length, "dups", raw.length - unique.length);
console.log("firstId", unique[0].id, "lastId", unique[unique.length - 1].id, "total", total);
console.log(parts.join(" "));
console.log("bucketCount", bucketCount, "bucketTotal", bucketTotal, "reconciled", bucketTotal === total);
console.log("widest", buckets[3].length, "firstTop", buckets[3][0], "posOfFirst", seenIds.indexOf(unique[0].id));
