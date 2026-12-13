// Tests mixed default and named exports: format and stats each have a default, and main uses both import forms.
import formatRow, { CURRENCY, money, percent } from "./format.ts";
import summarize, { median, spread } from "./stats.ts";
import type { Stats } from "./stats.ts";

console.log("main 开始，模块求值顺序应为 format -> stats");

const labels: string[] = ["硬件", "软件", "服务", "培训", "订阅"];
const revenue: number[] = [128000, 96500, 43200, 18700, 72000];

let total = 0;
const rows: string[] = [];
for (let i = 0; i < revenue.length; i++) {
  total += revenue[i];
  rows.push(formatRow(i + 1, labels[i], revenue[i]));
}

for (const row of rows) {
  console.log(row);
}

const summary: Stats = summarize(revenue);
console.log("汇总", CURRENCY, "行数", summary.count, "总额", money(summary.total));
console.log("均值", money(summary.mean), "最小", money(summary.min), "最大", money(summary.max));
console.log("中位数", money(median(revenue)), "极差", money(spread(revenue)));

const maxIndex = revenue.indexOf(summary.max);
const minIndex = revenue.indexOf(summary.min);
console.log("最高行", labels[maxIndex], money(summary.max));
console.log("最低行", labels[minIndex], money(summary.min));
console.log("标签序列", labels.join(" / "));

const sorted = revenue.slice().sort((a, b) => a - b);
console.log("升序前二", money(sorted[0]), money(sorted[1]));

for (let i = 0; i < revenue.length; i++) {
  console.log("占比", labels[i], percent(revenue[i], total));
}

const aboveMean = revenue.filter((value) => value > summary.mean).length;
console.log("高于均值行数", aboveMean, "总额校验", summary.total === total);
console.log("零占比", percent(0, total), "空区间极差", spread([]), "空区间中位", median([]));
