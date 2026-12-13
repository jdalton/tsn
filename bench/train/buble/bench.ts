// buble: compile generated ES2015+ programs down to ES5 (arrow functions, classes, template strings, destructuring, default
// and rest parameters, spread, for-of, shorthand properties, computed keys), with source maps.
import * as bubleNs from "buble";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const buble: any = (bubleNs as any).default ?? bubleNs;
let uq = 0; const id = () => word() + rnd(50), uid = () => word() + "_" + uq++;
function expr(d: number): string { if (d > 3) return rnd(2) ? id() : String(rnd(1000)); switch (rnd(10)) { case 0: return expr(d + 1) + " ** 2 + " + expr(d + 1); case 1: return id() + "(" + expr(d + 1) + ", ..." + id() + ")"; case 2: return "((" + id() + ", " + id() + " = 1) => " + expr(d + 1) + ")"; case 3: return "[" + expr(d + 1) + ", ..." + id() + "]"; case 4: return "({ " + id() + ", [" + id() + " + 'x']: " + expr(d + 1) + ", m() { return this." + id() + "; } })"; case 5: return id() + "." + id() + "[" + expr(d + 1) + "]"; case 6: return expr(d + 1) + " ? " + expr(d + 1) + " : '" + word() + "'"; case 7: return "`" + word() + " ${" + expr(d + 1) + "} and ${" + id() + "}`"; case 8: return "0b101 + 0o17 + " + id(); default: return "new " + id().toUpperCase() + "(..." + id() + ")"; } }
function stmt(d: number): string { switch (rnd(8)) { case 0: return "const { " + uid() + ", " + uid() + ": [" + uid() + ", ..." + uid() + "] = [] } = " + expr(0) + ";"; case 1: return "if (" + expr(1) + ") { let " + uid() + " = " + expr(1) + "; } else { " + stmt(d + 1) + " }"; case 2: return "for (let i = 0; i < " + rnd(99) + "; i++) { fns.push(() => i * " + rnd(9) + "); }"; case 3: return "return " + expr(0) + ";"; case 4: return "for (const item of " + id() + ") { " + id() + "(item); }"; case 5: return "let [" + uid() + ", , " + uid() + " = " + rnd(9) + "] = " + id() + ";"; case 6: return "{ const " + uid() + " = " + expr(0) + "; " + id() + "(" + id() + "); }"; default: return "const " + uid() + " = (" + uid() + " = " + rnd(9) + ", { " + uid() + ", ..." + uid() + " }) => { " + stmt(d + 1) + " };"; } }
function program(): string { let s = ""; const n = 4 + rnd(6); for (let i = 0; i < n; i++) s += (rnd(3) == 0 ? "class " + uid().toUpperCase() + " extends Base {\n  constructor(a, ...rest) { super(a); this.rest = rest; }\n  static create(...args) { return new this(...args); }\n  get v() { return this.a; }\n  m({ a, b = 2 }, [c, d]) { " + stmt(0) + " }\n}" : "function " + uid() + "(a, { b, c = 3 } = {}, ...more) {\n  " + stmt(0) + "\n  " + stmt(0) + "\n  " + stmt(0) + "\n}") + "\n\n"; return s; }
let h = 209, inB = 0, outB = 0, errs = 0;
for (let i = 0; i < 90; i++) {
  const src = program();
  try { const out = buble.transform(src, { transforms: { dangerousForOf: true, dangerousTaggedTemplateString: true, spreadRest: true, modules: false }, objectAssign: "Object.assign", source: "in.js", file: "out.js", target: i % 3 == 0 ? { chrome: 48 } : undefined }); inB += src.length; outB += out.code.length; h = hash(h, out.code + out.map.mappings.length + ":" + out.map.names.length); }
  catch (e: any) { errs++; h = hash(h, String(e.message).slice(0, 60)); }
}
console.log("in", inB, "out", outB, "errors", errs, "hash", h);
