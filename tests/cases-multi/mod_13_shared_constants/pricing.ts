// Quote computation module: reads the config constants and converts order lines into discount, customs duty, VAT, shipping and total.
import {
  CATEGORY_DUTY,
  DISCOUNT_TIERS,
  FREE_SHIPPING_CENTS,
  GIFT_WRAP_CENTS,
  IMPORT_DUTY_PCT,
  MAX_ORDER_CENTS,
  SHIPPING_CENTS,
  VAT_PCT,
} from "./config.ts";

export interface OrderLine {
  sku: string;
  category: string;
  units: number;
  unitCents: number;
}

export interface Quote {
  lines: number;
  subtotal: number;
  discount: number;
  duty: number;
  tax: number;
  shipping: number;
  wrap: number;
  total: number;
  capped: boolean;
}

export function subtotalOf(lines: OrderLine[]): number {
  let subtotal = 0;
  for (const line of lines) {
    subtotal += line.units * line.unitCents;
  }
  return subtotal;
}

export function discountPctOf(subtotal: number): number {
  let pct = 0;
  for (const tier of DISCOUNT_TIERS) {
    if (subtotal >= tier.minCents) pct = tier.pct;
  }
  return pct;
}

export function dutyOf(lines: OrderLine[]): number {
  let duty = 0;
  for (const line of lines) {
    const pct = CATEGORY_DUTY[line.category] ?? IMPORT_DUTY_PCT;
    duty += Math.floor((line.units * line.unitCents * pct) / 100);
  }
  return duty;
}

export function quote(lines: OrderLine[], giftWrap: boolean): Quote {
  const subtotal = subtotalOf(lines);
  const pct = discountPctOf(subtotal);
  const discount = Math.floor((subtotal * pct) / 100);
  const duty = dutyOf(lines);
  const tax = Math.floor(((subtotal - discount + duty) * VAT_PCT) / 100);
  const shipping = subtotal - discount >= FREE_SHIPPING_CENTS ? 0 : SHIPPING_CENTS;
  const wrap = giftWrap ? GIFT_WRAP_CENTS : 0;
  return {
    lines: lines.length,
    subtotal,
    discount,
    duty,
    tax,
    shipping,
    wrap,
    total: subtotal - discount + duty + tax + shipping + wrap,
    capped: subtotal > MAX_ORDER_CENTS,
  };
}
