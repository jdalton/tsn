// fast-levenshtein: edit distances between generated words, phrases and long strings used to
// find nearest dictionary words and to cluster near-duplicates.
import levenshtein from "fast-levenshtein";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function typo(s: string): string { const k = rnd(4), p = rnd(s.length); return k == 0 ? s.slice(0, p) + s.slice(p + 1) : k == 1 ? s.slice(0, p) + "x" + s.slice(p) : k == 2 ? s.slice(0, p) + "q" + s.slice(p + 1) : s.slice(0, p) + s.slice(p + 1, p + 2) + s.slice(p, p + 1) + s.slice(p + 2); }
const dict: string[] = [];
for (let i = 0; i < 400; i++) dict.push(word() + (rnd(2) == 0 ? word() : "") + (rnd(3) == 0 ? rnd(100) : ""));
let h = 25, acc = 0, exact = 0;
for (let i = 0; i < 5000; i++) {
  const q = typo(typo(dict[rnd(dict.length)]));
  let best = 1e9, bw = "";
  for (const w of dict) { const d = levenshtein.get(q, w); if (d < best || (d == best && w < bw)) { best = d; bw = w; } }
  acc += best; if (best == 0) exact++; h = hash(h, bw);
}
for (let i = 0; i < 300; i++) {
  let a = "", b = ""; const n = 20 + rnd(60);
  for (let k = 0; k < n; k++) { const w = word(); a += w + " "; b += (rnd(5) == 0 ? typo(w) : w) + (rnd(9) == 0 ? "" : " "); }
  acc += levenshtein.get(a, b) + levenshtein.get(a, a) + levenshtein.get("", b) + levenshtein.get(a.slice(0, 40), "é" + b.slice(0, 40) + "ü");
}
console.log("acc", acc, "exact", exact, "hash", h);
