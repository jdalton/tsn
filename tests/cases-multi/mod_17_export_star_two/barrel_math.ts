// Numeric barrel: uses export * to re-export all named exports of math_ops, and also provides barrel metadata.
import { clamp, isPrime } from "./math_ops.ts";

console.log("[barrel_math] 顶层副作用：数值导出已转发");

export * from "./math_ops.ts";

export const MATH_BARREL = "math";
export const MATH_BARREL_TAG = "barrel-" + MATH_BARREL;

export function describeMathBarrel(): string {
  const sample = clamp(999, 0, 100);
  const prime = isPrime(7);
  return MATH_BARREL_TAG + " clamp=" + sample + " prime7=" + prime;
}
