// Tests report layout: data produces records, stats summarizes, formatter aligns, and main assembles the whole text report and prints it line by line.
import type { SaleRecord } from "./data.ts";
import { SALES } from "./data.ts";
import type { RegionStat, Summary } from "./stats.ts";
import { summarize } from "./stats.ts";
import type { Align } from "./formatter.ts";
import {
  center,
  divider,
  formatAmount,
  formatBp,
  row,
} from "./formatter.ts";

function shareTotal(rows: RegionStat[]): number {
  let total = 0;
  for (const stat of rows) total += stat.shareBp;
  return total;
}

const summary: Summary = summarize(SALES);
const widths: number[] = [8, 14, 8, 10, 8];
const aligns: Align[] = ["left", "right", "right", "right", "right"];
const header = row(["区域", "销售额", "单数", "单均", "占比"], widths, aligns);
const totalWidth = header.length;

console.log(divider(totalWidth, "="));
console.log(center("季度销售报表", totalWidth));
console.log(divider(totalWidth, "="));
console.log(header);
console.log(divider(totalWidth, "-"));

for (const stat of summary.rows) {
  const cells = [
    stat.region,
    formatAmount(stat.amount),
    String(stat.orders),
    formatAmount(stat.avgOrder),
    formatBp(stat.shareBp),
  ];
  console.log(row(cells, widths, aligns));
}

console.log(divider(totalWidth, "-"));
const totalAvg = Math.floor(summary.totalAmount / summary.totalOrders);
const totalCells = [
  "合计",
  formatAmount(summary.totalAmount),
  String(summary.totalOrders),
  formatAmount(totalAvg),
  formatBp(shareTotal(summary.rows)),
];
console.log(row(totalCells, widths, aligns));
console.log(divider(totalWidth, "="));

console.log("最佳区域 " + summary.bestRegion + " " + formatAmount(summary.bestAmount));
console.log("最差区域 " + summary.worstRegion + " " + formatAmount(summary.worstAmount));
console.log("记录数 " + SALES.length + " 区域数 " + summary.rows.length);

let maxMonth: SaleRecord = SALES[0];
for (const record of SALES) {
  if (record.amount > maxMonth.amount) maxMonth = record;
}
console.log(
  "最高单月 " + maxMonth.region + "/" + maxMonth.month + " " +
    formatAmount(maxMonth.amount),
);

let regionRows = 0;
for (const stat of summary.rows) {
  if (stat.amount > 300000) regionRows += 1;
}
console.log("三十万以上区域 " + regionRows);
console.log("占比合计 " + formatBp(shareTotal(summary.rows)));
console.log("表格宽度 " + totalWidth);
