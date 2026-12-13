// peggy: the PEG parser generator — parse generated grammars (rules, actions, predicates, labels, repetitions), run
// the compiler passes (checks, bytecode generation) and emit parser source text. The emitted parsers are not run.
import peggyNs from "peggy";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const peggy: any = (peggyNs as any).generate ? peggyNs : (peggyNs as any).default;
const id = () => word()[0].toUpperCase() + word().slice(1) + rnd(50);
function prim(names: string[], d: number): string { const k = rnd(d > 1 ? 5 : 9); switch (k) { case 0: return "\"" + word() + "\"" + (rnd(4) == 0 ? "i" : ""); case 1: return "[a-z" + (rnd(2) ? "0-9_" : "A-Z") + "]" + ["", "+"][rnd(2)]; case 2: return names[rnd(names.length)]; case 3: return "$" + names[rnd(names.length)] + "+"; case 4: return "!\"" + word() + "\" ."; case 5: return "(" + prim(names, d + 1) + " / " + prim(names, d + 1) + ")"; case 6: return "(" + prim(names, d + 1) + ")|" + (1 + rnd(3)) + ".., \",\"|"; case 7: return "&{ return options.flag" + rnd(9) + "; } " + names[rnd(names.length)]; default: return "(\"(\" _ " + names[rnd(names.length)] + " _ \")\")"; } }
function expr(names: string[], _d: number): string { const n = 1 + rnd(3), labels = ["a", "b", "c"]; let s = "", used: string[] = []; const act = rnd(3) != 0; for (let i = 0; i < n; i++) { const lab = act && rnd(3) != 0; if (lab) used.push(labels[i]); s += (i ? " _ " : "") + (lab ? labels[i] + ":" : "") + prim(names, 0); } return s + (act ? " { return { type: \"" + word() + "\", v: [" + used.join(", ") + "], at: location().start.offset, t: text() }; }" : ""); }
function grammar(i: number): string { const names = Array.from({ length: 6 + rnd(10) }, id); let s = "{{ const seen = new Map(); }}\n{ let depth = 0; }\n" + "Start \"start " + i + "\" = _ v:" + names[0] + " _ { return v; }\n"; names.forEach((n, j) => { const later = names.slice(j + 1).concat(["Leaf"]); s += n + (rnd(4) == 0 ? " \"" + word() + "\"" : "") + "\n  = " + expr(later, 0) + "\n  / " + expr(later, 1) + "\n"; }); return s + "Leaf = $[a-z]+ / [0-9]+ { return +text(); }\n_ \"whitespace\" = [ \\t\\n\\r]*\n"; }
let h = 264, rules = 0, out = 0, errs = 0;
for (let i = 0; i < 110; i++) {
  const g = grammar(i);
  try { const ast = peggy.parser.parse(g, { grammarSource: "g" + i + ".peggy" }); rules += ast.rules.length; const src = peggy.generate(g, { output: i % 3 == 0 ? "source-and-map" : "source", format: i % 2 ? "es" : "commonjs", cache: i % 4 == 0, trace: i % 5 == 0, allowedStartRules: ["Start"], grammarSource: "g" + i + ".peggy" }), text = typeof src == "string" ? src : src.toStringWithSourceMap({ file: "g.js" }).code; out += text.length; h = hash(h, ast.rules.length + ":" + text.length + ":" + text.slice(text.length >> 1, (text.length >> 1) + 300)); }
  catch (e: any) { errs++; h = hash(h, "E" + e.name + ":" + String(e.message).slice(0, 80) + (e.location ? e.location.start.line : "")); }
}
try { peggy.generate("A = B\nA = 'x'"); } catch (e: any) { h = hash(h, e.name + e.message + (e.format ? e.format([{ source: undefined, text: "A = B\nA = 'x'" }]).length : 0)); }
console.log("rules", rules, "out", out, "errors", errs, "hash", h);
