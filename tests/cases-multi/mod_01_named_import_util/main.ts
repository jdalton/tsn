// Tests cross-file named imports: util exports quote constants and helper functions, quote assembles a quote line, main aggregates and prints.
import type { QuoteLine } from "./quote.ts";
import { buildLine, describeLine } from "./quote.ts";
import { formatCents, VAT_PCT } from "./util.ts";

interface OrderRequest {
  sku: string;
  qty: number;
  unitCents: number;
  member: boolean;
}

const requests: OrderRequest[] = [
  { sku: "P-1001", qty: 120, unitCents: 1599, member: false },
  { sku: "P-1002", qty: 24, unitCents: 899, member: true },
  { sku: "P-1003", qty: 60, unitCents: 4500, member: false },
  { sku: "P-1004", qty: 8, unitCents: 12900, member: true },
  { sku: "P-1005", qty: 200, unitCents: 320, member: false },
  { sku: "P-1006", qty: 36, unitCents: 2750, member: true },
];

const lines: QuoteLine[] = [];
for (const request of requests) {
  lines.push(buildLine(request.sku, request.qty, request.unitCents, request.member));
}

let netTotal = 0;
let taxTotal = 0;
let shipTotal = 0;
let grandTotal = 0;
let freeShipCount = 0;
let bestSku = "";
let bestTotal = 0;

for (const line of lines) {
  console.log(describeLine(line));
  netTotal += line.netCents;
  taxTotal += line.taxCents;
  shipTotal += line.shippingCents;
  grandTotal += line.totalCents;
  if (line.shippingCents === 0) freeShipCount += 1;
  if (line.totalCents > bestTotal) {
    bestTotal = line.totalCents;
    bestSku = line.sku;
  }
}

console.log("----------");
console.log("报价行数 " + lines.length + "，税率 " + VAT_PCT + "%");
console.log("净额合计 " + formatCents(netTotal));
console.log("税额合计 " + formatCents(taxTotal));
console.log("运费合计 " + formatCents(shipTotal));
console.log("应付合计 " + formatCents(grandTotal));
console.log("最大单行 " + bestSku + " " + formatCents(bestTotal));
console.log("免运费行数 " + freeShipCount);

let memberLines = 0;
let bulkLines = 0;
for (const line of lines) {
  if (line.discountPct >= 10) bulkLines += 1;
  if (line.discountPct >= 6) memberLines += 1;
}
console.log("大单行数 " + bulkLines + "，高折扣行数 " + memberLines);
