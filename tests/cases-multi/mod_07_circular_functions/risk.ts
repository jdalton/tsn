// Risk factor module: gives a per-mille coefficient by age and vehicle model, and calls the underwriting module's base rate for calibration (circular import).
import { baseRatePerMille } from "./underwriting.ts";

export function ageFactorBp(age: number): number {
  if (age < 25) return 135;
  if (age < 35) return 105;
  if (age < 50) return 95;
  if (age < 65) return 110;
  return 140;
}

export function vehicleFactorBp(group: number): number {
  switch (group) {
    case 1:
      return 90;
    case 2:
      return 100;
    case 3:
      return 118;
    default:
      return 135;
  }
}

export function riskFactorBp(age: number, group: number): number {
  const ageBp = ageFactorBp(age);
  const vehicleBp = vehicleFactorBp(group);
  const combined = Math.floor((ageBp * vehicleBp) / 100);
  const calibration = Math.floor(baseRatePerMille(20000000) / 24);
  return combined + calibration;
}
