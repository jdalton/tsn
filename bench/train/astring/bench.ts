// astring (+ acorn, estraverse): parse generated JavaScript modules (the generator of ../acorn/bench.ts), rewrite the trees
// with estraverse (rename identifiers, fold numeric additions, drop empty statements), print them back to source with
// astring and parse the output again.
import { parse } from "acorn";
import { generate, GENERATOR } from "astring";
import estraverse from "estraverse";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const names = ["alpha", "beta", "gamma", "delta", "count", "items", "result", "value", "index", "total", "node", "state"];
function nm(): string { return names[rnd(names.length)] + rnd(50); }
let uniq = 0;
function dn(): string { return names[rnd(names.length)] + "_" + (uniq++); }
function expr(d: number): string {
  if (d <= 0) { const k = rnd(6); return k == 0 ? String(rnd(1000)) : k == 1 ? '"' + nm() + '"' : k == 2 ? nm() : k == 3 ? rnd(100) + "." + rnd(100) : k == 4 ? "`t${" + nm() + "}x`" : "/a[b-c]+" + rnd(9) + "/gi"; }
  switch (rnd(10)) {
    case 0: return "(" + expr(d - 1) + " + " + expr(d - 1) + ")";
    case 1: return "(" + expr(d - 1) + ") * (" + expr(d - 1) + ")";
    case 2: return nm() + "(" + expr(d - 1) + ", " + expr(d - 1) + ")";
    case 3: return nm() + "." + nm() + "[" + expr(d - 1) + "]";
    case 4: return "(" + expr(d - 1) + " ? " + expr(d - 1) + " : " + expr(d - 1) + ")";
    case 5: return "[" + expr(d - 1) + ", ..." + nm() + "]";
    case 6: return "{ " + nm() + ": " + expr(d - 1) + ", [" + nm() + "]: " + expr(d - 1) + " }";
    case 7: return "((" + dn() + ", " + dn() + ") => (" + expr(d - 1) + "))";
    case 8: return "(typeof " + nm() + "?." + nm() + "(" + expr(d - 1) + "))";
    default: return "(!(" + expr(d - 1) + ") && (" + expr(d - 1) + ") || " + nm() + ")";
  }
}
function stmt(d: number): string {
  switch (rnd(d <= 0 ? 4 : 9)) {
    case 0: return "const " + dn() + " = " + expr(2) + ";";
    case 1: return "let { " + dn() + ", " + dn() + " = 1 } = " + expr(1) + ";";
    case 2: return nm() + " += " + expr(2) + ";";
    case 3: return "return " + expr(2) + ";";
    case 4: return "if (" + expr(1) + ") { " + stmt(d - 1) + " } else { " + stmt(d - 1) + " }";
    case 5: return "for (let i = 0; i < " + rnd(100) + "; i++) { " + stmt(d - 1) + " " + stmt(d - 1) + " }";
    case 6: return "for (const " + dn() + " of " + nm() + ") { " + stmt(d - 1) + " }";
    case 7: return "try { " + stmt(d - 1) + " } catch (e) { " + stmt(d - 1) + " } finally { " + stmt(0) + " }";
    default: return "while (" + expr(1) + ") { " + stmt(d - 1) + " break; }";
  }
}
function unit(): string {
  let s = "import { " + nm() + " as " + dn() + " } from \"./" + nm() + ".js\";\n";
  for (let f = 0; f < 6; f++) {
    s += "export async function " + dn() + "(" + dn() + ", " + dn() + " = 2, ...rest) {\n";
    for (let k = 0; k < 6; k++) s += "  " + stmt(2) + "\n";
    s += "}\n";
  }
  s += "class " + dn() + " extends " + nm() + " {\n  #p = 1;\n  static s = " + expr(1) + ";\n";
  for (let m = 0; m < 4; m++) s += "  " + (m == 1 ? "get " : m == 2 ? "static async " : "") + dn() + "(" + (m == 1 ? "" : nm()) + ") { " + stmt(2) + " " + stmt(1) + " }\n";
  s += "}\n";
  return s;
}
const counts = new Map<string, number>();
let nodes = 0, check = 0, tokens = 0, bytes = 0;
function walk(n: any): void {
  if (Array.isArray(n)) { for (const x of n) walk(x); return; }
  if (!n || typeof n.type !== "string") return;
  nodes++; counts.set(n.type, (counts.get(n.type) ?? 0) + 1);
  if (typeof n.start === "number") check = (check * 31 + n.start + n.end * 7) % 1000000007;
  for (const k in n) { const v = n[k]; if (v && typeof v === "object" && k !== "loc" && k !== "range" && k !== "tokens" && k !== "comments" && k !== "errors" && k !== "extra") walk(v); }
}
let out = 0, folded = 0, renamed = 0, hh = 0;
const custom = Object.assign({}, GENERATOR, { Literal(node: any, state: any) { if (typeof node.value === "string") state.write(JSON.stringify(node.value)); else (GENERATOR as any).Literal(node, state); } });
for (let u = 0; u < 120; u++) {
  const src = unit(); bytes += src.length;
  const ast: any = parse(src, { ecmaVersion: 2022, sourceType: "module" });
  estraverse.replace(ast, { fallback: "iteration", leave(node: any) {
    if (node.type === "Identifier" && node.name.startsWith("alpha")) { renamed++; return { ...node, name: "A_" + node.name.slice(5) }; }
    if (node.type === "BinaryExpression" && node.operator === "+" && node.left.type === "Literal" && node.right.type === "Literal" && typeof node.left.value === "number" && typeof node.right.value === "number") { folded++; return { type: "Literal", value: node.left.value + node.right.value, raw: String(node.left.value + node.right.value), start: node.start, end: node.end }; }
    return undefined; } } as any);
  const code = generate(ast, { indent: u % 2 == 0 ? "  " : "\t", lineEnd: "\n", generator: u % 3 == 0 ? custom : GENERATOR });
  out += code.length; for (let i = 0; i < code.length; i += 3) hh = (Math.imul(hh, 31) + code.charCodeAt(i)) | 0;
  walk(parse(code, { ecmaVersion: 2022, sourceType: "module" }));
  estraverse.traverse(ast, { fallback: "iteration", enter(node: any, parent: any) { if (node.type === "FunctionDeclaration" && parent && parent.type === "ExportNamedDeclaration") tokens++; if (node.type === "ClassBody") return estraverse.VisitorOption.Skip; return undefined; } } as any);
}
console.log("out", out, "folded", folded, "renamed", renamed, "hash", hh);
console.log("bytes", bytes, "nodes", nodes, "tokens", tokens, "check", check);
for (const k of [...counts.keys()].sort()) console.log(k, counts.get(k));
