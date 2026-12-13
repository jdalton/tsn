// Tests a union where several objects have a same-named field of different types: obtain one kind by a condition, then read that field uniformly.
type Converted<T> = { readonly value: T } | undefined;

function tryString(v: unknown): Converted<string> {
  return typeof v === "number" || typeof v === "boolean" ? { value: String(v) } : undefined;
}
function tryNumber(v: unknown): Converted<number> {
  return typeof v === "string" && v.length > 0 ? { value: v.length } : undefined;
}
function tryBoolean(v: unknown): Converted<boolean> {
  return v === "true" ? { value: true } : v === "false" ? { value: false } : undefined;
}

function convertLiteral(literal: unknown, value: unknown): unknown {
  if (literal === value) return value;
  const result =
    typeof literal === "string" ? tryString(value) : typeof literal === "number" ? tryNumber(value) : typeof literal === "boolean" ? tryBoolean(value) : undefined;
  return result !== undefined && result.value === literal ? result.value : value;
}

function show(v: unknown): string {
  return typeof v + ":" + String(v);
}

type Cell = { kind: "n"; value: number } | { kind: "s"; value: string } | { kind: "b"; value: boolean };
function render(c: Cell): string {
  switch (c.kind) {
    case "n": return "#" + (c.value + 1);
    case "s": return '"' + c.value + '"';
    case "b": return c.value ? "yes" : "no";
  }
}

console.log(show(convertLiteral("5", 5)), show(convertLiteral("5", 6)), show(convertLiteral(3, "abc")), show(convertLiteral(3, "ab")));
console.log(show(convertLiteral(true, "true")), show(convertLiteral(false, "true")), show(convertLiteral(null, 1)), show(convertLiteral("x", "x")));
const cells: Cell[] = [{ kind: "n", value: 41 }, { kind: "s", value: "hi" }, { kind: "b", value: false }];
let out = "";
for (const c of cells) out += render(c) + " ";
console.log(out.trim());
