// a long-running process with a small, steady live set: objects and strings of every size from 16 bytes to 600 KB replaced at
// random, a bounded table (an LRU) of small entries; its peak RSS should stay near its live data
let seed = 12345;
const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
const size = () => Math.floor(Math.exp(Math.log(16) + (rnd(10000) / 10000) * (Math.log(600000) - Math.log(16))));
const ring: any[] = new Array(400).fill(null);
const lru = new Map<string, { at: number; text: string }>();
let sum = 0;
for (let i = 0; i < 300000; i++) {
  const s = size();
  const v = s > 4096 ? new Uint8Array(s).fill(i & 255) : "x".repeat(s) + i;
  ring[rnd(ring.length)] = { v, more: [i, "k" + i, { a: i }] };
  lru.set("key" + rnd(8000), { at: i, text: "entry " + i + " " + "y".repeat(rnd(200)) });
  if (lru.size > 5000) lru.delete(lru.keys().next().value!);
  const r = ring[rnd(ring.length)];
  sum = (sum + (r ? (typeof r.v === "string" ? r.v.length : r.v[0]) : 0)) % 1000003;
}
console.log("checksum", sum);
