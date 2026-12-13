// @lezer/javascript + @lezer/common + @lezer/highlight: parse generated JavaScript / TypeScript / JSX with the LR parser,
// walk the syntax trees with cursors, resolve positions, parse incrementally after edits and highlight the code.
import { parser } from "@lezer/javascript";
import { TreeFragment, NodeProp } from "@lezer/common";
import { highlightTree, classHighlighter, tags, tagHighlighter } from "@lezer/highlight";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const id = () => word() + rnd(50);
function expr(d: number): string { if (d > 3) return rnd(2) ? id() : String(rnd(1000)); switch (rnd(10)) { case 0: return expr(d + 1) + " + " + expr(d + 1); case 1: return id() + "(" + expr(d + 1) + ", " + expr(d + 1) + ")"; case 2: return "(" + id() + " => " + expr(d + 1) + ")"; case 3: return "[" + expr(d + 1) + ", ..." + id() + "]"; case 4: return "({ " + id() + ": " + expr(d + 1) + ", [" + id() + "]: 1 })"; case 5: return id() + "." + id() + "?.[" + expr(d + 1) + "]"; case 6: return expr(d + 1) + " ? " + expr(d + 1) + " : '" + word() + "'"; case 7: return "`" + word() + "${" + expr(d + 1) + "}`"; case 8: return "/" + word() + "[a-z]+/gi.test(" + id() + ")"; default: return "await " + id() + "." + id() + "(" + rnd(9) + ")"; } }
function stmt(d: number): string { switch (rnd(8)) { case 0: return "const " + id() + " = " + expr(0) + ";"; case 1: return "if (" + expr(1) + ") { " + stmt(d + 1) + " } else { " + stmt(d + 1) + " }"; case 2: return "for (let i = 0; i < " + rnd(99) + "; i++) { " + stmt(d + 1) + " }"; case 3: return "return " + expr(0) + ";"; case 4: return "try { " + stmt(d + 1) + " } catch (e) { throw new Error(" + expr(2) + "); }"; case 5: return "for (const [k, v] of " + id() + ") " + id() + "(k, v); // " + word(); case 6: return "/* " + word() + " */ while (" + id() + " > 1) { " + id() + "--; }"; default: return id() + " = " + expr(0) + ";"; } }
function program(ts: boolean): string { let s = "import { " + id() + " } from \"" + word() + "\";\n"; const n = 5 + rnd(6); for (let i = 0; i < n; i++) s += (rnd(3) == 0 ? "export class " + id().toUpperCase() + " extends Base { static x = 1; #p = 2; get v() { return this.#p; } async m(a, b = 2, ...rest) { " + stmt(0) + " } }" : ts ? "function " + id() + "<T extends object>(a: T, b?: number): Promise<T[]> { " + stmt(0) + " }\ninterface I" + i + " { a: string; b?: number[] }" : "async function " + id() + "(a, { b, c = 3 }, [d]) { " + stmt(0) + " " + stmt(0) + " return <div className=\"" + word() + "\">{a}<br/></div>; }") + "\n"; return s; }
const tsParser = parser.configure({ dialect: "ts" }), jsxParser = parser.configure({ dialect: "jsx" }), custom = tagHighlighter([{ tag: tags.keyword, class: "kw" }, { tag: [tags.string, tags.regexp], class: "str" }, { tag: tags.function(tags.variableName), class: "fn" }, { tag: tags.comment, class: "c" }]);
let h = 192, nodes = 0, errs = 0, spans = 0, reused = 0;
for (let i = 0; i < 150; i++) {
  const ts = i % 2 == 0, p = ts ? tsParser : jsxParser, src = program(ts), tree = p.parse(src); const kinds: Record<string, number> = {};
  const c = tree.cursor(); do { nodes++; kinds[c.name] = (kinds[c.name] ?? 0) + 1; if (c.type.isError) errs++; } while (c.next());
  let cls = 0; highlightTree(tree, i % 3 ? classHighlighter : custom, (from, to, c2) => { spans++; cls = (Math.imul(cls, 31) + from + to + c2.length) | 0; });
  const pos = rnd(src.length), node = tree.resolveInner(pos, -1); let depth = 0; for (let n: any = node; n; n = n.parent) depth++; const fnNode = tree.topNode.getChild("FunctionDeclaration") ?? tree.topNode.firstChild!, closed = node.type.prop(NodeProp.closedBy);
  const at = src.indexOf(";", pos) + 1 || src.length, ins = " let " + id() + " = " + rnd(99) + ";", src2 = src.slice(0, at) + ins + src.slice(at), frags = TreeFragment.applyChanges(TreeFragment.addTree(tree), [{ fromA: at, toA: at, fromB: at, toB: at + ins.length }]), tree2 = p.parse(src2, frags), full = p.parse(src2); if (tree2.toString() === full.toString()) reused++;
  h = hash(h, tree.length + ":" + Object.keys(kinds).length + ":" + (kinds.VariableDefinition ?? 0) + ":" + (kinds.ArrowFunction ?? 0) + ":" + cls + ":" + node.name + depth + ":" + fnNode.name + fnNode.to + ":" + (closed ? closed.join() : "") + ":" + tree2.length + ":" + tree.toString().length);
}
console.log("nodes", nodes, "errors", errs, "spans", spans, "incremental same", reused, "hash", h);
