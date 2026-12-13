// async (caolan): callback-style control flow over generated tasks: series / parallel / waterfall / auto, each / map / filter /
// reduce with limits, queues and priority queues, tryEach, whilst, memoize, compose — all completing through microtasks only.
import async from "async";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 93, acc = 0, errs = 0;
const later = (fn: () => void) => Promise.resolve().then(fn);
const twice = (x: number, cb: (e: Error | null, v?: number) => void) => { if (x % 4 == 0) later(() => cb(null, x * 2)); else cb(null, x * 2); };
const flaky = (n: number) => { let left = n; return (cb: (e: Error | null, v?: string) => void) => { if (left-- > 0) cb(new Error("again")); else cb(null, "done" + n); }; };
function round(i: number, done: () => void): void {
  const xs: number[] = []; for (let k = 0; k < 40; k++) xs.push(rnd(1000));
  async.auto({
    mapped: (cb: any) => async.mapLimit(xs, 1 + i % 6, twice, cb),
    filtered: ["mapped", (r: any, cb: any) => async.filter(r.mapped, (v: number, c: any) => c(null, v % 3 == 0), cb)],
    sum: ["mapped", (r: any, cb: any) => async.reduce(r.mapped, 0, (a: number, v: number, c: any) => c(null, a + v), cb)],
    series: (cb: any) => async.series({ a: (c: any) => c(null, i), b: (c: any) => later(() => c(null, i + 1)), c: (c: any) => twice(i, c) }, cb),
    par: (cb: any) => async.parallelLimit([0, 1, 2, 3, 4].map(k => (c: any) => twice(i + k, c)), 2, cb),
    fall: ["sum", (r: any, cb: any) => async.waterfall([(c: any) => c(null, r.sum, 2), (a: number, b: number, c: any) => c(null, a * b), (v: number, c: any) => twice(v, c)], cb)],
    retry: (cb: any) => async.tryEach([flaky(1 + i % 2), flaky(i % 3 == 0 ? 1 : 0), flaky(0)], (e: any, v: any) => cb(null, e ? "failed" : v)),
    loop: (cb: any) => { let n = 0, s = 0; async.whilst((c: any) => c(null, n < 12), (c: any) => { s += n++; c(); }, () => cb(null, s)); },
    queue: (cb: any) => { const out: number[] = []; const q = async.priorityQueue((t: number, c: any) => { out.push(t); later(c); }, 2); for (let k = 0; k < 10; k++) q.push(xs[k], xs[k] % 5); q.drain(() => cb(null, out.join(","))); },
    bad: (cb: any) => async.each(xs, (x: number, c: any) => c(x == xs[7] && i % 5 == 0 ? new Error("boom" + x) : null), (e: any) => cb(null, e ? e.message : "ok")),
    groups: (cb: any) => async.groupBy(xs, (x: number, c: any) => c(null, "g" + x % 4), (_e: any, g: any) => cb(null, Object.keys(g).sort().map(k => k + g[k].length).join(""))),
    detect: (cb: any) => async.detectSeries(xs, (x: number, c: any) => c(null, x > 900), (_e: any, v: any) => cb(null, v ?? -1)),
  }, 3, (e: any, r: any) => {
    if (e) errs++; else { acc += r.sum + r.fall + r.loop + r.filtered.length + r.series.c + r.par.length + r.detect; if (r.bad != "ok") errs++; h = hash(h, r.mapped.slice(0, 8).join(",") + r.retry + r.queue + r.bad + r.groups + JSON.stringify(r.series)); }
    done();
  });
}
const memo = async.memoize((x: number, cb: any) => { acc++; cb(null, x * x); });
const pipeline = async.compose((x: number, cb: any) => cb(null, x + 1), (x: number, cb: any) => cb(null, x * 3));
async.timesSeries(3000, (i: number, next: any) => round(i, () => memo(i % 50, (_e: any, v: number) => pipeline(v, (_e2: any, w: number) => { acc += w; next(null, w); }))), (_e: any, all: any) => {
  console.log("acc", acc, "errors", errs, "hash", h, all.length);
});
