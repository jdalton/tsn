// Test every: verify that all inventory records are valid, and use a loop to find the first counterexample for comparison.
interface StockRow { id: number; stock: number; price: number }

const rows: StockRow[] = [];
for (let i = 0; i < 16; i++) {
  rows.push({ id: 900 + i, stock: 1 + ((i * 5) % 17), price: 60 + ((i * 43) % 300) });
}
rows[9].stock = 0;

const allInStock = rows.every((r) => r.stock > 0);
const allPriced = rows.every((r) => r.price >= 60);
const allPositive = rows.every((r) => r.id > 0);
const anyFree = rows.every((r) => r.price !== 0);

let firstZero = -1;
for (let i = 0; i < rows.length; i++) {
  if (rows[i].stock === 0) {
    firstZero = i;
    break;
  }
}

let totalValue = 0;
let zeroCount = 0;
for (const r of rows) {
  totalValue += r.stock * r.price;
  if (r.stock === 0) zeroCount++;
}

const broken: StockRow[] = [];
for (let i = 0; i < 8; i++) {
  broken.push({ id: 50 + i, stock: 3 + (i % 4), price: 100 + i });
}
broken[5].stock = 0;
const brokenOk = broken.every((r) => r.stock > 0);
let brokenAt = -1;
for (let i = 0; i < broken.length; i++) {
  if (broken[i].stock === 0) {
    brokenAt = i;
    break;
  }
}

console.log("rows", rows.length, "inStock", allInStock, "priced", allPriced, "positive", allPositive);
console.log("noFree", anyFree, "firstZero", firstZero, "zeroCount", zeroCount);
console.log("totalValue", totalValue, "brokenOk", brokenOk, "brokenAt", brokenAt);
console.log("ids", rows[0].id, rows[rows.length - 1].id, "atBroken", broken[brokenAt].id);
