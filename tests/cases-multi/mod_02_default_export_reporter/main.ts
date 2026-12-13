// Tests default export: reporter default-exports a formatting class, and main uses import reporter from to instantiate it and print the statement.
import type { Entry } from "./ledger.ts";
import { closingBalance, countByDirection, entries, OPENING_BALANCE_CENTS, sumByDirection } from "./ledger.ts";
import Reporter from "./reporter.ts";

const rows: Entry[] = entries();
const report = new Reporter("2024-06 银行对账", 34);

for (const line of report.heading()) {
  console.log(line);
}

let income = 0;
let expense = 0;
for (const row of rows) {
  console.log(report.row(row.label, row.direction, row.cents));
  if (row.direction === "收入") income += row.cents;
  else expense += row.cents;
}

console.log(report.divider());
console.log(report.subtotal("期初余额", OPENING_BALANCE_CENTS));
console.log(report.subtotal("本期收入 (" + countByDirection(rows, "收入") + " 笔)", income));
console.log(report.subtotal("本期支出 (" + countByDirection(rows, "支出") + " 笔)", expense));

const expectedClosing = closingBalance(rows);
const computedClosing = OPENING_BALANCE_CENTS + sumByDirection(rows, "收入") - sumByDirection(rows, "支出");
console.log(report.subtotal("期末余额", expectedClosing));
console.log(report.divider());

if (computedClosing === expectedClosing) {
  console.log(report.note("对账通过"));
} else {
  console.log(report.note("对账不平，差额 " + report.format(computedClosing - expectedClosing)));
}

let largestLabel = "";
let largestCents = 0;
for (const row of rows) {
  if (row.cents > largestCents) {
    largestCents = row.cents;
    largestLabel = row.label;
  }
}
console.log("最大一笔 " + largestLabel + " " + report.format(largestCents));
console.log("条目数 " + rows.length + "，净额 " + report.format(income - expense));
