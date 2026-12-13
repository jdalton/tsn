// Test several operations on values of uncertain type: for-in iteration, spreading a fixed-field object into a dictionary, and checks like Number.isFinite taking any value.
interface Bounds { min?: number; max?: number; label?: string }
type Bag = { [key: string]: unknown };

function keysOf(v: unknown): string {
  let out = "";
  for (const k in v as object) out += k + ";";
  return out === "" ? "(none)" : out;
}

function withType(kind: string, options: Bounds = {}): Bag {
  return { type: kind, ...options };
}

function merge(base: Bag, extra: unknown): Bag {
  return { ...base, ...(extra as object), merged: true };
}

function numeric(v: unknown): string {
  return [Number.isFinite(v), Number.isInteger(v), Number.isNaN(v), Number.isSafeInteger(v)].join(",");
}

console.log(keysOf({ a: 1, b: "x", 10: true, 2: null }), keysOf(5), keysOf(true), keysOf(null), keysOf({}));
const s1 = withType("string", { min: 1, label: "name" });
const s2 = withType("number");
const s3 = withType("integer", { max: 9 });
console.log(keysOf(s1), s1["min"], s1["label"], "|", keysOf(s2), "|", keysOf(s3), s3["max"], s3["min"] === undefined);
const m = merge(s1, { min: 7, extra: "e" });
console.log(keysOf(m), m["min"], m["type"], m["extra"], m["merged"]);
console.log(keysOf(merge({}, 12)), keysOf(merge({ z: 1 }, null)));
console.log(numeric(1.5), numeric(42), numeric("42"), numeric(NaN), numeric(Infinity), numeric(null), numeric(2 ** 53), numeric(undefined));
const maybe: number | undefined = [1, 2].length > 5 ? 3 : undefined;
console.log(Number.isFinite(maybe), Number.isInteger(7), Number.isNaN(0 / 0));
