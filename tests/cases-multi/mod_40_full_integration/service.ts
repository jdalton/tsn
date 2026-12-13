// Quote service module: combines order lines, membership and coupon rules into a full-order quote, and generates printable detail rows.
import type { Customer, OrderLine, OrderQuote, PricedLine } from "./types.ts";
import {
  BASE_SHIPPING_CENTS,
  FREE_SHIPPING_CENTS,
  MAX_DISCOUNT_PCT,
  MEMBER_DISCOUNT_PCT,
  TAX_PCT,
  couponLabel,
  couponPct,
  isFreeShippingCoupon,
} from "./constants.ts";
import { clampPct, formatCents, formatPct, percentOf } from "./utils.ts";

export class QuoteEngine {
  discountPctFor(customer: Customer): number {
    const base = customer.member ? MEMBER_DISCOUNT_PCT : 0;
    return clampPct(base + couponPct(customer.coupon), 0, MAX_DISCOUNT_PCT);
  }
  priceLine(line: OrderLine, discountPct: number): PricedLine {
    const gross = line.unitCents * line.qty;
    const discount = percentOf(gross, discountPct);
    return {
      sku: line.sku,
      name: line.name,
      qty: line.qty,
      unitCents: line.unitCents,
      grossCents: gross,
      discountCents: discount,
      netCents: gross - discount,
    };
  }

  quote(customer: Customer, lines: OrderLine[]): OrderQuote {
    const pct = this.discountPctFor(customer);
    const priced: PricedLine[] = [];
    let goods = 0;
    let net = 0;
    for (const line of lines) {
      const pricedLine = this.priceLine(line, pct);
      priced.push(pricedLine);
      goods += pricedLine.grossCents;
      net += pricedLine.netCents;
    }
    const tax = percentOf(net, TAX_PCT);
    const freeShip = isFreeShippingCoupon(customer.coupon);
    const shipping = priced.length > 0 && !freeShip && net < FREE_SHIPPING_CENTS ? BASE_SHIPPING_CENTS : 0;
    return {
      customerId: customer.id,
      customerName: customer.name,
      coupon: customer.coupon,
      lines: priced,
      discountPct: pct,
      goodsCents: goods,
      discountCents: goods - net,
      netCents: net,
      taxCents: tax,
      shippingCents: shipping,
      totalCents: net + tax + shipping,
    };
  }
  describeQuote(quote: OrderQuote): string[] {
    const lines: string[] = [];
    lines.push("客户 " + quote.customerName + "(" + quote.customerId + ") 折扣 " + formatPct(quote.discountPct));
    for (const line of quote.lines) {
      lines.push(
        "  " +
          line.sku +
          " " +
          line.name +
          " " +
          line.qty +
          " x " +
          formatCents(line.unitCents) +
          " = " +
          formatCents(line.grossCents) +
          " 折后 " +
          formatCents(line.netCents),
      );
    }
    lines.push("  商品合计 " + formatCents(quote.goodsCents));
    lines.push("  优惠 " + formatCents(quote.discountCents) + " (" + couponLabel(quote.coupon) + ")");
    lines.push("  净额 " + formatCents(quote.netCents) + " 税 " + formatCents(quote.taxCents));
    lines.push("  运费 " + (quote.shippingCents === 0 ? "免运费" : formatCents(quote.shippingCents)));
    lines.push("  应付 " + formatCents(quote.totalCents));
    return lines;
  }
}

export default QuoteEngine;
