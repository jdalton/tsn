// p-limit: run generated async jobs through concurrency limiters (1, 4, 16, changing limits, limitFunction, map, clearQueue),
// tracking the peak number of jobs in flight, completion order, rejections and queue lengths. No timers: jobs wait on
// chains of resolved promises of different lengths.
import pLimit, { limitFunction } from "p-limit";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
async function hops(n: number): Promise<void> { for (let i = 0; i < n; i++) await null; }
async function main(): Promise<void> {
  let h = 33, done = 0, failed = 0, peakSum = 0, pending = 0;
  for (let round = 0; round < 240; round++) {
    const conc = [1, 4, 16, 3][round % 4];
    const limit = pLimit(conc);
    let active = 0, peak = 0; const order: number[] = [];
    const jobs: Promise<number>[] = [];
    for (let j = 0; j < 800; j++) {
      const n = rnd(12), fail = rnd(40) == 0;
      jobs.push(limit(async (id: number, k: number) => {
        active++; if (active > peak) peak = active;
        await hops(k);
        active--; order.push(id);
        if (fail) throw new Error("job " + id);
        return id * 2 + k;
      }, j, n).catch((e: Error) => { failed++; return -e.message.length; }));
      if (j == 400) { pending += limit.pendingCount + limit.activeCount; if (round % 8 == 0) limit.concurrency = conc + 2; }
    }
    const res = await Promise.all(jobs);
    for (const r of res) { done++; h = (Math.imul(h, 31) + r) | 0; }
    for (let i = 0; i < order.length; i += 7) h = (h + order[i] * (i + 1)) | 0;
    peakSum += peak;
    const sq = limitFunction(async (x: number) => { await hops(x & 3); return x * x; }, { concurrency: 2 });
    const squares = await Promise.all([1, 2, 3, 4, 5, 6, 7, round].map((x) => sq(x)));
    const mapped = await limit.map([round, 1, 2, 3], async (x: number) => { await hops(2); return x + 1; });
    h = hash(h, squares.join() + mapped.join());
    const l2 = pLimit(1); let ran = 0;
    for (let j = 0; j < 50; j++) l2(async () => { ran++; await hops(3); }).catch(() => {});
    await hops(5); pending += l2.pendingCount; l2.clearQueue(); await hops(20); done += ran;
  }
  console.log("done", done, "failed", failed, "peak", peakSum, "pending", pending, "hash", h);
}
main();
