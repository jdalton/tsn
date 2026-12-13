export {};
import * as fs from "node:fs";
// Generic high-churn fragmentation regression test:
// Simulates 99.9% transient allocation churn (~450 MiB of short-lived objects, arrays, and strings) interleaved
// with steady retained live data (~12 MiB). Under a dedicated copying nursery + bounded old-space span/release,
// peak RSS must remain tightly bounded relative to retained live data and per-round CPU must stay flat.
function peakKb(): number {
  try {
    const m = /VmHWM:\s+(\d+)/.exec(fs.readFileSync("/proc/self/status", "utf8"));
    return m ? Number(m[1]) : -1;
  } catch {
    return -1;
  }
}

const stress = (process.env.TSN2_GC_STRESS ?? "") !== "";
const inNode = process.versions.v8 !== undefined;
const ROUNDS = stress ? 20 : 250;
const CHURN_PER_ROUND = stress ? 200 : 12_000;
const CHECK_ROUNDS = 20;

interface RetainedEntry {
  id: number;
  label: string;
  tags: string[];
  meta: { seq: number; hash: number };
}

const retained: RetainedEntry[] = [];
const index = new Map<string, RetainedEntry>();
let checksum = 0;
let earlyMs = 0;
let lateMs = 0;
const t0 = Date.now();
let tLate = t0;

for (let r = 0; r < ROUNDS; r++) {
  if (r === Math.floor(ROUNDS / 5)) earlyMs = Date.now() - t0;
  if (r === Math.floor((ROUNDS * 4) / 5)) tLate = Date.now();

  // Heavy transient churn (~99.9% mortality): short-lived parsed-record-style objects, strings, arrays
  let roundSum = 0;
  for (let i = 0; i < CHURN_PER_ROUND; i++) {
    const k = "evt_" + r + "_" + (i & 127);
    const payload = `{"r":${r},"i":${i},"v":"${"abcdefghij".repeat((i & 3) + 1)}"}`;
    const rec = { key: k, len: payload.length, nums: [r, i, payload.charCodeAt(0)] };
    roundSum = (roundSum + rec.len + rec.nums[2]) | 0;
  }

  // Steady retained live data (~0.1% survival): ~40 KiB/round -> ~10 MiB over 250 rounds
  for (let j = 0; j < 20; j++) {
    const id = r * 20 + j;
    const label = "item-" + id + "-" + "payload_segment_".repeat(8);
    const entry: RetainedEntry = {
      id,
      label,
      tags: ["t" + (id & 15), "g" + (r & 7), "k" + id],
      meta: { seq: id, hash: (roundSum ^ id) | 0 },
    };
    retained.push(entry);
    index.set("k:" + id, entry);
  }

  // Verify earlier retained entries remain intact after compaction (deterministic over first CHECK_ROUNDS)
  const probe = index.get("k:" + ((r * 7) % retained.length));
  if (r < CHECK_ROUNDS && probe) checksum = (checksum + probe.id + probe.label.length + probe.tags.length) | 0;
}
lateMs = Date.now() - tLate;

let verifySum = 0;
const verifyLim = Math.min(retained.length, CHECK_ROUNDS * 20);
for (let i = 0; i < verifyLim; i += 17) {
  const e = retained[i];
  verifySum = (verifySum + e.id + e.label.charCodeAt(0) + e.meta.seq) | 0;
}
console.log("retained", retained.length > 0, "indexMatch", index.size === retained.length, "checksum", checksum, "verify", verifySum);
const kb = peakKb();
console.log(inNode || kb < 0 || kb < 180 * 1024 ? "peak rss ok" : "peak rss too high: " + kb + " KiB");
console.log(inNode || stress || lateMs <= earlyMs * 4 + 300 ? "cpu flat ok" : `cpu steepened: early=${earlyMs}ms late=${lateMs}ms`);
