// Tests cross-file integrated business: types/constants/utilities/services are re-exported through the barrel, and main uses named and default aliases to run through ordering, discount, shipping and totals.
import type { Customer, OrderLine, OrderQuote } from "./index.ts";
import {
  Coupon,
  FREE_SHIPPING_CENTS,
  PricingEngine,
  QuoteEngine,
  TAX_PCT,
  formatCents,
} from "./index.ts";

function line(sku: string, name: string, unitCents: number, qty: number): OrderLine {
  return { sku, name, unitCents, qty };
}

const customers: Customer[] = [
  { id: "C01", name: "阿青", member: true, coupon: Coupon.Save10 },
  { id: "C02", name: "小白", member: false, coupon: Coupon.None },
  { id: "C03", name: "老周", member: false, coupon: Coupon.FreeShip },
  { id: "C04", name: "米粒", member: true, coupon: Coupon.None },
];

const orders: OrderLine[][] = [
  [line("P100", "机械键盘", 29900, 2), line("P200", "鼠标垫", 4900, 1)],
  [line("P300", "数据线", 1900, 2)],
  [line("P400", "台灯", 8900, 1)],
  [line("P500", "显示器", 129900, 1), line("P600", "支架", 15900, 2)],
];

console.log("=== 电商下单集成 ===");
console.log("税率 " + TAX_PCT + "% 免运费门槛 " + formatCents(FREE_SHIPPING_CENTS));

const namedEngine = new QuoteEngine();
const defaultEngine = new PricingEngine();
const quotes: OrderQuote[] = [];

for (let i = 0; i < orders.length; i++) {
  const customer = customers[i];
  const engine = i % 2 === 0 ? namedEngine : defaultEngine;
  const quote = engine.quote(customer, orders[i]);
  quotes.push(quote);
  console.log("-- 订单 " + (i + 1) + " --");
  for (const row of engine.describeQuote(quote)) {
    console.log(row);
  }
}

console.log("----------");
let grandTotal = 0;
let goodsTotal = 0;
let discountTotal = 0;
let taxTotal = 0;
let shippingTotal = 0;
let bestIndex = 0;
let bestTotal = -1;
for (let i = 0; i < quotes.length; i++) {
  const quote = quotes[i];
  grandTotal += quote.totalCents;
  goodsTotal += quote.goodsCents;
  discountTotal += quote.discountCents;
  taxTotal += quote.taxCents;
  shippingTotal += quote.shippingCents;
  if (quote.totalCents > bestTotal) {
    bestTotal = quote.totalCents;
    bestIndex = i;
  }
}
console.log("订单数 " + quotes.length);
console.log("商品合计 " + formatCents(goodsTotal));
console.log("优惠合计 " + formatCents(discountTotal));
console.log("税额合计 " + formatCents(taxTotal));
console.log("运费合计 " + formatCents(shippingTotal));
console.log("应付总计 " + formatCents(grandTotal));
console.log("最大订单 " + quotes[bestIndex].customerName + " " + formatCents(bestTotal));

let freeShipping = 0;
let discounted = 0;
for (const quote of quotes) {
  if (quote.shippingCents === 0) freeShipping += 1;
  if (quote.discountCents > 0) discounted += 1;
}
console.log("免运费订单 " + freeShipping + " 有优惠订单 " + discounted);

const emptyQuote = namedEngine.quote(customers[0], []);
console.log("空订单 应付 " + formatCents(emptyQuote.totalCents) + " 行数 " + emptyQuote.lines.length);
console.log("优惠券标签 " + Coupon.Save10 + " 会员折扣 " + formatCents(discountTotal) + " 已累计");
