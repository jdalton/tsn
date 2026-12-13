// kefir + xstream + effector: reactive pipelines driven synchronously: Kefir pools / scans / combines, xstream operators
// over in-memory producers, and an effector model (events, stores, derived stores, samples, guards) under a generated event flow.
import KefirNs from "kefir";
import xsNs from "xstream";
import { createEvent, createStore, combine, sample, createApi, split } from "effector";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Kefir: any = (KefirNs as any).default ?? KefirNs, xs: any = (xsNs as any).default ?? xsNs;
let h = 168, acc = 0;
for (let round = 0; round < 40; round++) {
  let emit: any; const src = Kefir.stream((e: any) => { emit = e; return () => {}; });
  const evens = src.filter((x: number) => x % 2 == 0).map((x: number) => x * 3), sums = src.scan((a: number, x: number) => a + x, 0), win = src.slidingWindow(5, 2).map((w: number[]) => w.reduce((a, b) => a + b, 0)), diff = src.diff((a: number, b: number) => b - a, 0), comb = Kefir.combine([evens, sums], (a: number, b: number) => a + b), dedup = src.map((x: number) => x & 7).skipDuplicates(), buf = src.bufferWhile((x: number) => x % 10 != 0).map((b: number[]) => b.length), pool = Kefir.pool(); pool.plug(evens); pool.plug(Kefir.constant(5));
  let k = 0; const on = (s: any, m: number) => s.onValue((v: number) => { k = (k + v * m) | 0; }); on(evens, 1); on(sums, 2); on(win, 3); on(diff, 5); on(comb, 7); on(dedup, 11); on(buf, 13); on(pool, 17); on(src.take(10).flatMap((x: number) => Kefir.sequentially(0, [x]).merge(Kefir.constant(x + 1))), 19); on(Kefir.zip([evens, dedup]).map((p: number[]) => p[0] - p[1]), 23);
  for (let i = 0; i < 3000; i++) emit.emit(rnd(1000)); emit.end();
  let x = 0; const prod = (n: number, m: number) => xs.create({ start(l: any) { for (let i = 0; i < n; i++) l.next((i * m + round) % 1009); l.complete(); }, stop() {} });
  const add = (s: any, m: number) => s.addListener({ next: (v: any) => { x = (x + (typeof v == "number" ? v : v.length) * m) | 0; }, error() {}, complete() { x++; } });
  add(prod(3000, 7).filter((v: number) => v % 3 != 0).map((v: number) => v + 1).fold((a: number, v: number) => (a + v) % 65521, 0).last(), 1); add(xs.combine(prod(200, 3), prod(200, 5)).map((p: number[]) => p[0] * p[1]), 3); add(xs.merge(prod(500, 11), xs.of(1, 2, 3), xs.fromArray([4, 5])).drop(5).take(400).startWith(9), 5); add(prod(300, 13).map((v: number) => xs.of(v, v + 1)).flatten(), 7); add(prod(1000, 17).mapTo(2).remember(), 11); add(prod(400, 19).endWhen(xs.never()).replaceError(() => xs.of(0)), 13);
  const inc = createEvent<number>(), reset = createEvent<void>(), rename = createEvent<string>(), $n = createStore(0).on(inc, (s, d) => s + d).reset(reset), $name = createStore("a").on(rename, (_s, v) => v), $hist = createStore<number[]>([]).on(inc, (s, d) => (s.length > 20 ? [d] : [...s, d])), $view = combine($n, $name, $hist, (n, name, hist) => name + ":" + n + ":" + hist.length), $big = $n.map(n => n > 5000), api = createApi($n, { double: s => s * 2 % 100003, dec: (s, d: number) => s - d }), odd = createEvent<number>(), parts = split(inc, { small: v => v < 10, large: v => v >= 90 });
  sample({ clock: inc, source: $n, filter: (_n, d) => d % 2 == 1, fn: (n, d) => n + d, target: odd });
  let e = 0; $view.watch(v => { e = (e + v.length) | 0; }); $big.updates.watch(b => { e += b ? 100 : 1; }); odd.watch(v => { e = (e ^ v) | 0; }); parts.small.watch(() => { e += 3; }); parts.large.watch(() => { e += 5; }); parts.__.watch(() => { e++; });
  for (let i = 0; i < 2000; i++) { inc(rnd(100)); if (i % 300 == 299) reset(); if (i % 64 == 0) rename(word()); if (i % 50 == 0) api.double(); if (i % 77 == 0) api.dec(3); }
  acc += $n.getState(); h = hash(h, k + ":" + x + ":" + e + ":" + $view.getState());
}
console.log("acc", acc, "hash", h);
