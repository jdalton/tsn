// Tests cross-file CSV parsing and statistics: parser parses text lines into custom types, stats aggregates column values, and main prints the table and statistics.
import type { CsvRow, CsvTable } from "./parser.ts";
import { cellAt, columnIndex, parseTable, widthOf } from "./parser.ts";
import type { GroupTotal } from "./stats.ts";
import { averageOf, countBy, groupTotals, maxOf, minOf, numericColumn, sumOf } from "./stats.ts";

const source: string[] = [
  "region,product,units,revenue",
  "north,keyboard,12,3600",
  "south,monitor,4,7200",
  "east,keyboard,20,6000",
  "north,monitor,3,5400",
  "west,mouse,50,2500",
  "south,keyboard,8,2400",
  "east,mouse,35,1750",
  "north,mouse,18,900",
  "west,monitor,2,3600",
  "south,dock,6,4800",
  "east,dock,9,7200",
];

const table: CsvTable = parseTable(source);
const columns = widthOf(table);
console.log("=== CSV 报表 ===");
console.log("表头 " + table.header.join(" | ") + "，列数 " + columns + "，数据行 " + table.rows.length);

console.log("-- 明细 --");
for (const row of table.rows) {
  const cells: string[] = [];
  for (let i = 0; i < columns; i++) {
    cells.push(cellAt(row, i));
  }
  console.log(cells.join(" | "));
}

const revenue = numericColumn(table, "revenue");
const units = numericColumn(table, "units");
console.log("-- 数值列 --");
console.log("营收 合计 " + sumOf(revenue) + " 均值 " + averageOf(revenue) + " 最小 " + minOf(revenue) + " 最大 " + maxOf(revenue));
console.log("销量 合计 " + sumOf(units) + " 均值 " + averageOf(units) + " 最小 " + minOf(units) + " 最大 " + maxOf(units));

function printGroups(title: string, groups: GroupTotal[]): void {
  console.log(title);
  for (const group of groups) {
    console.log("  " + group.key + " = " + group.total);
  }
}

printGroups("-- 按区域营收 --", groupTotals(table, "region", "revenue"));
printGroups("-- 按产品营收 --", groupTotals(table, "product", "revenue"));
printGroups("-- 按产品行数 --", countBy(table, "product"));

const regionRank = groupTotals(table, "region", "revenue");
console.log("-- 排名 --");
for (let i = 0; i < regionRank.length; i++) {
  console.log("第 " + (i + 1) + " 名 " + regionRank[i].key + " 营收 " + regionRank[i].total);
}

const revenueIndex = columnIndex(table, "revenue");
const unitIndex = columnIndex(table, "units");
let bestRow: CsvRow | null = null;
let bestValue = -1;
for (const row of table.rows) {
  const value = Number(cellAt(row, revenueIndex));
  if (value > bestValue) {
    bestValue = value;
    bestRow = row;
  }
}
if (bestRow !== null) {
  console.log("最大单行 " + cellAt(bestRow, columnIndex(table, "product")) + " 营收 " + bestValue + " 销量 " + cellAt(bestRow, unitIndex));
}
