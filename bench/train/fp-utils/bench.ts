// remeda + rambda: data-first and data-last pipelines over generated records: pipe / map / filter / groupBy / sortBy /
// uniqueBy / chunk / zip / pick / omit / mergeDeep, lazy evaluation with take / first, path lenses and curried helpers.
import * as R from "remeda";
import * as Rb from "rambda";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function rec(i: number): any { return { id: i, name: word() + " " + word(), age: 18 + rnd(60), dept: words[rnd(6)], score: rnd(10000) / 100, tags: [word(), word(), word()].slice(rnd(4)), address: { city: word(), zip: rnd(99999) }, active: rnd(3) != 0 }; }
let h = 162, acc = 0;
for (let round = 0; round < 1000; round++) {
  const recs = R.times(150, i => rec(round * 1000 + i));
  const top = R.pipe(recs, R.filter(r => r.active), R.map(r => ({ ...r, grade: Math.floor(r.score / 10) })), R.sortBy([r => r.grade, "desc"], r => r.name), R.uniqueBy(r => r.dept + r.grade), R.take(6), R.map(R.pick(["id", "grade", "dept"])));
  const groups = R.pipe(recs, R.groupBy(r => r.dept), R.mapValues(g => ({ n: g.length, avg: R.round(R.meanBy(g, r => r.score) ?? 0, 2), oldest: R.firstBy(g, [r => r.age, "desc"])!.id })), R.entries(), R.sortBy(e => e[0]));
  const firstBig = R.pipe(recs, R.map(r => { acc++; return r.score; }), R.filter(s => s > 90), R.first()), idx = R.indexBy(recs, r => r.id), parts = R.partition(recs, r => r.age > 40);
  const merged = R.mergeDeep({ a: { b: 1, c: [1] }, d: 2 }, { a: { c: [2], e: round }, f: recs[0].address }) as any;
  acc += R.sumBy(recs, r => r.age) + parts[0].length + (firstBig ?? 0) + R.chunk(recs, 7).length + R.zip(recs, R.range(0, 10)).length + R.countBy(recs, r => r.dept).alpha! + R.flatMap(recs, r => r.tags).length + (R.isDeepEqual(recs[0], R.clone(recs[0])) ? 1 : 0) + R.intersection(R.map(parts[0], r => r.dept), ["alpha", "mu"]).length + R.sortedIndex(R.sort(R.map(recs, r => r.age), (a, b) => a - b), 40) + R.dropWhile(R.range(0, 20), x => x < round % 20).length + Object.keys(R.omitBy(idx, v => v.active)).length;
  const viaRambda = Rb.pipe(recs, Rb.filter((r: any) => r.age > 30), Rb.map((r: any) => r.tags), Rb.flatten, Rb.uniq, Rb.sort((a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)), Rb.take(5), Rb.join(","));
  const byCity = Rb.pipe(recs, Rb.groupBy((r: any) => r.address.city), (g: any) => Object.keys(g).sort().slice(0, 4).map(k => k + g[k].length).join(";"));
  h = hash(h, JSON.stringify(top) + JSON.stringify(groups) + JSON.stringify(merged) + viaRambda + byCity + Rb.pipe(recs[0], Rb.path(["address", "city"])) + JSON.stringify(Rb.pipe({ a: 1, b: { c: round } }, (x: any) => ({ ...x, z: 5 }), Rb.omit(["a"]))) + R.pipe(recs[1].name, R.toCamelCase(), R.capitalize()) + R.pipe([3, 1, 2], R.sort((a, b) => a - b), R.join("-")) + R.pathOr(recs[2], ["address", "zip"], 0) + R.purry.length + R.splitAt([1, 2, 3, 4], 2)[1].join("") + R.stringToPath("a.b[0].c").join("/") + Rb.pipe(R.range(1, 9), Rb.splitEvery(3), Rb.map(Rb.sum), Rb.join("+")));
}
console.log("acc", acc, "hash", h);
