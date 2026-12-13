// A union-typed object ({value: string} | {value: number} | ...) used as {value: unknown}, while the value of a same-shaped object was modified elsewhere:
// Cannot copy a separate one; {value: unknown} is merged into that union's group, sharing one struct
type Converted<T> = { readonly value: T } | undefined;
function orValue(result: Converted<unknown>, value: unknown): unknown {
  return result === undefined ? value : result.value;
}
function tryString(value: unknown): Converted<string> {
  if (typeof value === "number" || typeof value === "boolean") return { value: String(value) };
  if (value === null) return { value: "null" };
  if (typeof value === "string") return { value };
  return undefined;
}
function tryNumber(value: unknown): Converted<number> {
  if (typeof value === "boolean") return { value: value ? 1 : 0 };
  if (typeof value === "number") return { value };
  if (typeof value !== "string") return undefined;
  const n = +value;
  return Number.isFinite(n) ? { value: n } : undefined;
}
function tryBoolean(value: unknown): Converted<boolean> {
  if (value === "true" || value === 1) return { value: true };
  if (value === "false" || value === 0) return { value: false };
  return typeof value === "boolean" ? { value } : undefined;
}
function convertLiteral(literal: unknown, value: unknown): unknown {
  if (literal === value) return value;
  const result =
    typeof literal === "string" ? tryString(value) : typeof literal === "number" ? tryNumber(value) : typeof literal === "boolean" ? tryBoolean(value) : undefined;
  return result !== undefined && result.value === literal ? result.value : value;
}
type Cell = { value: number };
const cell: Cell = { value: 1 };
cell.value = 5;
const asConv: Converted<number> = cell;
cell.value = 6;
console.log(orValue(asConv, 0), orValue(tryNumber(true), 0), convertLiteral(2, "2"), convertLiteral("a", "b"));
