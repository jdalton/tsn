// crossfilter2 + bitset + linq + kd-tree-javascript: multi-dimensional filtering and grouping of generated records,
// bit-set algebra, LINQ-style query chains, and nearest-neighbour search in a k-d tree.
import crossfilterNs from "crossfilter2";
import BitSetNs from "bitset";
import EnumerableNs from "linq";
import kdNs from "kd-tree-javascript";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const crossfilter: any = typeof crossfilterNs == "function" ? crossfilterNs : (crossfilterNs as any).default, BitSet: any = (BitSetNs as any).BitSet ?? (BitSetNs as any).default ?? BitSetNs, Enumerable: any = (EnumerableNs as any).from ? EnumerableNs : (EnumerableNs as any).default, kdTree: any = (kdNs as any).kdTree ?? (kdNs as any).default.kdTree;
type Rec = { id: number; cat: string; qty: number; price: number; day: number; x: number; y: number };
const recs: Rec[] = Array.from({ length: 30000 }, (_, id) => ({ id, cat: word(), qty: 1 + rnd(40), price: rnd(100000) / 100, day: rnd(365), x: rnd(10000) / 10, y: rnd(10000) / 10 }));
let h = 284, acc = 0;
const cf = crossfilter(recs), byCat = cf.dimension((r: Rec) => r.cat), byDay = cf.dimension((r: Rec) => r.day), byPrice = cf.dimension((r: Rec) => r.price), catGroup = byCat.group().reduceSum((r: Rec) => r.qty), weekGroup = byDay.group((d: number) => Math.floor(d / 7)).reduceCount(), stats = byPrice.groupAll().reduce((p: any, v: Rec) => { p.n++; p.sum += v.qty; return p; }, (p: any, v: Rec) => { p.n--; p.sum -= v.qty; return p; }, () => ({ n: 0, sum: 0 }));
for (let i = 0; i < 60; i++) {
  const lo = rnd(300), plo = rnd(800); byDay.filterRange([lo, lo + 30 + rnd(60)]); byPrice.filter(i % 3 == 0 ? null : [plo, plo + 200]); if (i % 4 == 0) byCat.filterFunction((c: string) => c.length > 4); else byCat.filterAll();
  const s = catGroup.top(5).map((g: any) => g.key + g.value).join(",") + "|" + weekGroup.all().filter((g: any) => g.value > 0).length + "|" + byPrice.top(3).map((r: Rec) => r.id).join(",") + "|" + byDay.bottom(2).map((r: Rec) => r.id).join(",") + "|" + cf.groupAll().value() + "|" + stats.value().n + ":" + stats.value().sum + "|" + cf.allFiltered().length;
  acc += s.length; h = hash(h, s);
}
for (let i = 0; i < 6000; i++) {
  const a = new BitSet(), b = new BitSet(); for (let k = 0; k < 40; k++) { a.set(rnd(700)); b.set(rnd(700)); } const u = a.or(b), n = a.and(b), x = a.xor(b), d = a.andNot(b), s = u.cardinality() + ":" + n.cardinality() + ":" + x.msb() + ":" + d.lsb() + ":" + n.toArray().slice(0, 4).join(",") + ":" + a.slice(10, 90).toString(16) + ":" + x.not().get(rnd(700)) + ":" + BitSet.fromHexString(d.toString(16)).equals(d) + ":" + a.flip(3, 40).isEmpty();
  acc += s.length; h = hash(h, s);
}
for (let i = 0; i < 120; i++) {
  const part = recs.slice(i * 200, i * 200 + 1500), q = Enumerable.from(part), s = q.where((r: Rec) => r.qty > 10).groupBy((r: Rec) => r.cat, (r: Rec) => r.price, (k: string, g: any) => k + ":" + g.count() + ":" + g.sum().toFixed(2) + ":" + g.max()).orderBy((x: string) => x).take(6).toArray().join(",") + "|" + q.orderByDescending((r: Rec) => r.price).thenBy((r: Rec) => r.id).select((r: Rec) => r.id).skip(5).take(5).toJoinedString("-") + "|" + q.select((r: Rec) => r.day).distinct().count() + "|" + q.aggregate(0, (a: number, r: Rec) => a + r.qty) + "|" + q.join(Enumerable.range(0, 50), (r: Rec) => r.day, (d: number) => d, (r: Rec, d: number) => r.id + d).count() + "|" + q.zip(Enumerable.range(1, 3000), (r: Rec, k: number) => r.qty * k).where((v: number) => v % 7 == 0).average().toFixed(3) + "|" + q.any((r: Rec) => r.price > 999) + q.all((r: Rec) => r.qty > 0) + "|" + Enumerable.range(1, 30).selectMany((a: number) => Enumerable.range(1, a % 5)).buffer(7).select((b: number[]) => b.length).toArray().length;
  acc += s.length; h = hash(h, s);
}
const tree = new kdTree(recs.slice(0, 12000), (a: any, b: any) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2, ["x", "y"]);
for (let i = 0; i < 2500; i++) { const near = tree.nearest({ x: rnd(10000) / 10, y: rnd(10000) / 10 }, 4, i % 3 ? undefined : 900), s = near.map(([r, d]: [Rec, number]) => r.id + ":" + d.toFixed(2)).sort().join(","); if (i % 50 == 0) { tree.insert({ id: -i, cat: "n", qty: 0, price: 0, day: 0, x: rnd(1000), y: rnd(1000) }); tree.remove(recs[i]); } acc += s.length; h = hash(h, s); }
console.log("acc", acc, "balance", tree.balanceFactor().toFixed(4), "hash", h);
