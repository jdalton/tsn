// Default-export re-export barrel: renames foo's default to TierDiscount, while re-exporting bar's default as-is.
export type { DiscountResult } from "./foo.ts";
export { default as TierDiscount } from "./foo.ts";
export { default } from "./bar.ts";
export { MAX_LEVEL } from "./foo.ts";
export { invoiceNo, POINTS_PER_YUAN } from "./bar.ts";

export const BARREL_VERSION = 2;
export const BARREL_NAME = "discount";
export const BARREL_TAG = BARREL_NAME + "-v" + BARREL_VERSION;
export const BARREL_KIND = "default-forward";

export function barrelTitle(): string {
  return BARREL_TAG;
}
