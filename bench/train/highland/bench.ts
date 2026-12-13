// highland + callbag-basics: lazy stream pipelines over generated arrays (map / filter / batch / group / reduce,
// flatMap, zip, merge of synchronous sources) and callbag operator chains.
import highlandNs from "highland";
import * as cbNs from "callbag-basics";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const _: any = typeof highlandNs == "function" ? highlandNs : (highlandNs as any).default, cb: any = (cbNs as any).pipe ? cbNs : (cbNs as any).default;
let h = 299, acc = 0; const note = (s: string) => { acc += s.length; h = hash(h, s); };
async function main() {
  for (let i = 0; i < 2400; i++) {
    const xs = Array.from({ length: 60 }, () => rnd(1000)), ws = Array.from({ length: 30 }, word);
    const a: any[] = await new Promise(res => _(xs).filter((x: number) => x % 3 != 0).map((x: number) => x * 2).batch(7).map((b: number[]) => b.reduce((p, c) => p + c, 0)).take(6).toArray(res));
    const b: any = await new Promise(res => _(ws).group((w: string) => w[0]).toArray((r: any[]) => res(Object.keys(r[0]).sort().map(k => k + r[0][k].length).join(""))));
    const c: any[] = await new Promise(res => _(xs.slice(0, 10)).flatMap((x: number) => _([x, -x])).zip(_(ws)).map((p: any[]) => p[1] + p[0]).uniq().sortBy((p: string, q: string) => p < q ? -1 : p > q ? 1 : 0).drop(2).toArray(res));
    const d: any[] = await new Promise(res => _([_(xs.slice(0, 5)), _(xs.slice(5, 9)), _([1, 2, 3])]).sequence().scan(0, (p: number, x: number) => p + x).last().concat(_(ws).countBy ? _(ws).pluck("length").collect() : _([])).toArray(res));
    const e: any[] = await new Promise(res => _(xs).consume((err: any, x: any, push: any, next: any) => { if (x === _.nil) push(null, x); else { if (x % 2) push(null, x + 1); next(); } }).compact().reject((x: number) => x > 900).batchWithTimeOrCount ? _(xs).pick ? _(xs).slice(3, 20).intersperse(0).reduce1((p: number, q: number) => p + q).toArray(res) : res([]) : res([]));
    note(a.join(",") + "|" + b + "|" + c.join(",") + "|" + JSON.stringify(d) + "|" + e.join(","));
    const got: any[] = []; cb.pipe(cb.fromIter(xs), cb.filter((x: number) => x % 2 == 0), cb.map((x: number) => x / 2), cb.scan((p: number, x: number) => p + x, 0), cb.skip(2), cb.take(12), cb.forEach((x: number) => got.push(x)));
    cb.pipe(cb.merge(cb.fromIter(ws.slice(0, 4)), cb.fromIter([1, 2])), cb.forEach((x: any) => got.push(x))); cb.pipe(cb.concat(cb.fromIter("ab"), cb.fromIter(xs.slice(0, 3))), cb.flatten ? cb.map((x: any) => cb.fromIter([x, x])) : cb.map((x: any) => x), cb.flatten, cb.forEach((x: any) => got.push(x))); cb.pipe(cb.combine(cb.fromIter([1]), cb.fromIter(["z"])), cb.forEach((x: any) => got.push(x.join("")))); cb.pipe(cb.fromPromise(Promise.resolve(i)), cb.share, cb.forEach((x: any) => got.push("p" + x))); await Promise.resolve(); await Promise.resolve();
    note(got.join(","));
  }
  console.log("acc", acc, "hash", h);
}
main();
