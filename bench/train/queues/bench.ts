// fastq + @datastructures-js/priority-queue + fastpriorityqueue + tinyqueue: a job scheduler simulation: worker queues with
// concurrency, pause / resume and drain (callbacks completing through microtasks), and three priority-queue implementations
// driven with the same generated event stream.
import fastq from "fastq";
import { PriorityQueue, MinPriorityQueue, MaxPriorityQueue } from "@datastructures-js/priority-queue";
import FastPriorityQueue from "fastpriorityqueue";
import TinyQueue from "tinyqueue";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type Ev = { t: number; id: number; kind: string };
const cmp = (a: Ev, b: Ev) => a.t - b.t || a.id - b.id;
const pq = new PriorityQueue<Ev>(cmp), fpq = new FastPriorityQueue<Ev>((a, b) => cmp(a, b) < 0), tq = new TinyQueue<Ev>([], cmp), mn = new MinPriorityQueue<number>(), mx = new MaxPriorityQueue<{ v: number }>(x => x.v);
let h = 163, acc = 0, agree = 0, id = 0, now = 0;
for (let i = 0; i < 300000; i++) {
  if (rnd(5) < 3 || pq.isEmpty()) { const e = { t: now + rnd(1000), id: id++, kind: words[rnd(5)] }; pq.enqueue(e); fpq.add(e); tq.push(e); mn.enqueue(e.t & 1023); mx.enqueue({ v: e.id % 977 }); }
  else { const a = pq.dequeue()!, b = fpq.poll()!, c = tq.pop()!; if (a.id === b.id && b.id === c.id) agree++; now = a.t; acc += a.kind.length + (mn.dequeue() ?? 0) + (mx.dequeue()?.v ?? 0); if (i % 4096 == 0) h = hash(h, a.id + ":" + now + ":" + pq.size() + ":" + fpq.size + ":" + tq.length + ":" + (pq.front()?.id ?? -1) + ":" + (fpq.peek()?.id ?? -1) + ":" + (tq.peek()?.id ?? -1)); }
  if (i % 50000 == 0 && fpq.size > 10) { const k = fpq.kSmallest(5).map(e => e.id).join(","); fpq.trim(); h = hash(h, k + "|" + pq.toArray().slice(0, 5).map(e => e.id).join(",") + "|" + mn.size()); }
}
let done = 0, order = 0;
const q = fastq((job: { n: number }, cb: (e: Error | null, r?: number) => void) => { if (job.n % 97 == 0) return cb(new Error("bad " + job.n)); if (job.n % 3 == 0) queueMicrotask(() => cb(null, job.n * 2)); else cb(null, job.n * 2); }, 4);
const pw = fastq.promise(async (n: number) => { await null; return n + 1; }, 2);
q.error((e: any, job: any) => { if (e) acc += job.n & 1; });
for (let i = 0; i < 60000; i++) { q.push({ n: i }, (e, r) => { done++; if (!e) order = (Math.imul(order, 31) + (r ?? 0)) | 0; }); if (i % 10000 == 0) { q.pause(); acc += q.length(); q.resume(); } if (i % 7 == 0) q.unshift({ n: -i }, () => { done++; }); }
q.drain = () => { pw.push(1); Promise.all([pw.push(done), pw.push(order & 1023), pw.drained()]).then(r => { console.log("agree", agree, "acc", acc, "done", done, "order", order, "hash", h, r[0], r[1], q.idle(), q.running()); }); };
