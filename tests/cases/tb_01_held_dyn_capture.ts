// A variable holding `const r = v as Record<...>` (where v is a dynamic value) still stores a dynamic value; when captured by an arrow function it is also stored as a dynamic value in the environment.
function keysOf(v: unknown): string {
  if (typeof v === "object" && v !== null && !Array.isArray(v)) {
    const r = v as Record<string, unknown>;
    return Object.keys(r).map((k) => k + "=" + String(r[k])).join(",");
  }
  return "-";
}
console.log(keysOf(JSON.parse('{"a":1,"b":"x","c":true}')));
console.log(keysOf(3));
