// regexp-tree + regjsparser + jsesc + randexp + ret (safe-regex2's parser): parse generated regular expressions to ASTs,
// transform / optimize / regenerate them, escape strings for JS output, and generate matching strings from patterns.
import regexpTreeNs from "regexp-tree";
import regjsNs from "regjsparser";
import jsescNs from "jsesc";
import RandExpNs from "randexp";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const regexpTree: any = (regexpTreeNs as any).default ?? regexpTreeNs, regjs: any = (regjsNs as any).default ?? regjsNs, jsesc: any = (jsescNs as any).default ?? jsescNs, RandExp: any = (RandExpNs as any).default ?? RandExpNs;
const atoms = ["a", "b+", "[a-z]", "[^0-9_]", "\\d{2,4}", "\\w*?", "(?:x|y|zz)", "(foo|bar)", ".", "\\s", "[A-Fa-f0-9]{2}", "\\u0041", "\\.", "(?=q)", "(?!r)", "\\bw", "[\\w-]+", "(a(b(c)))", "\\x41", "e?", "(?<n>\\d+)", "[aaab]", "(?:(?:k))", "o{1,}", "p{0,1}", "\\/", "\\t"];
function pattern(): string { let s = rnd(4) == 0 ? "^" : ""; const n = 2 + rnd(7); for (let i = 0; i < n; i++) { s += atoms[rnd(atoms.length)]; if (rnd(6) == 0) s += "|"; } if (s.endsWith("|")) s += "z"; let first = true; s = s.replace(/\(\?<n>/g, m => { if (first) { first = false; return m; } return "(?:"; }); return s + (rnd(4) == 0 ? "$" : ""); }
function countNodes(n: any): number { if (!n || typeof n != "object") return 0; let c = n.type ? 1 : 0; for (const k in n) { const v = n[k]; if (Array.isArray(v)) for (const x of v) c += countNodes(x); else if (v && typeof v == "object" && k != "loc" && k != "range") c += countNodes(v); } return c; }
let h = 169, nodes = 0, bytes = 0, acc = 0; let sd = 7;
for (let i = 0; i < 1000; i++) {
  const p = pattern(), flags = ["", "i", "g", "gi", "m", "u"][i % 6], lit = "/" + p + "/" + flags;
  const ast = regexpTree.parse(lit), gen = regexpTree.generate(ast), opt = regexpTree.optimize(lit).toString(), compat = i % 4 == 0 ? regexpTree.compatTranspile(lit).toString() : "";
  let chars = 0; regexpTree.traverse(ast, { Char(path: any) { chars++; if (path.node.kind == "simple" && path.node.value == "a") acc++; }, Group: { pre() { acc += 2; } } });
  const tr = regexpTree.transform(lit, { Quantifier(path: any) { if (path.node.kind == "+") { path.node.kind = "Range"; path.node.from = 1; path.node.to = undefined; } }, Char(path: any) { if (path.node.value == "b" && path.node.kind == "simple") path.node.value = path.node.symbol = "B"; } }).toString();
  const ast2 = regjs.parse(p, flags.replace("g", "").replace("m", ""), { namedGroups: true, lookbehind: true });
  nodes += countNodes(ast) + countNodes(ast2); bytes += gen.length + opt.length + tr.length + compat.length;
  const esc = jsesc(p + "é\n\t\"'" + String.fromCharCode(0x4e00 + i % 500) + "😀", { quotes: i % 2 ? "single" : "double", wrap: true, es6: i % 3 == 0, minimal: i % 5 == 0 }) + jsesc({ k: [p, i, new Map([[1, "x"]]), new Set([p])] }, { compact: i % 2 == 0, json: false, numbers: "hexadecimal" });
  if (i % 3 == 0) { const r = new RandExp(new RegExp(p.replace("(?<n>", "(").replace(/\(\?[=!][a-z]\)/g, ""), flags.includes("i") ? "i" : "")); r.max = 4; r.randInt = (a: number, b: number) => { sd = (Math.imul(sd, 1103515245) + 12345) >>> 0; return a + (sd >>> 8) % (b - a + 1); }; const g = r.gen(); bytes += g.length; h = hash(h, g); }
  h = hash(hash(h, gen + opt + tr + compat), esc + chars);
}
console.log("nodes", nodes, "bytes", bytes, "acc", acc, "hash", h);
