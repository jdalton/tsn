// superstruct's mask(): a record whose declared (not optional) property holds undefined, passed as unknown, spread into a
// dictionary and enumerated. In Node a declared property is a key even when its value is undefined.
function isObj(x: unknown): x is { [key: string]: any } {
  return typeof x === "object" && x != null;
}
function spread(value: unknown): { [key: string]: any } | undefined {
  if (!isObj(value)) return undefined;
  const c: { [key: string]: any } = { ...value };
  return c;
}
for (let i = 0; i < 3; i++) {
  const rec = { id: i, address: i % 3 === 0 ? { city: "C" + i } : undefined, kind: "a" };
  const u: unknown = rec;
  console.log(isObj(u) ? Object.keys(u).length : -1, "address" in (u as object));
  const s = spread(rec)!;
  console.log(Object.keys(s).length, "address" in s, JSON.stringify(Object.keys(s)), JSON.stringify(s));
  for (const k in s) console.log(" key", k, s[k] === undefined);
}
// an optional property that is never assigned undefined: absent when not given
type Opt = { id: number; note?: string };
const opts: Opt[] = [{ id: 1 }, { id: 2, note: "n" }];
for (const o of opts) {
  const u: unknown = o;
  console.log(isObj(u) ? JSON.stringify(Object.keys(u)) : "-", JSON.stringify(spread(u)));
}
