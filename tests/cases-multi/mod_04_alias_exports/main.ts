// Tests export { x as y } renamed exports: stock's internal functions are exposed under another set of names, and main calls them only via the aliases.
import type { Part } from "./catalog.ts";
import { PARTS, initialUnits } from "./catalog.ts";
import type { StockRecord } from "./stock.ts";
import {
  availableUnits,
  levelOfStock,
  lowStockReport,
  makeStock,
  moveStock,
  releaseReservation,
  reserveStock,
  totalOnHand,
} from "./stock.ts";

const parts: Part[] = PARTS;
const records: StockRecord[] = [];
for (const part of parts) {
  records.push(makeStock(part.sku, part.onHand));
}

console.log("期初库存 " + totalOnHand(records) + " 件，目录期初 " + initialUnits(parts) + " 件");

const receipts = [12, 0, 8, 0, 6, 2];
for (let i = 0; i < parts.length; i++) {
  if (receipts[i] > 0) {
    console.log(moveStock(records[i], receipts[i], "入库"));
  }
}

const issues = [5, 18, 3, 10, 2, 1];
for (let i = 0; i < parts.length; i++) {
  if (issues[i] > 0) {
    console.log(moveStock(records[i], -issues[i], "领用"));
  }
}

const demands = [10, 60, 4, 15, 6, 2];
for (let i = 0; i < parts.length; i++) {
  if (demands[i] > 0) {
    console.log(reserveStock(records[i], demands[i]));
  }
}

console.log("释放前可用总量 " + availableTotal(records));

function availableTotal(rows: StockRecord[]): number {
  let total = 0;
  for (const row of rows) total += availableUnits(row);
  return total;
}

console.log(releaseReservation(records[1], 25));
console.log(releaseReservation(records[3], 5));

console.log("----------");
let shortages = 0;
for (let i = 0; i < parts.length; i++) {
  const level = levelOfStock(records[i], parts[i].safetyStock);
  if (level !== "充足") shortages += 1;
  console.log(parts[i].sku + " " + parts[i].name + " 现存量 " + records[i].onHand + " 占用 " + records[i].reserved + " 状态 " + level);
}

console.log("库存总量 " + totalOnHand(records));
console.log("可用总量 " + availableTotal(records));
console.log("需关注品种 " + shortages + " 个");
console.log("缺料清单 " + lowStockReport(records, 40));
