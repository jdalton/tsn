// glob-to-regexp: generated globs (stars, globstars, ?, [classes], {alternatives}) in plain / extended / globstar modes,
// tested against generated paths.
import globToRegExp from "glob-to-regexp";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function seg(): string { switch (rnd(8)) { case 0: return "*"; case 1: return "**"; case 2: return word() + "?"; case 3: return "[a-m]*"; case 4: return "{" + word() + "," + word() + "}"; case 5: return "*." + ["js", "ts", "md"][rnd(3)]; default: return word(); } }
function glob(): string { let s = rnd(4) == 0 ? "/" : ""; const n = 1 + rnd(4); for (let i = 0; i < n; i++) s += (i ? "/" : "") + seg(); return s; }
function p(): string { let s = rnd(4) == 0 ? "/" : ""; const n = 1 + rnd(5); for (let i = 0; i < n; i++) s += (i ? "/" : "") + word() + (rnd(3) == 0 ? "." + ["js", "ts", "md"][rnd(3)] : ""); return s; }
const paths: string[] = []; for (let i = 0; i < 200; i++) paths.push(p());
let h = 13, hits = 0;
for (let i = 0; i < 10000; i++) {
  const g = glob(), opts = [{}, { extended: true }, { globstar: true }, { extended: true, globstar: true, flags: "i" }][rnd(4)];
  const re = globToRegExp(g, opts); h = hash(h, re.source);
  for (const q of paths) if (re.test(q)) { hits++; h = hash(h, q); }
  if (i % 1000 == 0) console.log(g, JSON.stringify(opts), re.source);
}
console.log("hits", hits, "hash", h);
