// Integer geometry module: provides pure functions such as area, perimeter, ceiling and proportional addition for tiling prep.
export const MIN_TILE_MM = 50;

export function rectArea(widthMm: number, heightMm: number): number {
  return widthMm * heightMm;
}

export function rectPerimeter(widthMm: number, heightMm: number): number {
  return (widthMm + heightMm) * 2;
}

export function ceilDiv(total: number, unit: number): number {
  if (unit <= 0) return 0;
  return Math.floor((total + unit - 1) / unit);
}

export function roundUpTo(value: number, step: number): number {
  return ceilDiv(value, step) * step;
}

export function percentExtra(base: number, pct: number): number {
  return ceilDiv(base * pct, 100);
}

export function fitsMinTile(widthMm: number, heightMm: number): boolean {
  return widthMm >= MIN_TILE_MM && heightMm >= MIN_TILE_MM;
}
