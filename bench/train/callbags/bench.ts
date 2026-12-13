// callbag-basics: callbag operator chains (fromIter, filter, map, scan, skip, take, merge, concat, flatten, combine,
// fromPromise, share) over generated arrays. (with highland: bench/train/highland.)
import * as cbNs from "callbag-basics";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const cb: any = (cbNs as any).pipe ? cbNs : (cbNs as any).default;
let h = 299, acc = 0; const note = (s: string) => { acc += s.length; h = hash(h, s); };
async function main() {
  for (let i = 0; i < 30000; i++) {
    const xs = Array.from({ length: 60 }, () => rnd(1000)), ws = Array.from({ length: 30 }, word);
    const got: any[] = []; cb.pipe(cb.fromIter(xs), cb.filter((x: number) => x % 2 == 0), cb.map((x: number) => x / 2), cb.scan((p: number, x: number) => p + x, 0), cb.skip(2), cb.take(12), cb.forEach((x: number) => got.push(x)));
    cb.pipe(cb.merge(cb.fromIter(ws.slice(0, 4)), cb.fromIter([1, 2])), cb.forEach((x: any) => got.push(x))); cb.pipe(cb.concat(cb.fromIter("ab"), cb.fromIter(xs.slice(0, 3))), cb.flatten ? cb.map((x: any) => cb.fromIter([x, x])) : cb.map((x: any) => x), cb.flatten, cb.forEach((x: any) => got.push(x))); cb.pipe(cb.combine(cb.fromIter([1]), cb.fromIter(["z"])), cb.forEach((x: any) => got.push(x.join("")))); cb.pipe(cb.fromPromise(Promise.resolve(i)), cb.share, cb.forEach((x: any) => got.push("p" + x))); await Promise.resolve(); await Promise.resolve();
    note(got.join(","));
  }
  console.log("acc", acc, "hash", h);
}
main();
