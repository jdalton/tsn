// acorn-loose: the error-tolerant parser over generated JavaScript with injected syntax errors (missing brackets,
// stray tokens, cut statements); node counts and a hash of the tree.
import { parse } from "acorn-loose";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function expr(d: number): string { switch (rnd(d > 2 ? 3 : 9)) { case 0: return word(); case 1: return String(rnd(1000)); case 2: return JSON.stringify(word()); case 3: return expr(d + 1) + " " + ["+", "-", "*", "&&", "===", "??"][rnd(6)] + " " + expr(d + 1); case 4: return word() + "(" + expr(d + 1) + ", " + expr(d + 1) + ")"; case 5: return "[" + expr(d + 1) + ", " + expr(d + 1) + "]"; case 6: return "{ " + word() + ": " + expr(d + 1) + " }"; case 7: return "(" + word() + ") => " + expr(d + 1); default: return word() + "." + word() + "[" + expr(d + 1) + "]"; } }
function stmt(d: number): string { switch (rnd(d > 1 ? 3 : 7)) { case 0: return "let " + word() + " = " + expr(0) + ";"; case 1: return expr(0) + ";"; case 2: return "return " + expr(0) + ";"; case 3: return "if (" + expr(0) + ") { " + stmt(d + 1) + " } else " + stmt(d + 1); case 4: return "for (let i = 0; i < " + rnd(9) + "; i++) { " + stmt(d + 1) + " " + stmt(d + 1) + " }"; case 5: return "function " + word() + "(a, b) { " + stmt(d + 1) + " " + stmt(d + 1) + " }"; default: return "class " + word() + " { m() { " + stmt(d + 1) + " } }"; } }
function breakIt(s: string): string { const k = rnd(s.length + 1); switch (rnd(5)) { case 0: return s.slice(0, k) + s.slice(k + 1); case 1: return s.slice(0, k) + [")", "}", "]", "(", "{", ";", "=>", "@"][rnd(8)] + s.slice(k); case 2: return s.slice(0, k); default: return s; } }
function walk(n: any, c: Map<string, number>): number { if (!n || typeof n != "object") return 0; if (Array.isArray(n)) { let t = 0; for (const x of n) t += walk(x, c); return t; } let t = 0; if (typeof n.type == "string") { c.set(n.type, (c.get(n.type) || 0) + 1); t = 1; } for (const k in n) if (k != "loc" && k != "start" && k != "end") t += walk(n[k], c); return t; }
const counts = new Map<string, number>(); let nodes = 0, h = 19;
for (let i = 0; i < 1500; i++) {
  let src = ""; for (let j = 0; j < 3 + rnd(6); j++) src += breakIt(stmt(0)) + "\n";
  const ast = parse(src, { ecmaVersion: "latest" }); nodes += walk(ast, counts);
  h = hash(h, JSON.stringify(ast, (k, v) => (k == "start" || k == "end" ? undefined : v)));
  if (i % 150 == 0) console.log(i, (ast as any).body.length, (ast as any).body.map((s: any) => s.type).join(","));
}
console.log("nodes", nodes, "hash", h);
console.log([...counts].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => k + "=" + v).join(" "));
