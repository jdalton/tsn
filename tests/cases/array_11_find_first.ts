// Test find: find the first item whose value meets the threshold and the first out-of-stock item, and handle the not-found case.
interface Item { sku: string; stock: number; price: number }

const items: Item[] = [];
for (let i = 0; i < 15; i++) {
  items.push({ sku: "S" + (100 + i), stock: (i * 7) % 13, price: 30 + ((i * 91) % 220) });
}

const big = items.find((it) => it.stock * it.price >= 800);
const empty = items.find((it) => it.stock === 0);
const ghost = items.find((it) => it.price > 10000);

let bigSku = "none";
let bigValue = 0;
if (big !== undefined) {
  bigSku = big.sku;
  bigValue = big.stock * big.price;
}
let emptySku = "none";
if (empty !== undefined) emptySku = empty.sku;

const names: string[] = ["alpha", "beta", "gamma", "delta"];
const longName = names.find((s) => s.length > 4);
const digitName = names.find((s) => s.indexOf("1") >= 0);

let totalStock = 0;
for (const it of items) totalStock += it.stock;

console.log("items", items.length, "totalStock", totalStock);
console.log("big", bigSku, bigValue, "empty", emptySku);
console.log("ghost", ghost === undefined, "longName", longName);
console.log("digitName", digitName === undefined, "foundBig", big !== undefined);
