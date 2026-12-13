// Constants module: centrally defines the tax rate, member discount, coupon, free-shipping threshold and base shipping fee, with amounts uniformly in cents.
export const TAX_PCT = 13;
export const MEMBER_DISCOUNT_PCT = 5;
export const MAX_DISCOUNT_PCT = 20;
export const FREE_SHIPPING_CENTS = 50000;
export const BASE_SHIPPING_CENTS = 1200;

export const Coupon = {
  None: "NONE",
  Save10: "SAVE10",
  FreeShip: "FREESHIP",
} as const;

export type CouponCode = (typeof Coupon)[keyof typeof Coupon];

const COUPON_PCT: Record<CouponCode, number> = {
  NONE: 0,
  SAVE10: 10,
  FREESHIP: 0,
};

const COUPON_LABEL: Record<CouponCode, string> = {
  NONE: "无券",
  SAVE10: "满减九折",
  FREESHIP: "免运费券",
};

export function couponPct(code: CouponCode): number {
  return COUPON_PCT[code];
}

export function couponLabel(code: CouponCode): string {
  return COUPON_LABEL[code];
}

export function isFreeShippingCoupon(code: CouponCode): boolean {
  return code === Coupon.FreeShip;
}
