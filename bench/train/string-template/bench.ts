// string-template: named and positional placeholders, escaped {{braces}}, missing keys, and compiled templates.
import format from "string-template";
import compile from "string-template/compile.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function tpl(): string { let s = ""; for (let i = 0; i < 2 + rnd(6); i++) switch (rnd(6)) { case 0: s += "{" + word() + "} "; break; case 1: s += "{" + rnd(4) + "} "; break; case 2: s += "{{" + word() + "}} "; break; case 3: s += "{missing} "; break; default: s += word() + " "; } return s; }
const ctx: any = {}; for (const w of words) ctx[w] = w.toUpperCase() + rnd(99);
let h = 79, len = 0;
for (let i = 0; i < 120000; i++) {
  const t = tpl(); const out = rnd(2) ? format(t, ctx) : format(t, word(), rnd(9), word(), null);
  h = hash(h, out); len += out.length;
  if (i % 12000 == 0) console.log(JSON.stringify(t), "->", JSON.stringify(out));
}
const fs = Array.from({ length: 50 }, () => compile(tpl()));
for (let i = 0; i < 120000; i++) { const out = fs[rnd(50)](ctx); h = hash(h, out); len += out.length; }
console.log("len", len, "hash", h);
