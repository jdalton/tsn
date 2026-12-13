// Dictionary keys are dynamic values (PropertyKey, possibly something other than string | number): strings as-is, numbers converted to strings per JS rules
type Seg = string | number;
function read(target: Record<PropertyKey, number>, key: PropertyKey): number | undefined {
  return target[key];
}
function write(target: Record<Seg, number>, key: Seg, v: number): void {
  target[key] = v;
}
const d: Record<PropertyKey, number> = { a: 1, "2": 20 };
const keys: PropertyKey[] = ["a", 2, "zz"];
for (const k of keys) console.log(String(k), read(d, k), Object.hasOwn(d, k));
write(d, 1.5, 15);
write(d, "b", 2);
console.log(JSON.stringify(d), Object.keys(d).join(","));
const deps: Record<string, unknown> = { x: ["y"], z: { q: 1 } };
const ks: unknown[] = ["x", "nope"];
for (const k of ks) console.log(Object.hasOwn(deps, k as PropertyKey));
