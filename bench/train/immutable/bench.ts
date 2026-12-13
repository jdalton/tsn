// immutable: persistent List / Map / OrderedMap / Set / Record / Seq work: build, update in depth, merge, group, sort, lazy
// sequences, withMutations, structural equality and conversion from / to plain JavaScript.
import { List, Map, OrderedMap, Set, Record, Seq, Range, fromJS, is } from "immutable";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Point = Record({ x: 0, y: 0, label: "" });
let h = 14, acc = 0;
let users = Map<string, any>();
for (let i = 0; i < 20000; i++) {
  const k = word() + rnd(300);
  users = users.update(k, Map({ n: 0, tags: List<string>(), pt: Point() }), (u: any) => u.update("n", (n: number) => n + 1).update("tags", (t: List<string>) => (t.size < 5 ? t.push(word()) : t.shift().push(word()))).setIn(["pt", "x"], i));
  if (i % 7 == 0) users = users.delete(word() + rnd(300));
}
acc += users.size + users.reduce((a: number, u: any) => a + u.get("n") + u.get("tags").size, 0);
const byCount = users.groupBy((u: any) => u.get("n") % 5).map((g: any) => g.size).sortBy((v: number, k: any) => k);
h = hash(h, JSON.stringify(byCount.toJS()));
let list = List<number>();
for (let i = 0; i < 50000; i++) list = i % 11 == 0 && list.size > 10 ? list.set(rnd(list.size), i) : list.push(rnd(1000));
const big = list.withMutations((l) => { for (let i = 0; i < 20000; i++) l.push(i); for (let i = 0; i < 5000; i++) l.pop(); });
acc += big.size + big.filter((x) => x % 3 == 0).map((x) => x * 2).take(1000).reduce((a, b) => a + b, 0) + big.slice(100, 5000).sort().first()! + big.indexOf(999) + big.skipWhile((x) => x < 990).size;
let om = OrderedMap<string, number>();
for (let i = 0; i < 20000; i++) om = om.set(word() + (i % 500), i);
h = hash(h, om.keySeq().take(30).join() + om.sortBy((v) => -v).keySeq().take(10).join() + om.last());
let sa = Set<number>(), sb = Set<number>();
for (let i = 0; i < 20000; i++) { sa = sa.add(rnd(5000)); sb = sb.add(rnd(5000) * 2); }
acc += sa.intersect(sb).size + sa.union(sb).size + sa.subtract(sb).size + (sa.isSubset(sa.union(sb)) ? 1 : 0);
const lazy = Range(1, Infinity).filter((n) => n % 3 == 0).map((n) => n * n).takeWhile((n) => n < 5e8).toList();
acc += lazy.size + Seq({ a: 1, b: 2, c: 3 }).map((v) => v * 10).reduce((a: number, b: number) => a + b, 0);
let deep: any = fromJS({ cfg: { a: { b: { c: [1, 2, { d: "x" }] } }, list: [] }, v: 1 });
for (let i = 0; i < 20000; i++) {
  deep = deep.updateIn(["cfg", "a", "b", "c", 2, "d"], (s: string) => (s.length > 20 ? "x" : s + i % 10)).setIn(["cfg", "k" + (i % 50)], i).update("v", (v: number) => v + 1);
  if (i % 100 == 0) deep = deep.mergeDeep(fromJS({ cfg: { a: { b: { e: i } }, list: [i] } }));
}
h = hash(h, JSON.stringify(deep.toJS()));
let pts = List<any>();
for (let i = 0; i < 5000; i++) pts = pts.push(Point({ x: rnd(50), y: rnd(50), label: word() }));
let eq = 0;
for (let i = 1; i < pts.size; i++) if (is(pts.get(i), pts.get(i - 1).set("label", pts.get(i).label))) eq++;
acc += eq + pts.map((p: any) => p.x * p.y).max()! + pts.toSet().size + Map(pts.map((p: any) => [p.label, p])).size;
console.log("acc", acc, "hash", h, users.hashCode() !== 0, is(fromJS({ a: [1, 2] }), fromJS({ a: [1, 2] })));
