// Tests the three-layer inventory structure: domain defines the types, repo manages in-memory data, service computes reports, and main calls service to print the inventory report.
import type { InventoryRow } from "./domain.ts";
import { StockStatus } from "./domain.ts";
import type { InventoryReport } from "./service.ts";
import { buildReport, lineCount, shipOrder } from "./service.ts";

interface ShipOp {
  sku: string;
  qty: number;
}

function printReport(title: string, report: InventoryReport): void {
  console.log("== " + title + " ==");
  console.log("SKU | 名称 | 分类 | 可用 | 价值 | 状态");
  for (const row of report.rows) {
    console.log(
      row.sku + " | " + row.name + " | " + row.category + " | " +
        row.available + " | " + row.value + " | " + row.status,
    );
  }
  console.log(
    "价值合计 " + report.totalValue + " 偏低 " + report.lowCount +
      " 缺货 " + report.outCount + " 预占 " + report.reservedTotal,
  );
}

function countStatus(rows: InventoryRow[], status: string): number {
  let total = 0;
  for (const row of rows) {
    if (row.status === status) total += 1;
  }
  return total;
}

const before: InventoryReport = buildReport();
console.log("台账行数 " + lineCount());
printReport("期初库存", before);

const ops: ShipOp[] = [
  { sku: "KB-01", qty: 2 },
  { sku: "MS-02", qty: 1 },
  { sku: "ST-06", qty: 3 },
  { sku: "CB-04", qty: 3 },
  { sku: "XX-99", qty: 1 },
  { sku: "KB-01", qty: 99 },
];

console.log("== 出库操作 ==");
for (const op of ops) {
  console.log(shipOrder(op.sku, op.qty));
}

const after: InventoryReport = buildReport();
printReport("出库后", after);

console.log("==== 差异 ====");
console.log("价值变化 " + (after.totalValue - before.totalValue));
console.log("预占变化 " + (after.reservedTotal - before.reservedTotal));
console.log("价值下降比例 " + Math.floor(((before.totalValue - after.totalValue) * 100) / before.totalValue) + "%");
console.log("期初缺货 " + countStatus(before.rows, StockStatus.Out));
console.log("期末偏低 " + countStatus(after.rows, StockStatus.Low));
console.log("期末缺货 " + countStatus(after.rows, StockStatus.Out));
console.log("报表按价值降序 " + (after.rows[0].value >= after.rows[after.rows.length - 1].value));
console.log("最高价值 " + after.rows[0].name + " " + after.rows[0].value);
