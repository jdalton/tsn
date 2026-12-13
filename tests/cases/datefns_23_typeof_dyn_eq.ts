// typeof a dynamic value === "…": every kind of value, both directions, === and !==, giving the same answer as comparing the string obtained from typeof first
function kind(v: unknown): string {
  if (typeof v === "number") return "number";
  if ("string" === typeof v) return "string";
  if (typeof v == "boolean") return "boolean";
  if (typeof v === "undefined") return "undefined";
  if (typeof v === "function") return "function";
  if (typeof v === "bigint") return "bigint";
  if (typeof v === "symbol") return "symbol";
  if (typeof v !== "object") return "?";
  return v === null ? "null" : "object";
}
const vals: unknown[] = [1, "a", true, undefined, null, () => 1, 10n, Symbol("s"), { a: 1 }, [1, 2], new Date(0)];
for (const v of vals) {
  const t = typeof v;
  console.log(kind(v), t, typeof v !== "number", typeof v != "object", (typeof v) === "string");
}
let calls = 0;
function next(): unknown { calls++; return calls; }
console.log(typeof next() === "number", typeof next() !== "string", calls);
