// Spreading a union-group object (one struct shared by the variants) into a dictionary copies only the fields of the object's own
// variant, in the order the object's keys were created (t's literal is out of declaration order). tsn copied every field of the
// shared struct, so `{ ...w }` for the "b" variant also had x: 0 and y: "" (silently wrong), and t came out in declaration order.
type Opt = { kind: "a"; x: number; y: string } | { kind: "b"; z: boolean; note?: string };
function show(o: Opt): Record<string, unknown> {
  return { ...o };
}
function extra(o: Opt): Record<string, unknown> {
  return { first: 1, ...o, last: 2 };
}
const v: Opt = { kind: "a", x: 1, y: "s" };
const w: Opt = { kind: "b", z: true };
const u: Opt = { kind: "b", z: false, note: "n" };
const t: Opt = { x: 2, kind: "a", y: "t" };
for (const o of [v, w, u, t]) {
  console.log(JSON.stringify(show(o)), Object.keys(extra(o)).join(","));
}
