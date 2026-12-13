// q + co + neo-async + baconjs: promise chains and deferreds with Q, generator-based coroutines with co, callback
// control flow (map / waterfall / queue / auto) with neo-async, and FRP streams with Bacon.js. Everything runs on the
// microtask / next-tick queues (no timers), so the order of the results is fixed.
import QNs from "q";
import coNs from "co";
import asyncNs from "neo-async";
import * as BaconNs from "baconjs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Q: any = (QNs as any).defer ? QNs : (QNs as any).default, co: any = typeof coNs == "function" ? coNs : (coNs as any).default, nasync: any = (asyncNs as any).map ? asyncNs : (asyncNs as any).default, Bacon: any = (BaconNs as any).fromArray ? BaconNs : (BaconNs as any).default;
let h = 289, acc = 0; const note = (s: string) => { acc += s.length; h = hash(h, s); };
async function main() {
  for (let i = 0; i < 5000; i++) {
    const d = Q.defer(), vals = Array.from({ length: 6 }, () => rnd(100)); const p = d.promise.then((v: number) => v * 2).then((v: number) => { if (v % 7 == 0) throw new Error("seven " + v); return Q.all(vals.map((x: number) => Q(x + v))); }).spread((a: number, b: number, ...rest: number[]) => a + b + rest.length).catch((e: Error) => e.message).finally(() => { acc++; }); d.resolve(rnd(50));
    const settled = await Q.allSettled([Q.reject(new Error(word())), Q(i), Q.try(() => word()), Q.when(i, (x: number) => x + 1), Q({ n: i * 2 }).get("n")]); note((await p) + "|" + settled.map((r: any) => r.state[0] + (r.value ?? r.reason.message)).join(","));
  }
  for (let i = 0; i < 5000; i++) {
    const r = await co(function* (): any { const a = yield Promise.resolve(rnd(100)); const [b, c] = yield [Promise.resolve(a + 1), co(function* (): any { return (yield Promise.resolve(2)) * a; })]; const o = yield { x: Promise.resolve(word()), y: (cb: any) => cb(null, b + c) }; try { yield Promise.reject(new Error("no " + a)); } catch (e: any) { return o.x + ":" + o.y + ":" + e.message; } }); const wrapped = co.wrap(function* (x: number): any { return (yield Promise.resolve(x)) + 1; }); note(r + "|" + (await wrapped(i)));
  }
  for (let i = 0; i < 1400; i++) {
    const items = Array.from({ length: 12 }, () => rnd(1000)); const out = await new Promise<string>(res => { nasync.waterfall([(cb: any) => nasync.map(items, (x: number, cb2: any) => cb2(null, x * 2), cb), (m: number[], cb: any) => nasync.filter(m, (x: number, cb2: any) => cb2(null, x % 3 != 0), cb), (f: number[], cb: any) => nasync.reduce(f, 0, (a: number, x: number, cb2: any) => cb2(null, a + x), (e: any, sum: number) => cb(e, f, sum)), (f: number[], sum: number, cb: any) => nasync.auto({ sorted: (cb2: any) => nasync.sortBy(f, (x: number, cb3: any) => cb3(null, -x), cb2), groups: (cb2: any) => nasync.groupBy(f, (x: number, cb3: any) => cb3(null, x % 4), cb2), top: ["sorted", (r: any, cb2: any) => cb2(null, r.sorted.slice(0, 3))] }, (e: any, r: any) => cb(e, sum + ":" + r.top.join(",") + ":" + Object.keys(r.groups).join(""))), (s: string, cb: any) => { const seen: number[] = [], q = nasync.queue((t: number, done: any) => { seen.push(t); done(); }, 2); q.drain = () => cb(null, s + ":" + seen.join("")); q.push([1, 2, 3, 4, 5]); }, (s: string, cb: any) => nasync.parallel({ a: (c: any) => c(null, 1), b: (c: any) => nasync.times(4, (n: number, c2: any) => c2(null, n * n), c), c: (c: any) => nasync.series([(c2: any) => c2(null, "x"), (c2: any) => c2(null, "y")], c) }, (e: any, r: any) => cb(e, s + ":" + JSON.stringify(r))), (s: string, cb: any) => nasync.eachOfLimit({ k: 1, l: 2, m: 3 }, 2, (v: number, k: string, c: any) => c(v == 9 ? new Error("x") : null), (e: any) => cb(null, s + ":" + (e ? "err" : "ok")))], (e: any, s: string) => res(e ? "E" + e.message : s)); }); note(out);
  }
  for (let i = 0; i < 1000; i++) {
    const src = Bacon.fromArray(Array.from({ length: 40 }, () => rnd(100))), bus = new Bacon.Bus(), got: string[] = [];
    src.filter((x: number) => x % 2 == 0).map((x: number) => x * 3).scan(0, (a: number, x: number) => a + x).skipDuplicates().slidingWindow(3, 2).map((w: number[]) => w.join("+")).onValue((v: string) => { got.push(v); });
    Bacon.fromArray([1, 2, 3, 4]).flatMap((x: number) => Bacon.fromArray([x, x * 10])).fold([], (a: number[], x: number) => a.concat(x)).onValue((v: number[]) => { got.push(v.join(",")); });
    const prop = bus.toProperty("init"), both = Bacon.combineTemplate({ a: prop, b: bus.map((s: string) => s.length).toProperty(0) }); both.onValue((v: any) => { got.push(v.a + v.b); }); bus.take(3).bufferWithCount(2).onValue((v: string[]) => { got.push("buf" + v.join("")); }); bus.push(word()); bus.push(word()); bus.push(word()); bus.error("bad"); bus.end();
    Bacon.zipAsArray(Bacon.fromArray([1, 2, 3]), Bacon.fromArray(["a", "b", "c"])).merge(Bacon.once("z")).mapError(() => "err").takeWhile((x: any) => x !== "never").onValue((v: any) => { got.push(String(v)); });
    await Promise.resolve(); note(got.join("|"));
  }
  console.log("acc", acc, "hash", h);
}
main();
