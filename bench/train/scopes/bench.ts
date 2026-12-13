// espree + eslint-scope: parse generated programs the way ESLint does and analyse their scopes: variables, references,
// through-references, closures and unused declarations.
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let uq = 0; const id = () => word() + rnd(50), uid = () => word() + "_" + uq++;
function expr(d: number): string { if (d > 3) return rnd(2) ? id() : String(rnd(1000)); switch (rnd(9)) { case 0: return expr(d + 1) + " + " + expr(d + 1); case 1: return id() + "(" + expr(d + 1) + ", " + expr(d + 1) + ")"; case 2: return "(" + id() + " => " + expr(d + 1) + ")"; case 3: return "[" + expr(d + 1) + ", ..." + id() + "]"; case 4: return "({ " + id() + ": " + expr(d + 1) + ", [" + id() + "]: 1 })"; case 5: return id() + "." + id() + "[" + expr(d + 1) + "]"; case 6: return expr(d + 1) + " ? " + expr(d + 1) + " : '" + word() + "'"; case 7: return "`" + word() + "${" + expr(d + 1) + "}`"; default: return "new " + id() + "." + id() + "(" + rnd(9) + ")"; } }
function stmt(d: number): string { switch (rnd(8)) { case 0: return "const " + uid() + " = " + expr(0) + ";"; case 1: return "if (" + expr(1) + ") { " + stmt(d + 1) + " } else { " + stmt(d + 1) + " }"; case 2: return "for (let i = 0; i < " + rnd(99) + "; i++) { " + stmt(d + 1) + " }"; case 3: return "return " + expr(0) + ";"; case 4: return "try { " + stmt(d + 1) + " } catch (e) { throw new Error(" + expr(2) + "); }"; case 5: return "for (const [k, v] of " + id() + ") " + id() + "(k, v);"; case 6: return "while (" + id() + " > 1) { " + id() + "--; if (" + id() + ") break; }"; default: return "var " + uid() + " = function () { return " + expr(0) + "; };"; } }
function program(): string { let s = ""; const n = 4 + rnd(6); for (let i = 0; i < n; i++) s += (rnd(3) == 0 ? "// " + word() + "\nclass " + uid().toUpperCase() + " extends Base {\n  constructor(a) { super(a); this.a = a; }\n  get v() { return this.a; }\n  m(a, b = 2, ...rest) { " + stmt(0) + " }\n}" : "/** " + word() + " */\nfunction " + uid() + "(a, { b, c = 3 }, [d]) {\n  " + stmt(0) + "\n  " + stmt(0) + "\n  " + stmt(0) + "\n}") + "\n\n"; return s; }
let h = 196, scopes = 0, vars = 0, refs = 0, unused = 0, through = 0;
for (let i = 0; i < 170; i++) {
  const src = program(), ast = espree.parse(src, { ecmaVersion: 2022, sourceType: i % 2 ? "module" : "script", range: true, loc: i % 3 == 0, comment: true, tokens: i % 5 == 0 });
  const sm = eslintScope.analyze(ast as any, { ecmaVersion: 2022, sourceType: i % 2 ? "module" : "script", childVisitorKeys: (espree as any).VisitorKeys, nodejsScope: i % 4 == 0 });
  let s = "";
  for (const sc of sm.scopes) { scopes++; vars += sc.variables.length; refs += sc.references.length; through += sc.through.length; for (const v of sc.variables) { if (v.references.length == 0 && v.defs.length && v.defs[0].type != "Parameter") unused++; } s += sc.type[0] + sc.variables.length + "." + sc.references.filter(r => r.isWrite()).length + "." + sc.through.length + (sc.isStrict ? "s" : "") + (sc.functionExpressionScope ? "f" : "") + ","; }
  const g = sm.globalScope!, acq = sm.acquire(ast.body[0] as any); s += g.implicit.variables.length + ":" + g.through.map(r => r.identifier.name).sort().slice(0, 5).join() + ":" + (acq ? acq.type : "-") + ":" + sm.getDeclaredVariables(ast.body[ast.body.length - 1] as any).length + ":" + ((ast as any).comments?.length ?? 0) + ":" + ((ast as any).tokens?.length ?? 0);
  h = hash(h, s);
}
console.log("scopes", scopes, "variables", vars, "references", refs, "unused", unused, "through", through, "hash", h);
