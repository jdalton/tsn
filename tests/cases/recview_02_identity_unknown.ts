// A dictionary view of a struct with object-typed fields: the values read through the dictionary are the struct's own objects
// (=== holds, writes into them are shared), and a Record<string, unknown> view converts fields to dynamic values and back.
type Item = { name: string; tags: string[] };
type Box = { first: Item; second: Item };
const a: Item = { name: "a", tags: [] };
const b: Item = { name: "b", tags: ["t"] };
const box: Box = { first: a, second: b };
const byName: Record<string, Item> = box;
console.log(byName.first === a, byName["second"] === box.second);
byName.first.tags.push("pushed");
console.log(a.tags.join(","), box.first.tags.length);
byName.second = a;
console.log(box.second === a, box.second.name);
box.first = b;
console.log(byName.first === b, Object.keys(byName).join(","));

type Opts = { level: number; label: string; on: boolean };
const o: Opts = { level: 1, label: "x", on: false };
function show(r: Record<string, unknown>): string {
  return Object.keys(r).map((k) => k + ":" + String(r[k])).join(" ");
}
function setAll(r: Record<string, unknown>): void {
  r.level = 9;
  r.label = "y";
  r.extra = [1, 2];
}
o.level = 2;
console.log(show(o));
setAll(o);
console.log(o.level, o.label, o.on, show(o));
