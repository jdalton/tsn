// Order checkout module: computes the subtotal, tier discount, coupon deduction and tax line by line, then aggregates the total payable for the order.
import type { Product } from "./product.ts";
import { findProduct } from "./product.ts";
import type { DiscountPlan } from "./discount.ts";
import { planFor } from "./discount.ts";
import type { OrderItem, OrderResult, SettledLine } from "./types.ts";

interface ValidItem {
  product: Product;
  qty: number;
}

export function settleOrder(
  orderId: string,
  items: OrderItem[],
  coupon: string,
): OrderResult {
  const valid: ValidItem[] = [];
  let missing = 0;
  for (const item of items) {
    const product = findProduct(item.productId);
    if (product === undefined || item.qty <= 0) {
      missing += 1;
      continue;
    }
    valid.push({ product: product, qty: item.qty });
  }

  let subtotal = 0;
  for (const entry of valid) {
    subtotal += entry.product.priceCents * entry.qty;
  }
  const plan: DiscountPlan = planFor(subtotal, coupon);
  let couponLeft = plan.couponCents;
  const lines: SettledLine[] = [];
  let discountTotal = 0;
  let taxTotal = 0;

  for (const entry of valid) {
    const lineSubtotal = entry.product.priceCents * entry.qty;
    const rateDiscount = Math.floor((lineSubtotal * plan.rateBp) / 10000);
    let discount = rateDiscount;
    let note = plan.rateBp > 0 ? "档位" + plan.rateBp / 100 + "%" : "无档位";
    if (couponLeft > 0) {
      let room = lineSubtotal - discount;
      if (room < 0) room = 0;
      const use = couponLeft < room ? couponLeft : room;
      discount += use;
      couponLeft -= use;
      note += " 券减" + use;
    }
    const taxable = lineSubtotal - discount;
    const tax = Math.round((taxable * entry.product.taxBp) / 10000);
    lines.push({
      name: entry.product.name,
      qty: entry.qty,
      unitCents: entry.product.priceCents,
      subtotalCents: lineSubtotal,
      discountCents: discount,
      taxCents: tax,
      totalCents: taxable + tax,
      note: note,
    });
    discountTotal += discount;
    taxTotal += tax;
  }

  return {
    orderId: orderId,
    lines: lines,
    subtotalCents: subtotal,
    discountCents: discountTotal,
    taxCents: taxTotal,
    totalCents: subtotal - discountTotal + taxTotal,
    missing: missing,
    planNote: plan.note,
  };
}
