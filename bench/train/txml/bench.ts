// txml: parse generated XML (attributes, CDATA, comments, self-closing, entities left as text), simplify, filter by
// class / id and stringify back.
import { parse, simplify, stringify, filter, getElementsByClassName, getElementById, toContentString } from "txml";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function el(d: number): string { const t = word(); let a = ""; for (let i = 0; i < rnd(3); i++) a += " " + word() + '="' + rnd(100) + '"'; if (rnd(4) == 0) a += ' class="' + word() + '"'; if (rnd(6) == 0) a += ' id="n' + rnd(50) + '"'; if (d > 3 || rnd(5) == 0) return "<" + t + a + "/>"; let s = "<" + t + a + ">"; for (let i = 0; i < 1 + rnd(4); i++) switch (rnd(5)) { case 0: s += word() + " " + rnd(99); break; case 1: s += "<![CDATA[" + word() + " < " + word() + "]]>"; break; case 2: s += "<!-- " + word() + " -->"; break; default: s += el(d + 1); } return s + "</" + t + ">"; }
let h = 29, nodes = 0;
for (let i = 0; i < 8000; i++) {
  const xml = '<?xml version="1.0"?>' + el(0);
  const dom = parse(xml, { keepComments: rnd(2) == 0 });
  const out = stringify(dom); h = hash(h, out);
  const s = simplify(dom); h = hash(h, JSON.stringify(s));
  const f = filter(dom, (n: any) => n.tagName == "alpha" || n.tagName == "beta"); nodes += f.length;
  const c = getElementsByClassName(xml, words[rnd(words.length)]); nodes += c.length;
  const byId = getElementById(xml, "n" + rnd(50)); if (byId) { nodes++; h = hash(h, toContentString(byId)); }
  if (i % 800 == 0) console.log(out.length, f.length, c.length, out.slice(0, 80));
}
console.log("nodes", nodes, "hash", h);
