// columnify: lay out generated records as aligned text tables (widths, truncation, wrapping, alignment, custom config per column).
import columnify from "columnify";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "the quick brown fox jumps over", "lazy dog", "lorem ipsum dolor sit amet", "x"];
let h = 9, acc = 0;
for (let i = 0; i < 1500; i++) {
  const n = 3 + rnd(12), rows: any[] = [];
  for (let j = 0; j < n; j++) rows.push({ id: i * 100 + j, name: words[rnd(10)], desc: words[rnd(10)] + " " + words[rnd(10)] + " " + words[rnd(10)], price: (rnd(100000) / 100).toFixed(2), tag: rnd(2) ? "ok" : "" });
  const out = columnify(rows, { minWidth: 4, maxWidth: 24 + rnd(16), columnSplitter: rnd(2) ? " | " : "  ", showHeaders: rnd(5) != 0, preserveNewLines: rnd(2) == 0, truncate: rnd(3) == 0, config: { price: { align: "right" }, desc: { maxWidth: 20, truncate: rnd(2) == 0 }, id: { minWidth: 8, dataTransform: (x: string) => "#" + x } } });
  acc += out.length; h = hash(h, out);
}
console.log("acc", acc, "hash", h, columnify({ a: "one", bb: "two three" }));
