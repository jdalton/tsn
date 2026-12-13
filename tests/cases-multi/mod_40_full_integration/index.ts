// Aggregate export module (barrel): groups and re-exports types, constants, utilities and services; main imports only from this file.
export type { Customer, OrderLine, PricedLine, OrderQuote } from "./types.ts";

export {
  BASE_SHIPPING_CENTS,
  Coupon,
  FREE_SHIPPING_CENTS,
  MAX_DISCOUNT_PCT,
  MEMBER_DISCOUNT_PCT,
  TAX_PCT,
  couponLabel,
  couponPct,
  isFreeShippingCoupon,
} from "./constants.ts";
export type { CouponCode } from "./constants.ts";

export { clampPct, formatCents, formatPct, pad2, percentOf, sumCents } from "./utils.ts";

export { QuoteEngine } from "./service.ts";
export { default as PricingEngine } from "./service.ts";
