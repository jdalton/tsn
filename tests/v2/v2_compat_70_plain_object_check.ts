export {};
// `Object.prototype.hasOwnProperty.call(message, field)`): prototype identity checks on unknown values, null-prototype objects,
function isJsonValue(value: unknown, depth = 4): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (depth <= 0 || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.every((v) => isJsonValue(v, depth - 1));
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  return Object.values(value).every((v) => isJsonValue(v, depth - 1));
}
class Point {
  x = 1;
}
console.log(isJsonValue({ a: [1, "x", null] }), isJsonValue(new Point()), isJsonValue(Object.create(null)), isJsonValue(new Map()), isJsonValue({ d: new Date(0) }));
const raw = JSON.parse('{"__proto__":{"polluted":true},"a":1}') as Record<string, unknown>;
console.log(Object.hasOwn(raw, "__proto__"), Object.keys(raw).join(","), ({} as Record<string, unknown>).polluted, Object.getPrototypeOf(raw) === Object.prototype);
const fe = Object.fromEntries([["__proto__", 5], ["b", 2]]) as Record<string, unknown>;
console.log(Object.hasOwn(fe, "__proto__"), fe["__proto__"], JSON.stringify(fe));
const lit: Record<string, unknown> = { ["__proto__"]: 1 };
console.log(Object.hasOwn(lit, "__proto__"), Object.prototype.hasOwnProperty.call({ x: 1 }, "x"));
