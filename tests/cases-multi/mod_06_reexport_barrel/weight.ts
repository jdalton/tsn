// Parcel weight module: computes volumetric weight from dimensions, and rounds the chargeable weight up to 100 grams.
export interface Parcel {
  code: string;
  actualGrams: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}

export const BILLING_STEP_GRAMS = 100;

export function volumetricGrams(parcel: Parcel): number {
  const volume = parcel.lengthCm * parcel.widthCm * parcel.heightCm;
  const grams = Math.floor(volume / 6);
  if (grams < 1) return 1;
  return grams;
}

export function billableGrams(parcel: Parcel): number {
  const volumetric = volumetricGrams(parcel);
  const heavier = parcel.actualGrams > volumetric ? parcel.actualGrams : volumetric;
  return Math.floor((heavier + BILLING_STEP_GRAMS - 1) / BILLING_STEP_GRAMS) * BILLING_STEP_GRAMS;
}
