// Test includes / indexOf / lastIndexOf on arrays with an uncertain element type, and checks like Number.isFinite encountering bigint.
const values: unknown[] = [1, "a", null, true, NaN, "a", undefined, 2n];
console.log(values.includes("a"), values.includes(2), values.includes(null), values.includes(NaN), values.includes(undefined), values.includes(2n));
console.log(values.indexOf("a"), values.lastIndexOf("a"), values.indexOf(NaN), values.indexOf(true), values.indexOf("missing"), values.indexOf("a", 2), values.lastIndexOf("a", 4));
const shared = { id: 1 };
const things: unknown[] = [shared, { id: 1 }, [1], "x"];
console.log(things.includes(shared), things.includes({ id: 1 }), things.indexOf(shared), things.includes("x"));
type Lit = string | number | boolean | null;
function oneOf(allowed: Lit[], v: Lit): boolean {
  return allowed.includes(v);
}
console.log(oneOf(["a", 1, null], 1), oneOf(["a", 1, null], "1"), oneOf(["a", 1, null], null), oneOf([], false));
function finite(v: unknown): string {
  return [Number.isFinite(v), Number.isInteger(v), Number.isNaN(v), Number.isSafeInteger(v)].join("");
}
console.log(finite(10n), finite(10), finite(1.5), finite("10"), Number.isFinite(5n), Number.isInteger(5n));
