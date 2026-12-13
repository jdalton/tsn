// Quote tool module: amounts use integer math in "cents" throughout; exports the tax rate, shipping threshold and formatting functions.
export const VAT_PCT = 13;
export const FREE_SHIPPING_CENTS = 50000;
export const BASE_SHIPPING_CENTS = 1500;

export function pad2(value: number): string {
  if (value < 10) return "0" + value;
  return "" + value;
}

export function formatCents(cents: number): string {
  const negative = cents < 0;
  const abs = negative ? -cents : cents;
  const yuan = Math.floor(abs / 100);
  const fen = abs % 100;
  return (negative ? "-" : "") + yuan + "." + pad2(fen);
}

export function clamp(value: number, low: number, high: number): number {
  if (value < low) return low;
  if (value > high) return high;
  return value;
}

export function percentOf(cents: number, pct: number): number {
  return Math.floor((cents * pct) / 100);
}

export function shippingFor(goodsCents: number): number {
  if (goodsCents >= FREE_SHIPPING_CENTS) return 0;
  return BASE_SHIPPING_CENTS;
}

export function discountPctFor(qty: number, member: boolean): number {
  let pct = 0;
  if (qty >= 100) pct = 12;
  else if (qty >= 50) pct = 8;
  else if (qty >= 20) pct = 4;
  if (member) pct += 2;
  return clamp(pct, 0, 15);
}
