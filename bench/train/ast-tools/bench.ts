// acorn-walk + esquery + estraverse (with acorn as the parser): walk generated programs with the simple / ancestor / full
// walkers, query them with CSS-like selectors and rewrite them with estraverse.replace.
import * as acorn from "acorn";
import * as walk from "acorn-walk";
import esqueryNs from "esquery";
import estraverseNs from "estraverse";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const esquery: any = (esqueryNs as any).default ?? esqueryNs, estraverse: any = (estraverseNs as any).default ?? estraverseNs;
let uq = 0; const id = () => word() + rnd(50), uid = () => word() + "_" + uq++;
function expr(d: number): string { if (d > 3) return rnd(2) ? id() : String(rnd(1000)); switch (rnd(9)) { case 0: return expr(d + 1) + " + " + expr(d + 1); case 1: return id() + "(" + expr(d + 1) + ", " + expr(d + 1) + ")"; case 2: return "(" + id() + " => " + expr(d + 1) + ")"; case 3: return "[" + expr(d + 1) + ", ..." + id() + "]"; case 4: return "({ " + id() + ": " + expr(d + 1) + ", [" + id() + "]: 1 })"; case 5: return id() + "." + id() + "?.[" + expr(d + 1) + "]"; case 6: return expr(d + 1) + " ? " + expr(d + 1) + " : '" + word() + "'"; case 7: return "`" + word() + "${" + expr(d + 1) + "}`"; default: return "new " + id() + "." + id() + "(" + rnd(9) + ")"; } }
function stmt(d: number): string { switch (rnd(8)) { case 0: return "const " + uid() + " = " + expr(0) + ";"; case 1: return "if (" + expr(1) + ") { " + stmt(d + 1) + " } else { " + stmt(d + 1) + " }"; case 2: return "for (let i = 0; i < " + rnd(99) + "; i++) { " + stmt(d + 1) + " }"; case 3: return "return " + expr(0) + ";"; case 4: return "try { " + stmt(d + 1) + " } catch (e) { throw new Error(" + expr(2) + "); }"; case 5: return "for (const [k, v] of " + id() + ") " + id() + "(k, v);"; case 6: return "while (" + id() + " > 1) { " + id() + "--; if (" + id() + ") break; }"; default: return id() + " = " + expr(0) + ";"; } }
function program(): string { let s = ""; const n = 4 + rnd(6); for (let i = 0; i < n; i++) s += (rnd(3) == 0 ? "class " + uid().toUpperCase() + " extends Base { static x = 1; #p = 2; get v() { return this.#p; } async m(a, b = 2, ...rest) { " + stmt(0) + " } }" : "async function " + uid() + "(a, { b, c = 3 }, [d]) { " + stmt(0) + " " + stmt(0) + " " + stmt(0) + " }") + "\n"; return s; }
const sels = ["Identifier[name=/^a/]", "CallExpression > MemberExpression.callee", "FunctionDeclaration:has(ReturnStatement)", ":function > BlockStatement > :statement:first-child", "Literal[value>500]", "IfStatement .consequent ThrowStatement", "VariableDeclarator[init.type='ArrowFunctionExpression']", ":not(Identifier):not(Literal):nth-child(2)", "BinaryExpression[operator='+'] > Literal ~ Identifier", "ClassDeclaration MethodDefinition[kind='get'], TemplateLiteral"].map(s => esquery.parse(s));
let h = 170, nodes = 0, hits = 0, acc = 0;
for (let i = 0; i < 260; i++) {
  const ast: any = acorn.parse(program(), { ecmaVersion: 2022, sourceType: "module", allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true });
  const names: Record<string, number> = {}; let calls = 0, depth = 0, full = 0;
  walk.simple(ast, { Identifier(n: any) { names[n.name] = (names[n.name] ?? 0) + 1; }, CallExpression() { calls++; }, Literal(n: any) { if (typeof n.value == "number") acc += n.value & 3; } });
  walk.ancestor(ast, { ReturnStatement(_n: any, anc: any[]) { depth += anc.length; }, AwaitExpression(_n: any, _st: any, anc: any[]) { depth += anc.filter(a => a.type == "BlockStatement").length; } } as any);
  walk.full(ast, () => { full++; }); const found = walk.findNodeAt(ast, undefined, undefined, (t: string) => t == "ForStatement"), around = walk.findNodeAround(ast, 40);
  let q = 0; for (const s of sels) q += esquery.match(ast, s).length; hits += q;
  let lits = 0; const out = estraverse.replace(ast, { enter(n: any, parent: any) { if (n.type == "Literal" && typeof n.value == "number") { lits++; return { type: "Literal", value: n.value + 1, raw: String(n.value + 1) }; } if (n.type == "IfStatement" && parent.type == "BlockStatement" && n.test.type == "Identifier") return estraverse.VisitorOption.Skip; }, leave(n: any) { if (n.type == "BinaryExpression" && n.left.type == "Literal" && n.right.type == "Literal" && typeof n.left.value == "number" && typeof n.right.value == "number") return { type: "Literal", value: n.left.value + n.right.value }; }, fallback: "iteration" });
  let after = 0; estraverse.traverse(out, { enter() { after++; }, fallback: "iteration" });
  nodes += full; h = hash(h, Object.keys(names).length + ":" + calls + ":" + depth + ":" + full + ":" + q + ":" + lits + ":" + after + ":" + (found ? found.node.start : -1) + ":" + (around ? around.node.type : ""));
}
console.log("nodes", nodes, "hits", hits, "acc", acc, "hash", h);
