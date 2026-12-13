// Tests passing a read-only small object with "more specific field types" to a place expecting "wider field types": a nullable conversion result passes between the two types.
type Converted<T> = { readonly value: T } | undefined;
interface Named { readonly name: string; readonly rank: number }
interface Loose { readonly name: unknown; readonly rank: unknown }

function tryString(value: unknown): Converted<string> {
  if (typeof value === "boolean" || typeof value === "number") return { value: String(value) };
  if (value === null) return { value: "null" };
  return undefined;
}

function tryNumber(value: unknown): Converted<number> {
  if (typeof value === "string" && value !== "") return { value: value.length };
  return undefined;
}

function orValue(result: Converted<unknown>, fallback: unknown): unknown {
  return result === undefined ? fallback : result.value;
}

function show(v: unknown): string {
  return typeof v === "string" ? "s:" + v : typeof v === "number" ? "n:" + v : "other";
}

function describe(x: Loose): string {
  return show(x.name) + "/" + show(x.rank);
}

console.log(show(orValue(tryString(true), 0)), show(orValue(tryString(42), 0)), show(orValue(tryString(null), 0)), show(orValue(tryString("x"), 7)));
console.log(show(orValue(tryNumber("hello"), "none")), show(orValue(tryNumber(""), "none")), show(orValue(tryNumber(3), false)));
const n: Named = { name: "ada", rank: 3 };
console.log(describe(n), describe({ name: 5, rank: "top" }));
