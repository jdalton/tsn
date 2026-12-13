// recast + ast-types: parse generated JavaScript keeping the original formatting, rewrite the tree with visitors and builders
// (rename identifiers, wrap returns, var to let, add statements), and print it back both reusing the source and pretty-printed.
import * as recastNs from "recast";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let uq = 0; const id = () => word() + rnd(50), uid = () => word() + "_" + uq++;
function expr(d: number): string { if (d > 3) return rnd(2) ? id() : String(rnd(1000)); switch (rnd(9)) { case 0: return expr(d + 1) + " + " + expr(d + 1); case 1: return id() + "(" + expr(d + 1) + ", " + expr(d + 1) + ")"; case 2: return "(" + id() + " => " + expr(d + 1) + ")"; case 3: return "[" + expr(d + 1) + ", ..." + id() + "]"; case 4: return "({ " + id() + ": " + expr(d + 1) + ", [" + id() + "]: 1 })"; case 5: return id() + "." + id() + "[" + expr(d + 1) + "]"; case 6: return expr(d + 1) + " ? " + expr(d + 1) + " : '" + word() + "'"; case 7: return "`" + word() + "${" + expr(d + 1) + "}`"; default: return "new " + id() + "." + id() + "(" + rnd(9) + ")"; } }
function stmt(d: number): string { switch (rnd(8)) { case 0: return "const " + uid() + " = " + expr(0) + ";"; case 1: return "if (" + expr(1) + ") { " + stmt(d + 1) + " } else { " + stmt(d + 1) + " }"; case 2: return "for (let i = 0; i < " + rnd(99) + "; i++) { " + stmt(d + 1) + " }"; case 3: return "return " + expr(0) + ";"; case 4: return "try { " + stmt(d + 1) + " } catch (e) { throw new Error(" + expr(2) + "); }"; case 5: return "for (const [k, v] of " + id() + ") " + id() + "(k, v);"; case 6: return "while (" + id() + " > 1) { " + id() + "--; if (" + id() + ") break; }"; default: return "var " + uid() + " = function () { return " + expr(0) + "; };"; } }
function program(): string { let s = ""; const n = 4 + rnd(6); for (let i = 0; i < n; i++) s += (rnd(3) == 0 ? "// " + word() + "\nclass " + uid().toUpperCase() + " extends Base {\n  constructor(a) { super(a); this.a = a; }\n  get v() { return this.a; }\n  m(a, b = 2, ...rest) { " + stmt(0) + " }\n}" : "/** " + word() + " */\nfunction " + uid() + "(a, { b, c = 3 }, [d]) {\n  " + stmt(0) + "\n  " + stmt(0) + "\n  " + stmt(0) + "\n}") + "\n\n"; return s; }
const recast: any = (recastNs as any).default ?? recastNs, b = recast.types.builders, n = recast.types.namedTypes;
let h = 195, bytes = 0, changed = 0, nodes = 0;
for (let i = 0; i < 85; i++) {
  const src = program(), ast = recast.parse(src, i % 4 == 0 ? { sourceFileName: "in.js" } : undefined);
  const same = recast.print(ast).code === src ? 1 : 0;
  recast.visit(ast, {
    visitIdentifier(path: any) { nodes++; if (path.node.name.startsWith("alpha") && !n.MemberExpression.check(path.parent.node)) { path.node.name = "A_" + path.node.name; changed++; } this.traverse(path); },
    visitVariableDeclaration(path: any) { if (path.node.kind == "var") { path.node.kind = "let"; changed++; } this.traverse(path); },
    visitReturnStatement(path: any) { if (path.node.argument && i % 2 == 0) { path.get("argument").replace(b.callExpression(b.identifier("wrap"), [path.node.argument])); changed++; } return false; },
    visitFunctionDeclaration(path: any) { path.get("body", "body").unshift(b.expressionStatement(b.callExpression(b.memberExpression(b.identifier("console"), b.identifier("log")), [b.literal(path.node.id.name)]))); this.traverse(path); },
    visitClassDeclaration(path: any) { path.insertAfter(b.expressionStatement(b.assignmentExpression("=", b.memberExpression(path.node.id, b.identifier("tag")), b.literal(i)))); this.traverse(path); },
  });
  const out = recast.print(ast, { quote: "single", tabWidth: 2 }), pretty = recast.prettyPrint(ast, { tabWidth: 4, trailingComma: true, quote: "double" }).code, again = recast.parse(pretty).program.body.length;
  const res = i % 4 == 0 ? recast.print(ast, { sourceMapName: "out.js.map" }) : null;
  bytes += out.code.length + pretty.length; h = hash(hash(h, out.code), pretty + same + ":" + again + ":" + (res && res.map ? res.map.mappings.length : 0));
}
console.log("bytes", bytes, "changed", changed, "identifiers", nodes, "hash", h);
