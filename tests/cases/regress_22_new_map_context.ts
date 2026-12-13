// Bug (bug2 report 2.5): for const m: Map<K, V> = new Map(), a new Map() without type arguments, the table is built as Map<any, any>, so the key comparison method and value slot size do not match the usage site (long string keys cannot be found, out-of-bounds reads in check mode).
const m0: Map<string, number> = new Map();
m0.set("a-long-key-that-is-not-inline", 1);
const k2 = ["a-long-key", "that-is-not-inline"].join("-");
console.log(m0.get(k2), m0.has(k2), m0.size);
class Reg {
  private labels: Map<string, number> = new Map();
  private seen: Set<string> = new Set();
  private groups: Map<number, string[]>;
  constructor() { this.groups = new Map(); }
  add(k: string, n: number): void { this.labels.set(k, n); this.seen.add(k); const g = this.groups.get(n % 2); if (g === undefined) this.groups.set(n % 2, [k]); else g.push(k); }
  dump(): string { const parts: string[] = []; for (const [k, v] of this.labels) parts.push(k + "=" + v); for (const [g, ks] of this.groups) parts.push(g + ":" + ks.join("/")); return parts.join(",") + " " + this.seen.size; }
}
const r = new Reg();
r.add("alpha-beta-gamma-delta", 1); r.add("b", 2); r.add("c", 3);
console.log(r.dump());
function mk(): Map<string, boolean> { return new Map(); }
function fill(m: Map<string, number[]>, k: string): void { m.set(k, [k.length]); }
const m1 = mk(); m1.set("x", true);
let m2: Map<string, number[]>;
m2 = new Map();
fill(m2, "hello");
const s1: Set<number> = new Set();
s1.add(3); s1.add(3);
const wm: WeakMap<object, number> = new WeakMap();
console.log(m1.get("x"), (m2.get("hello") ?? []).join(","), s1.size, s1.has(3));
const nested: Map<string, Map<string, number>> = new Map();
nested.set("o", new Map());
const inner = nested.get("o");
if (inner !== undefined) { inner.set("i", 5); console.log(inner.get("i")); }
const arrOfMaps: Map<string, number>[] = [new Map(), new Map()];
arrOfMaps[1].set("z", 26);
console.log(arrOfMaps[1].get("z"), arrOfMaps[0].size);
interface Holder { m: Map<string, string>; s: Set<string> }
const hd: Holder = { m: new Map(), s: new Set() };
hd.m.set("k", "v"); hd.s.add("q");
console.log(hd.m.get("k"), hd.s.has("q"));

// The destination is nullable, the right-hand side of ??, or a branch of a conditional expression.
let lazy: Map<string, number> | undefined = undefined;
function cache(): Map<string, number> { if (lazy === undefined) lazy = new Map(); return lazy; }
cache().set("first-key-longer-than-inline", 1);
cache().set("second", 2);
console.log(cache().size, cache().get(["first-key", "longer-than-inline"].join("-")));
function pick(m: Map<string, string[]> | undefined, fresh: boolean): Map<string, string[]> { return fresh ? new Map() : (m ?? new Map()); }
const pk = pick(undefined, false);
pk.set("a", ["x", "y"]);
console.log((pk.get("a") ?? []).join("+"), pick(pk, false).size, pick(pk, true).size);
// Values are objects, keys are numbers, keys are objects.
interface Arc { to: number; w: number }
const graph: Map<number, Arc[]> = new Map();
for (let i = 0; i < 4; i++) graph.set(i, []);
(graph.get(0) ?? []).push({ to: 1, w: 5 });
(graph.get(0) ?? []).push({ to: 2, w: 7 });
let wsum = 0;
for (const [from, arcs] of graph) for (const a of arcs) wsum += from * 100 + a.to * 10 + a.w;
console.log(graph.size, wsum);
class Node1 { id: number; constructor(id: number) { this.id = id; } }
const byNode: Map<Node1, string> = new Map();
const n1 = new Node1(1); const n2 = new Node1(2);
byNode.set(n1, "one"); byNode.set(n2, "two"); byNode.set(n1, "uno");
console.log(byNode.size, byNode.get(n1), byNode.get(n2), byNode.has(new Node1(1)));
// When there is no type to refer to, keys and values are both dynamic values: the number 1 and the string "1" are two different keys.
const anyMap = new Map();
anyMap.set(1, "num"); anyMap.set("1", "str");
console.log(anyMap.size);
