// Test iterating Map's keys()/values(): take stock and generate a restock list.
const stock = new Map<string, number>();
stock.set("SKU-100", 12);
stock.set("SKU-205", 3);
stock.set("SKU-310", 0);
stock.set("SKU-420", 7);
stock.set("SKU-555", 2);

const skus: string[] = [];
for (const sku of stock.keys()) {
  skus.push(sku);
}
console.log("skus " + skus.length + " " + skus.join(","));

let totalUnits = 0;
let maxUnits = -1;
let minUnits = 1000000;
for (const qty of stock.values()) {
  totalUnits += qty;
  if (qty > maxUnits) maxUnits = qty;
  if (qty < minUnits) minUnits = qty;
}
console.log("units " + totalUnits + " min " + minUnits + " max " + maxUnits);

const lowStock: string[] = [];
for (const sku of stock.keys()) {
  const qty = stock.get(sku);
  if (qty !== undefined && qty < 5) {
    lowStock.push(sku + ":" + qty);
  }
}
console.log("low " + lowStock.join(" "));

for (const sku of stock.keys()) {
  const qty = stock.get(sku) ?? 0;
  stock.set(sku, qty + 10);
}

const restocked: string[] = [];
let restockedUnits = 0;
for (const [sku, qty] of stock) {
  restocked.push(sku + "=" + qty);
  restockedUnits += qty;
}
console.log("restocked " + restocked.join(","));
console.log("total after " + restockedUnits + " size " + stock.size);

const empty = new Map<string, number>();
const emptyKeys: string[] = [];
for (const key of empty.keys()) {
  emptyKeys.push(key);
}
console.log("empty keys " + emptyKeys.length + " size " + empty.size);
