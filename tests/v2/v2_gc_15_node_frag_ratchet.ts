export {};
import * as fs from "node:fs";
// Regression test for mixed-size GC heap fragmentation ratchet:
// Interleaved small objects, medium 1..16 KiB buffers, large 40..100 KiB I/O buffers, a rolling ring buffer of
// medium-lived objects, and occasional long-lived objects must NOT shred large free blocks or extend [lo, hi)
// monotonically across rounds.
function peakKb(): number {
  const m = /VmHWM:\s+(\d+)/.exec(fs.readFileSync("/proc/self/status", "utf8"));
  return m ? Number(m[1]) : -1;
}
const stress = (process.env.TSN2_GC_STRESS ?? "") !== "";
const inNode = process.versions.v8 !== undefined;
const N = stress ? 200 : 25_000;
const M = 200;

const ring: any[] = new Array(500);
const perm: any[] = [];
let checksum = 0;
let earlyMs = 0;
let lateMs = 0;
const tStart = Date.now();
let tMid = tStart;

for (let r = 0; r < N; r++) {
  if (r === Math.floor(N / 5)) earlyMs = Date.now() - tStart;
  if (r === Math.floor((N * 4) / 5)) tMid = Date.now();

  // Medium-lived ring-buffer entry (survives minor GCs, dies on later major GCs)
  ring[r % 500] = { id: r, tag: "r-" + r, meta: [r & 255, (r >> 8) & 255] };

  // Occasional long-lived object (tests that high-address blocks aren't pinned)
  if (r % 50 === 0) perm.push({ p: r, k: "p" + r });

  // Small bump allocations + medium 1..16 KiB allocations interleaved
  let s = 0;
  for (let j = 0; j < 20; j++) {
    const o = { a: r + j, b: "x" + (r & 63) + "_" + j };
    s += o.a + o.b.length;
  }
  const med = new Uint8Array(2048 + ((r * 137) & 12287));
  med[0] = r & 255;
  med[med.length - 1] = (r >> 3) & 255;

  // Large >= 32 KiB buffers: 64 KiB I/O buffers + 40..100 KiB chunks
  const io = Buffer.allocUnsafe(65536);
  io[0] = r & 255;
  io[65535] = (r + 1) & 255;
  const big = new Uint8Array(40960 + ((r * 4099) % 61440));
  big[0] = (r + 7) & 255;
  big[big.length - 1] = (r + 13) & 255;

  if (r < M) checksum = (checksum + s + med[0] + med[med.length - 1] + io[0] + io[65535] + big[0] + big[big.length - 1]) | 0;
}
lateMs = Date.now() - tMid;

console.log("checksum", checksum, "perm", perm.length > 0, "ring", ring[0] !== undefined);
const kb = peakKb();
console.log(inNode || (kb > 0 && kb < 160 * 1024) ? "peak rss ok" : "peak rss too high: " + kb + " KiB");
console.log(inNode || stress || lateMs <= earlyMs * 4 + 300 ? "cpu flat ok" : `cpu steepened: early=${earlyMs}ms late=${lateMs}ms`);
