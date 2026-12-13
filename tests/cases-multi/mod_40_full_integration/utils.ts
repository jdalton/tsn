// Amount utility module: does integer arithmetic in cents, providing percentages, sums, clamping and fixed two-decimal formatting.
export function percentOf(cents: number, pct: number): number {
  return Math.floor((cents * pct) / 100);
}

export function clampPct(pct: number, low: number, high: number): number {
  if (pct < low) return low;
  if (pct > high) return high;
  return pct;
}

export function sumCents(values: number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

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

export function formatPct(pct: number): string {
  return pct + "%";
}
