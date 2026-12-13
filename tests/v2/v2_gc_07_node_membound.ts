export {};
import * as fs from "node:fs";
// Memory stays bounded: 10^7 iterations that make strings (and look them up as dynamic property keys: the intern table is
// weak), arrays, closures, plus Buffers, regular expressions of distinct patterns (weak code cache) and symbols. The peak
// RSS (VmHWM) of v2 must stay under 200 MiB (Node itself peaks near 470 MiB here: its heap grows lazily, so the bound
// is not checked in Node, recognized by process.versions.v8, which v2's process does not have). Under the collector's stress mode (a collection per
// allocation) the loops are short; the printed checksums cover the first M iterations of each loop, the same in both modes.
function peakKb(): number {
  const m = /VmHWM:\s+(\d+)/.exec(fs.readFileSync("/proc/self/status", "utf8"));
  return m ? Number(m[1]) : -1;
}
const stress = (process.env.TSN2_GC_STRESS ?? "") !== "";
const N = stress ? 3000 : 10_000_000;
const M = 3000;
const dict: Record<string, number> = { "k-7": 7, "k-70": 70 };
let acc = 0;
let keep = "";
for (let i = 0; i < N; i++) {
  const s = "k-" + (i % 100000) + "-" + i;          // a fresh string every time
  acc += dict[s] ?? 0;                               // interned as a lookup key, then dead
  const a = [i & 7, s.length];
  a.push(i & 3);
  const f = (x: number) => x + a[0];
  acc += f(a.length) & 1;
  if (i < M && i % 300 === 0) keep += s.length + ",";
  if (i === M - 1) console.log("strings/arrays/closures", acc, keep);
}
let bytes = 0;
for (let i = 0; i < N / 10; i++) {
  const b = Buffer.alloc(256 + (i & 255));
  b[i & 255] = i & 255;
  if (i < M / 10) bytes += b.length + b[i & 255];
}
console.log("buffers", bytes);
let matched = 0;
for (let i = 0; i < N / 100; i++) {
  const re = new RegExp("x" + i + "(?<tail>y+)");
  if (re.test("x" + i + "yy") && i < M / 100) matched++;
}
console.log("regexps", matched);
let syms = 0;
for (let i = 0; i < N / 10; i++) { const sy = Symbol("s" + i); if (sy.description!.length > 1 && i < M / 10) syms++; }
console.log("symbols", syms);
const kb = peakKb();
const inNode = process.versions.v8 !== undefined;
console.log(inNode || (kb > 0 && kb < 200 * 1024) ? "peak rss ok" : "peak rss too high: " + kb + " KiB");
