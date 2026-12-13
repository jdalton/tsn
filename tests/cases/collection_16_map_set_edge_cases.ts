// Test Map/Set edge cases: NaN and positive/negative zero as keys, object/array/class-instance keys, add/delete/clear during iteration, ordering after many deletions and insertions, and construction from another collection.
interface P { x: number; y: number }
interface Acc { id: number; bal: number }
class Node1 { name: string; constructor(name: string) { this.name = name; } }
const m = new Map<number, string>();
m.set(NaN, "nan").set(0, "zero").set(-0, "negzero").set(1.5, "x");
console.log(m.size, m.get(NaN), m.get(0), m.get(-0), m.has(1.5), m.get(2));
for (const [k, v] of m) console.log("e", k, v);
const init = new Map<string, number>([["a", 1], ["b", 2], ["a", 3]]);
console.log(init.size, init.get("a"), init.get("b"));
const copy = new Map(init);
copy.set("c", 9); init.delete("a");
console.log(copy.size, init.size, copy.get("a"));
const accs = new Map<string, Acc>();
function open(id: number): Acc { const a: Acc = { id: id, bal: id * 10 }; accs.set("acc" + id, a); return a; }
for (let i = 0; i < 300; i++) open(i);
let tot = 0;
accs.forEach((a) => { tot += a.bal; });
console.log("tot", tot, accs.size);
const a7 = accs.get("acc7");
if (a7 !== undefined) { a7.bal += 1; }
console.log(accs.get("acc7")?.bal, accs.get("zzz")?.bal);
const pts = new Map<string, P>();
pts.set("o", { x: 0, y: 0 }); pts.set("p", { x: 3, y: 4 });
for (const [name, p] of pts) console.log(name, p.x + p.y);
const pp = pts.get("p");
console.log(pp === undefined ? -1 : pp.x);
const flags = new Map<string, boolean>();
flags.set("a", true); flags.set("b", false);
console.log(flags.get("a"), flags.get("b"), flags.get("c"));
const lists = new Map<string, number[]>();
for (let i = 0; i < 20; i++) { const k = "k" + (i % 3); const l = lists.get(k); if (l === undefined) lists.set(k, [i]); else l.push(i); }
lists.forEach((l, k) => console.log(k, l.join(",")));
const byNode = new Map<Node1, number>();
const n1 = new Node1("a"), n2 = new Node1("a");
byNode.set(n1, 1); byNode.set(n2, 2); byNode.set(n1, 3);
console.log(byNode.size, byNode.get(n1), byNode.get(n2), byNode.has(new Node1("a")));
const byArr = new Map<number[], string>();
const arr1 = [1, 2], arr2 = [1, 2];
byArr.set(arr1, "one"); byArr.set(arr2, "two");
console.log(byArr.get(arr1), byArr.get(arr2), byArr.size);
// Modify during iteration
const live = new Map<number, number>();
for (let i = 0; i < 10; i++) live.set(i, i * i);
let seen: number[] = [];
for (const [k, v] of live) {
  seen.push(k);
  if (k === 2) { live.delete(3); live.delete(2); }
  if (k === 5) { live.set(100, 1); live.set(3, 33); }
  if (k === 100) { live.set(200, 2); }
}
console.log(seen.join(","), live.size);
seen = [];
for (const k of live.keys()) {
  seen.push(k);
  if (k === 4) { live.clear(); live.set(7, 7); live.set(8, 8); }
}
console.log(seen.join(","), live.size);
// Many deletions and insertions
const churn = new Map<number, number>();
for (let r = 0; r < 2000; r++) { churn.set(r, r); if (r >= 5) churn.delete(r - 5); }
console.log(churn.size, Array.from(churn.keys()).join(","), [...churn.values()].join(","));
for (let r = 0; r < 500; r++) { churn.set(1, r); churn.delete(1); }
console.log(churn.size, churn.has(1));
// Many deletions and insertions during iteration (not compacted while iteration is in progress)
let steps = 0;
for (const k of churn.keys()) {
  steps++;
  if (steps < 200) { churn.delete(k); churn.set(k + 10000, steps); }
}
console.log(steps, churn.size);
function firstBig(mm: Map<string, number>, lim: number): string {
  for (const [k, v] of mm) { if (v > lim) return k; }
  return "none";
}
console.log(firstBig(init, 1), firstBig(init, 100), firstBig(copy, 2));
for (let i = 0; i < 50; i++) { firstBig(copy, 2); copy.delete("q" + i); copy.set("q" + (i + 1), 0); }
console.log(copy.size, [...copy.keys()].join(","));
const s = new Set<number>([3, 1, 3, NaN, NaN, 0, -0]);
console.log(s.size, [...s].join(","), s.has(NaN), s.has(-0));
const s2 = new Set(s); s2.add(42).add(43); s2.delete(3);
console.log(Array.from(s2).join(","), s.size);
const s3 = new Set(init.keys()); const s4 = new Set(init.values());
console.log([...s3].join(","), [...s4].join(","));
s2.forEach((v, v2) => { if (v !== v2 && !(v !== v)) console.log("bad"); });
let cnt = 0; s2.forEach(() => { cnt++; }); console.log(cnt);
for (const [a, b] of s2.entries()) { if (a === 42) console.log("ent", a, b); }
for (const v of s2.values()) { if (v > 42) break; cnt++; }
console.log(cnt);
const objs = new Set<Acc>();
const first = open(1000);
objs.add(first); objs.add(first); objs.add({ id: 1000, bal: 10000 });
console.log(objs.size, objs.has(first));
for (const o of objs) console.log(o.id, o.bal);
const mm = new Map<string, Map<string, number>>();
mm.set("x", new Map<string, number>()); mm.get("x")!.set("y", 5);
console.log(mm.get("x")!.get("y") ?? -1, mm.get("x")!.size);
console.log(typeof m, m.get(1.5) || "dflt", m.get(77) || "dflt");
