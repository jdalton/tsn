// Material conversion module: converts square millimeters into square-meter text, and derives the piece count, box count and amount from the area.
import { ceilDiv, percentExtra } from "./math.ts";

export const TILE_WASTE_PCT = 8;
export const TILES_PER_BOX = 12;
export const BOX_PRICE_CENTS = 8900;

export function mm2ToM2Text(areaMm2: number): string {
  const hundredths = Math.floor(areaMm2 / 10000);
  const whole = Math.floor(hundredths / 100);
  const frac = hundredths % 100;
  const fracText = frac < 10 ? "0" + frac : "" + frac;
  return whole + "." + fracText;
}

export function tilesForRoom(areaMm2: number, tileAreaMm2: number): number {
  if (tileAreaMm2 <= 0) return 0;
  const withWaste = areaMm2 + percentExtra(areaMm2, TILE_WASTE_PCT);
  return ceilDiv(withWaste, tileAreaMm2);
}

export function boxesForTiles(tiles: number): number {
  return ceilDiv(tiles, TILES_PER_BOX);
}

export function costForBoxes(boxes: number): number {
  return boxes * BOX_PRICE_CENTS;
}
