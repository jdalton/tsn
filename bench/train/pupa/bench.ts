// pupa: templates with {dotted.paths}, {0} indexes and {{escaped}} HTML placeholders, ignoreMissing and transform.
import pupa from "pupa";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const data: any = { user: { name: "Ann <b>", tags: ["x&y", "z"] }, n: 0 }; for (const w of words) data[w] = { v: w + rnd(9), list: [rnd(9), w] };
function tpl(): string { let s = ""; for (let i = 0; i < 2 + rnd(5); i++) switch (rnd(7)) { case 0: s += "{" + word() + ".v} "; break; case 1: s += "{" + word() + ".list.1} "; break; case 2: s += "{{user.name}} "; break; case 3: s += "{user.tags.0} "; break; case 4: s += "{" + word() + ".nope} "; break; default: s += word() + " "; } return s; }
let h = 83, len = 0, missing = 0;
for (let i = 0; i < 60000; i++) {
  const t = tpl(); let out: string;
  try { out = rnd(2) ? pupa(t, data, { ignoreMissing: true }) : pupa(t, data, { transform: ({ value, key }: any) => (key.endsWith("v") ? String(value).toUpperCase() : value) }); }
  catch (e: any) { missing++; out = e.name; }
  h = hash(h, out); len += out.length;
  if (i % 6000 == 0) console.log(JSON.stringify(t), "->", JSON.stringify(out));
}
console.log(pupa("{0} and {1}", ["a", "b"]));
console.log("len", len, "missing", missing, "hash", h);
