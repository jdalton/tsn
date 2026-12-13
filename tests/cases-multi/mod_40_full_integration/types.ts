// Domain type module: defines the pure types for customer, order line, pricing line and full-order quote, shared by the service and the entry point.
import type { CouponCode } from "./constants.ts";

export interface Customer {
  id: string;
  name: string;
  member: boolean;
  coupon: CouponCode;
}

export interface OrderLine {
  sku: string;
  name: string;
  unitCents: number;
  qty: number;
}

export interface PricedLine {
  sku: string;
  name: string;
  qty: number;
  unitCents: number;
  grossCents: number;
  discountCents: number;
  netCents: number;
}

export interface OrderQuote {
  customerId: string;
  customerName: string;
  coupon: CouponCode;
  lines: PricedLine[];
  discountPct: number;
  goodsCents: number;
  discountCents: number;
  netCents: number;
  taxCents: number;
  shippingCents: number;
  totalCents: number;
}
