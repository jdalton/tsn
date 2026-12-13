// Pricing config module: centrally exports shared constants such as tax rate, customs duty, shipping threshold, packaging fee and discount tiers.
export interface DiscountTier {
  minCents: number;
  pct: number;
}

export const VAT_PCT = 13;
export const IMPORT_DUTY_PCT = 5;
export const SHIPPING_CENTS = 800;
export const FREE_SHIPPING_CENTS = 9900;
export const GIFT_WRAP_CENTS = 450;
export const MAX_ORDER_CENTS = 500000;

export const DISCOUNT_TIERS: DiscountTier[] = [
  { minCents: 20000, pct: 2 },
  { minCents: 50000, pct: 5 },
  { minCents: 100000, pct: 8 },
];

export const CATEGORY_DUTY: Record<string, number> = {
  book: 0,
  food: 3,
  device: 5,
  luxury: 12,
};
