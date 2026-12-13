// yocto-queue: breadth-first searches over generated grid mazes and a job simulation, all through the linked-list queue
// (enqueue, dequeue, peek, size, iteration, drain, clear).
import Queue from "yocto-queue";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const N = 160;
let h = 19, reached = 0, far = 0, served = 0;
for (let round = 0; round < 120; round++) {
  const wall = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) wall[i] = rnd(100) < 30 ? 1 : 0;
  wall[0] = 0;
  const dist = new Int32Array(N * N).fill(-1);
  const q = new Queue<{ x: number; y: number }>();
  q.enqueue({ x: 0, y: 0 }); dist[0] = 0;
  while (q.size > 0) {
    const c = q.dequeue()!; const d = dist[c.y * N + c.x];
    if (d > far) far = d;
    reached++;
    for (let k = 0; k < 4; k++) {
      const x = c.x + (k == 0 ? 1 : k == 1 ? -1 : 0), y = c.y + (k == 2 ? 1 : k == 3 ? -1 : 0);
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const p = y * N + x;
      if (wall[p] || dist[p] >= 0) continue;
      dist[p] = d + 1; q.enqueue({ x, y });
    }
  }
  h = hash(h, String(reached) + ":" + far);
  const jobs = new Queue<string>();
  for (let t = 0; t < 20000; t++) {
    if (rnd(3) != 0) jobs.enqueue(word() + t);
    if (rnd(3) == 0 && jobs.size > 0) { const p = jobs.peek()!; const j = jobs.dequeue()!; if (p === j) served++; h = (h + j.length) | 0; }
    if (t % 5000 == 4999) { let n = 0; for (const j of jobs) n += j.length; h = hash(h, String(n)); for (const j of jobs.drain()) served += j.length & 1; }
  }
  jobs.clear(); served += jobs.size;
}
console.log("reached", reached, "far", far, "served", served, "hash", h);
