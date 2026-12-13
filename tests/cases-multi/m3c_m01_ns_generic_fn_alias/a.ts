const TABLE: Record<string, Record<string, string>> = { x: { m1: "one" }, y: { m2: "two" } };
export function getThing<TP extends string, TK extends string>(p: TP, k: TK): string {
  const t = TABLE[p];
  return t !== undefined && k in t ? t[k] : "none";
}
export function getAll<TP extends string>(p: TP): string[] { return Object.values(TABLE[p]); }
export function plain(): string[] { return Object.keys(TABLE); }
export const thing = getThing;
export const all = getAll;
export const keys = plain;
