// Underwriting module: provides the base rate and premium trial computation, calling the risk module's factor function when computing (the two modules import each other circularly).
import { riskFactorBp } from "./risk.ts";

export const MIN_PREMIUM_CENTS = 120000;
export const ADMIN_FEE_CENTS = 3000;

export function baseRatePerMille(coverageCents: number): number {
  if (coverageCents >= 50000000) return 42;
  if (coverageCents >= 20000000) return 48;
  if (coverageCents >= 10000000) return 55;
  return 62;
}

export function premiumCents(coverageCents: number, age: number, group: number): number {
  const rate = baseRatePerMille(coverageCents);
  const factorBp = riskFactorBp(age, group);
  const base = Math.floor((coverageCents * rate) / 1000);
  const adjusted = Math.floor((base * factorBp) / 100);
  const total = adjusted + ADMIN_FEE_CENTS;
  if (total < MIN_PREMIUM_CENTS) return MIN_PREMIUM_CENTS;
  return total;
}
