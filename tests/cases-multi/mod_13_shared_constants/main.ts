// Tests shared constants across files: config centrally defines the tax rate and discount tiers, pricing reads them and computes, and main aggregates the quote.
import type { OrderLine, Quote } from "./pricing.ts";
import { discountPctOf, quote, subtotalOf } from "./pricing.ts";
import { SHIPPING_CENTS, VAT_PCT } from "./config.ts";

const smallOrder: OrderLine[] = [
  { sku: "B-01", category: "book", units: 2, unitCents: 3800 },
  { sku: "F-02", category: "food", units: 3, unitCents: 1500 },
];

const deviceOrder: OrderLine[] = [
  { sku: "D-10", category: "device", units: 1, unitCents: 42800 },
  { sku: "B-11", category: "book", units: 4, unitCents: 2600 },
  { sku: "F-12", category: "food", units: 2, unitCents: 900 },
];

const luxuryOrder: OrderLine[] = [
  { sku: "L-20", category: "luxury", units: 2, unitCents: 62000 },
  { sku: "D-21", category: "device", units: 1, unitCents: 18900 },
];

const orders: OrderLine[][] = [smallOrder, deviceOrder, luxuryOrder];
const quotes: Quote[] = [];
let grandTotal = 0;

for (let i = 0; i < orders.length; i++) {
  const lines = orders[i];
  const priced = quote(lines, i === 1);
  quotes.push(priced);
  grandTotal += priced.total;
  const pct = discountPctOf(subtotalOf(lines));
  console.log(
    "订单" + (i + 1),
    "行数",
    priced.lines,
    "小计",
    priced.subtotal,
    "折扣率",
    pct,
    "折扣",
    priced.discount,
  );
  console.log(
    "  关税",
    priced.duty,
    "增值税",
    priced.tax,
    "运费",
    priced.shipping,
    "包装",
    priced.wrap,
    priced.capped ? "超限" : "正常",
  );
  console.log("  总计", priced.total);
}

console.log("税率", VAT_PCT, "默认运费", SHIPPING_CENTS, "订单数", quotes.length);
console.log("总额", grandTotal);

let discounted = 0;
for (const priced of quotes) {
  if (priced.discount > 0) discounted += 1;
}
console.log("享折扣订单", discounted, "免运费订单", quotes.length - 1);

const first = quotes[0];
console.log("首单明细", first.lines, first.subtotal, first.total);
