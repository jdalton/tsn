// baconjs + most: functional reactive streams — event streams and properties built from generated arrays, combined with
// map / filter / scan / flatMap / merge / zip / sliding windows and folded to results (all synchronous sources).
import * as BaconNs from "baconjs";
import * as mostNs from "most";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Bacon: any = (BaconNs as any).fromArray ? BaconNs : (BaconNs as any).default, most: any = (mostNs as any).from ? mostNs : (mostNs as any).default;
let h = 247, acc = 0; const pending: Promise<void>[] = [];
for (let round = 0; round < 260; round++) {
  const xs = Array.from({ length: 150 + rnd(100) }, () => rnd(1000)), ws = Array.from({ length: 40 }, () => word()); const out: string[] = [];
  const src = Bacon.fromArray(xs), evens = src.filter((x: number) => x % 2 == 0), sums = src.scan(0, (a: number, x: number) => a + x);
  evens.map((x: number) => x * 3).fold(0, (a: number, x: number) => (a + x) % 100003).onValue((v: number) => { out.push("e" + v); });
  sums.changes().sampledBy(src.filter((x: number) => x % 50 == 0)).fold(0, (a: number, v: number) => a ^ v).onValue((v: number) => { out.push("s" + v); });
  src.slidingWindow(4, 2).map((w: number[]) => w.reduce((a, b) => a + b, 0)).fold(0, Math.max).onValue((v: number) => { out.push("w" + v); });
  Bacon.fromArray(ws).flatMap((w: string) => Bacon.fromArray(w.split(""))).groupBy((c: string) => c).flatMap((g: any) => g.fold(0, (a: number) => a + 1).map((n: number) => g.key + n)).fold("", (a: string, b: string) => a < b ? b : a).onValue((v: string) => { out.push("g" + v); });
  Bacon.zipWith((a: number, b: string) => b + a, Bacon.fromArray(xs.slice(0, 30)), Bacon.fromArray(ws)).skipDuplicates().take(25).fold("", (a: string, b: string) => a + b[0]).onValue((v: string) => { out.push("z" + v); });
  Bacon.mergeAll(Bacon.fromArray(xs.slice(0, 20)), Bacon.once(-1), Bacon.fromArray([1, 2, 3]).concat(Bacon.once(9))).takeWhile((x: number) => x != 999).bufferWithCount(7).map((b: number[]) => b.length).fold(0, (a: number, b: number) => a * 10 + b).onValue((v: number) => { out.push("m" + v); });
  const bus = new Bacon.Bus(), prop = bus.toProperty(0), comb = Bacon.combineWith((a: number, b: number) => a - b, prop, prop.map((x: number) => x >> 1)); let last = 0; const un = comb.onValue((v: number) => { last += v; }); for (let i = 0; i < 60; i++) bus.push(xs[i]); un(); bus.end(); out.push("b" + last);
  Bacon.fromArray(xs).flatMapLatest((x: number) => x % 7 == 0 ? Bacon.once(new Bacon.Error("bad" + x)) : Bacon.once(x)).mapError(() => -1).filter((x: number) => x < 0).fold(0, (a: number) => a + 1).onValue((v: number) => { out.push("x" + v); });
  h = hash(h, out.join("|")); acc += out.length;
  const k = round; pending.push(Promise.all([
    most.from(xs).filter((x: number) => x % 3 == 0).map((x: number) => x + 1).scan((a: number, x: number) => a + x, 0).skip(1).reduce((a: number, x: number) => (a * 31 + x) % 1000003, 7),
    most.from(ws).chain((w: string) => most.from(w.split(""))).skipRepeats().loop((n: number, c: string) => ({ seed: n + 1, value: c + n }), 0).take(60).reduce((a: string, s: string) => a.length < 40 ? a + s : a, ""),
    most.zip((a: number, b: number) => a * b, most.from(xs), most.iterate((x: number) => x + 2, 1).take(100)).concat(most.of(5)).reduce((a: number, x: number) => (a + x) % 99991, 0),
    most.merge(most.from(xs.slice(0, 50)), most.from(xs.slice(50, 100)).map((x: number) => -x)).slice(3, 80).tap(() => { acc++; }).reduce((a: number, x: number) => a + x, 0),
    most.combineArray((a: number, b: string) => b.length + a, [most.from(xs.slice(0, 10)), most.from(ws.slice(0, 10))]).takeWhile((x: number) => x < 2000).reduce((a: number, x: number) => a ^ x, 0),
    most.unfold((s: number) => ({ value: s * s % 97, seed: s + 1, done: s > 80 + k % 20 }), 1).skipWhile((x: number) => x < 10).concatMap((x: number) => most.of(x).startWith(0)).reduce((a: number, x: number) => a + x, 0),
  ]).then((r: any[]) => { h = hash(h, k + ":" + r.join(",")); }));
}
await Promise.all(pending);
console.log("acc", acc, "hash", h);
