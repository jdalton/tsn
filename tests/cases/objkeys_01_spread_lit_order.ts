// Object.entries / keys / for-in over an object literal with a spread: keys follow the literal as written
// (the checker lists the spread's properties first; pi-schema's obj() enumerating its properties)
class Optional { schema: { type: string }; constructor(s: { type: string }) { this.schema = s; } }
type Properties = { readonly [name: string]: { type: string } | Optional };
function obj<const P extends Properties>(properties: P): string[] {
  const out: string[] = [];
  for (const [name, property] of Object.entries(properties)) {
    out.push(property instanceof Optional ? name + "?" : name + ":" + property.type);
  }
  return out;
}
const num = () => ({ type: "number" });
const Rates = { input: num(), output: num(), cacheRead: num(), cacheWrite: num() };
console.log(obj(Rates).join(","));
console.log(obj({ inputTokensAbove: num(), ...Rates }).join(","));
console.log(obj({ ...Rates, imageOutput: new Optional(num()), tiers: new Optional(num()) }).join(","));
console.log(obj({ 2: num(), b: num(), 1: num() }).join(","));
const Tier = { first: num(), ...Rates, last: num() };
console.log(obj({ head: num(), ...Tier }).join(","));
const o = { z: 1, ...{ y: 2, x: 3 }, w: 4 };
console.log(Object.keys(o).join(","), Object.values(o).join(","));
const keys: string[] = [];
for (const k in o) keys.push(k);
console.log(keys.join(","), JSON.stringify(o));
