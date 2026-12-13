// Tests order checkout: product provides the catalog and tax rate, discount computes tiers and coupons, service aggregates, and main checks out and prints.
import type { OrderItem } from "./types.ts";
import { settleOrder } from "./service.ts";
import { catalogSize } from "./product.ts";

interface BatchOrder {
  id: string;
  coupon: string;
  items: OrderItem[];
}

const batch: BatchOrder[] = [
  {
    id: "O-1",
    coupon: "SAVE1000",
    items: [
      { productId: "P-100", qty: 2 },
      { productId: "P-400", qty: 3 },
    ],
  },
  {
    id: "O-2",
    coupon: "",
    items: [
      { productId: "P-500", qty: 1 },
    ],
  },
  {
    id: "O-3",
    coupon: "SAVE2500",
    items: [
      { productId: "P-300", qty: 1 },
      { productId: "P-600", qty: 2 },
      { productId: "P-999", qty: 1 },
      { productId: "P-200", qty: 0 },
    ],
  },
];

let grandSubtotal = 0;
let grandDiscount = 0;
let grandTax = 0;
let grandTotal = 0;
let grandMissing = 0;
let lineCount = 0;

for (const order of batch) {
  const result = settleOrder(order.id, order.items, order.coupon);
  console.log("订单 " + result.orderId + " 券[" + order.coupon + "] " + result.planNote);
  for (const line of result.lines) {
    console.log(
      "  " + line.name + " x" + line.qty + " 单价" + line.unitCents +
        " 小计" + line.subtotalCents + " 减" + line.discountCents +
        " 税" + line.taxCents + " 应付" + line.totalCents + " (" + line.note + ")",
    );
    lineCount += 1;
  }
  console.log(
    "  合计 小计" + result.subtotalCents + " 优惠" + result.discountCents +
      " 税" + result.taxCents + " 应付" + result.totalCents +
      " 缺行" + result.missing,
  );
  grandSubtotal += result.subtotalCents;
  grandDiscount += result.discountCents;
  grandTax += result.taxCents;
  grandTotal += result.totalCents;
  grandMissing += result.missing;
}

console.log("==== 批次合计 ====");
console.log("订单 " + batch.length + " 明细 " + lineCount + " 缺行 " + grandMissing);
console.log("商品目录 " + catalogSize() + " 种");
console.log(
  "小计 " + grandSubtotal + " 优惠 " + grandDiscount +
    " 税 " + grandTax + " 应付 " + grandTotal,
);
console.log("交叉校验 " + (grandSubtotal - grandDiscount + grandTax === grandTotal));
console.log(
  "平均每单 " + Math.floor(grandTotal / batch.length) +
    " 平均每行 " + Math.floor(grandTotal / lineCount),
);
console.log("优惠率 " + Math.floor((grandDiscount * 1000) / grandSubtotal) / 10 + "%");
console.log("含税比例 " + Math.floor((grandTax * 1000) / grandTotal) / 10 + "%");
