// Shipping summary module: re-exports the symbols of the weight and zone modules, and composes the order's total shipping.
import type { Parcel } from "./weight.ts";
import { billableGrams, volumetricGrams } from "./weight.ts";
import type { Zone } from "./zone.ts";
import { baseRateCents, extraRateCents, remoteSurchargeCents, zoneFor } from "./zone.ts";

export type { Parcel } from "./weight.ts";
export type { Zone } from "./zone.ts";
export { billableGrams, volumetricGrams } from "./weight.ts";
export { baseRateCents, extraRateCents, remoteSurchargeCents, zoneFor } from "./zone.ts";

export const FIRST_WEIGHT_GRAMS = 1000;

export function freightCents(parcel: Parcel, city: string): number {
  const grams = billableGrams(parcel);
  const zone = zoneFor(city);
  let cents = baseRateCents(zone);
  if (grams > FIRST_WEIGHT_GRAMS) {
    const extraUnits = Math.floor((grams - FIRST_WEIGHT_GRAMS + 499) / 500);
    cents += extraUnits * extraRateCents(zone);
  }
  cents += remoteSurchargeCents(zone);
  return cents;
}

export function routeLabel(parcel: Parcel, city: string): string {
  return parcel.code + " -> " + city + "(" + zoneFor(city) + ")";
}
