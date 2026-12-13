// Discount strategy module: default-exports a discount function computed by membership tier, and named-exports the tier cap and result structure.
export const MAX_LEVEL = 5;

export interface DiscountResult {
  level: number;
  ratePct: number;
  offCents: number;
  netCents: number;
}

export default function tierDiscount(subtotalCents: number, level: number): DiscountResult {
  const safe = level < 0 ? 0 : level > MAX_LEVEL ? MAX_LEVEL : level;
  const ratePct = safe * 2;
  const offCents = Math.floor((subtotalCents * ratePct) / 100);
  return {
    level: safe,
    ratePct,
    offCents,
    netCents: subtotalCents - offCents,
  };
}
