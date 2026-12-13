// collect.js: Laravel-style collection pipelines over generated records: where / filter / map / groupBy / sortBy / pluck /
// keyBy / partition / chunk / zip / pipe, aggregates (sum, avg, median, mode), set operations and higher-order helpers.
import collectPkg from "collect.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const collect: any = (collectPkg as any).default ?? collectPkg;
function rec(i: number): any { return { id: i, name: word() + " " + word(), age: 18 + rnd(60), dept: words[rnd(6)], score: rnd(10000) / 100, tags: [word(), word(), word()].slice(rnd(4)), address: { city: word(), zip: rnd(99999) }, active: rnd(3) != 0 }; }
let h = 161, acc = 0;
for (let round = 0; round < 300; round++) {
  const c = collect(Array.from({ length: 150 }, (_, i) => rec(round * 1000 + i)));
  const byDept = c.groupBy("dept").map((g: any) => ({ n: g.count(), avg: Math.round(g.avg("score") * 100) / 100, top: g.sortByDesc("score").first().id, cities: g.pluck("address.city").unique().count() })).all();
  const seniors = c.where("age", ">=", 60).whereIn("dept", ["alpha", "beta", "gamma"]).sortBy("name").pluck("name").take(5).all(), [act, inact] = c.partition((r: any) => r.active).all();
  const tags = c.flatMap((r: any) => r.tags).countBy().sortDesc().take(4).all(), keyed = c.keyBy("id"), chunks = c.chunk(16).map((ch: any) => ch.sum("score")).all();
  acc += c.sum("age") + c.median("age") + c.max("score") + c.min("age") + act.count() + inact.count() + c.whereBetween("score", [20, 40]).count() + c.pluck("age").mode().length + (c.firstWhere("dept", "mu")?.id ?? 0) % 7 + (keyed.has(round * 1000 + 5) ? 1 : 0) + c.skip(10).nth(7).count() + c.contains("dept", "zeta") + c.every((r: any) => r.age > 17) + c.reduce((a: number, r: any) => a + r.tags.length, 0) + c.forPage(2, 20).count();
  const a = collect([1, 2, 3, 4, 5, round % 7]), b = collect([4, 5, 6, round % 5]);
  h = hash(h, JSON.stringify(byDept) + seniors.join() + JSON.stringify(tags) + chunks.map((x: number) => x.toFixed(1)).join() + a.diff(b).all().join() + a.intersect(b).all().join() + a.merge(b.all()).unique().sort().all().join() + a.zip(b).first().all().join() + a.pipe((x: any) => x.sum()) + a.crossJoin(["x", "y"]).count() + a.pad(8, 0).implode("-") + collect({ a: 1, b: { c: 2 } }).flatten().all().join() + c.sortBy((r: any) => -r.score).pluck("id").slice(0, 3).all().join() + c.mapToGroups((r: any) => [r.dept, r.age]).keys().sort().first() + collect("a b c".split(" ")).mapWithKeys((x: string) => [x, x.toUpperCase()]).get("b") + c.when(round % 2 == 0, (x: any) => x.reverse()).first().id);
}
console.log("acc", acc, "hash", h);
