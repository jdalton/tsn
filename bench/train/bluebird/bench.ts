// bluebird: promise chains over generated jobs: map with concurrency, mapSeries, reduce, filter, each, props, all / any / some,
// promisify of callback functions, catch with predicates, finally, tap, spread and coroutine-style generators.
import Bluebird from "bluebird";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 92, acc = 0, caught = 0;
class ValidationError extends Error { code = 0; constructor(m: string, c: number) { super(m); this.name = "ValidationError"; this.code = c; } }
function cbStyle(x: number, cb: (e: Error | null, v?: number) => void): void { if (x % 13 == 0) cb(new ValidationError("bad " + x, x)); else cb(null, x * 2 + 1); }
const pAsync = Bluebird.promisify(cbStyle);
const obj = { base: 7, add(x: number, cb: (e: Error | null, v?: number) => void) { cb(null, this.base + x); } };
const objAsync: any = Bluebird.promisifyAll(obj);
const work = (x: number): Bluebird<number> => (x % 5 == 0 ? Bluebird.resolve(x).then(v => v + 1) : new Bluebird<number>(res => res(x * 3)));
const co = Bluebird.coroutine(function* (n: number): any { let s = 0; for (let i = 0; i < n; i++) s += yield work(i); const more = yield Bluebird.all([work(s), work(s + 1)]); return s + more[0] + more[1]; });
async function main() {
  for (let round = 0; round < 4000; round++) {
    const xs: number[] = []; for (let i = 0; i < 60; i++) xs.push(rnd(1000));
    const mapped = await Bluebird.map(xs, x => work(x), { concurrency: 1 + round % 8 });
    const series = await Bluebird.mapSeries(xs.slice(0, 15), (x, i) => work(x + i));
    const total = await Bluebird.reduce(mapped, (a, v) => a + v, 0);
    const evens = await Bluebird.filter(series, v => Bluebird.resolve(v % 2 == 0));
    let seen = 0; await Bluebird.each(evens, v => { seen += v; });
    const props: any = await Bluebird.props({ a: work(round), b: pAsync(round * 13 + 1), c: objAsync.addAsync(round), d: "plain" });
    const [p, q] = await Bluebird.all([work(1), work(2)]).spread((a: number, b: number) => [a + b, a * b]);
    const any = await Bluebird.any([Bluebird.reject(new Error("no")), work(round), Bluebird.reject(new Error("no2"))]);
    const some = await Bluebird.some([work(3), Bluebird.reject(new Error("x")), work(4), work(5)], 2);
    const r = await pAsync(xs[0] - xs[0] % 13).then(v => v, (e: any) => -1).tap(() => { acc++; });
    const handled = await Bluebird.try(() => { if (round % 3 == 0) throw new ValidationError("v", round); if (round % 3 == 1) throw new TypeError("t"); return 0; })
      .catch(ValidationError, (e: ValidationError) => { caught++; return e.code; }).catch({ name: "TypeError" } as any, () => { caught++; return -2; }).finally(() => { acc++; });
    const cr = await co(5 + round % 7);
    const refl = await Bluebird.all([work(1), Bluebird.reject(new Error("r" + round))].map(pr => pr.reflect())); const okc = refl.filter(i => i.isFulfilled()).length;
    acc += total + seen + props.a + props.b + props.c + p + q + any + some.length + r + handled + cr + okc;
    h = hash(h, mapped.join(",") + "|" + series.join(",") + "|" + evens.length + "|" + cr + "|" + (refl[1].isRejected() ? refl[1].reason().message : ""));
  }
  const d = await Bluebird.resolve([3, 1, 2]).call("sort").get(0);
  console.log("acc", acc, "caught", caught, "hash", h, d);
}
main();
