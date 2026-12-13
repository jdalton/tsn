// Tests default renames and re-exports through the barrel: TierDiscount comes from foo's default export and Invoice from bar's default export.
import Invoice, {
  barrelTitle,
  invoiceNo,
  MAX_LEVEL,
  POINTS_PER_YUAN,
  TierDiscount,
} from "./barrel.ts";

console.log("barrel", barrelTitle());

interface Order {
  seq: number;
  subtotal: number;
  level: number;
}

const orders: Order[] = [
  { seq: 7, subtotal: 12800, level: 1 },
  { seq: 12, subtotal: 45600, level: 3 },
  { seq: 31, subtotal: 9900, level: 0 },
  { seq: 45, subtotal: 250000, level: 6 },
];

let grossTotal = 0;
let netTotal = 0;
let pointsTotal = 0;

for (const order of orders) {
  const discount = TierDiscount(order.subtotal, order.level);
  const invoice = new Invoice(invoiceNo(order.seq), order.subtotal);
  invoice.apply(discount.netCents);
  grossTotal += order.subtotal;
  netTotal += invoice.netCents;
  pointsTotal += invoice.points();
  console.log(invoice.summary(), "折扣率", discount.ratePct + "%", "减免", discount.offCents);
  console.log("  ", discount.level, "级会员", "实付", discount.netCents);
}

console.log("订单数", orders.length, "原价合计", grossTotal, "应付合计", netTotal);
console.log("节省", grossTotal - netTotal, "积分合计", pointsTotal);
console.log("等级上限", MAX_LEVEL, "积分率", POINTS_PER_YUAN);

const capped = TierDiscount(10000, 99);
console.log("超限等级归一到", capped.level, "费率", capped.ratePct, "减免", capped.offCents);
const negative = TierDiscount(5000, -3);
console.log("负数等级归一到", negative.level, "应付", negative.netCents);
