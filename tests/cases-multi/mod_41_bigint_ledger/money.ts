// Amounts are stored in "cents" with bigint and passed across modules.
export const SCALE = 100n;
export const LIMIT = 2n ** 64n;
export interface Entry {
  who: string;
  cents: bigint;
}
export function parseAmount(text: string): bigint {
  const parts = text.split(".");
  const whole = BigInt(parts[0]);
  const frac = parts.length > 1 ? BigInt(parts[1].padEnd(2, "0").slice(0, 2)) : 0n;
  return whole * SCALE + (whole < 0n ? -frac : frac);
}
export function format(cents: bigint): string {
  const sign = cents < 0n ? "-" : "";
  const abs = cents < 0n ? -cents : cents;
  return `${sign}${abs / SCALE}.${(abs % SCALE).toString().padStart(2, "0")}`;
}
export let total = 0n;
export function add(e: Entry): void {
  total += e.cents;
}
