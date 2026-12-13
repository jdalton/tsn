// decamelize: camelCase / PascalCase identifiers with acronyms and digits to snake / kebab / spaced, with and without
// preserveConsecutiveUppercase.
import decamelize from "decamelize";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function ident(): string { let s = ""; const n = 1 + rnd(5); for (let i = 0; i < n; i++) { const w = word(); const k = rnd(6); s += k == 0 ? w.toUpperCase() : (i == 0 && rnd(2) == 0) ? w : w[0].toUpperCase() + w.slice(1); if (rnd(5) == 0) s += rnd(100); } return s; }
const seps = ["_", "-", " ", "", "__"];
let h = 7, len = 0;
for (let i = 0; i < 200000; i++) {
  const id = ident(), sep = seps[rnd(seps.length)], p = rnd(2) == 0;
  const out = decamelize(id, { separator: sep, preserveConsecutiveUppercase: p });
  h = hash(h, out); len += out.length;
  if (i % 20000 == 0) console.log(id, "->", JSON.stringify(out));
}
console.log("hash", h, "len", len);
