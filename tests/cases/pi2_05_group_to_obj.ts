// A union-typed object ({value: string} | {value: number} | ...) converted to another instance of the same generic object type (pi's schema/coerce.ts)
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
console.log(orValue(tryString(5), 5), orValue(tryNumber("x"), "x"), orValue(tryNumber("12"), "12"));
console.log(convertLiteral("5", 5), convertLiteral(1, "1"), convertLiteral(true, 1), convertLiteral(false, "no"), convertLiteral(null, 3));
// x ??= new Map() (without type arguments) used as a statement
class Memo {
  private memo: Map<object, Map<unknown, unknown>> | undefined = undefined;
  put(node: object, k: unknown, v: unknown): number {
    this.memo ??= new Map();
    let values = this.memo.get(node);
    if (values === undefined) {
      values = new Map();
      this.memo.set(node, values);
    }
    values.set(k, v);
    return this.memo.size * 10 + values.size;
  }
}
const mm = new Memo();
const n1 = {};
console.log(mm.put(n1, 1, "a"), mm.put(n1, 2, "b"), mm.put({}, 1, "c"));
// A same-named field on another type is modified: it does not affect copying a separate one here (computed by field symbol, not by name)
type Cell = { value: number; n: number };
const cell: Cell = { value: 1, n: 2 };
cell.value = 5;
console.log(cell.value, convertLiteral(2, "2"));
