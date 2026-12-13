// css-tree: parse generated style sheets to the detailed AST (selectors, values, at-rule preludes), walk and transform them
// (rename classes, convert px to rem, drop rules), generate CSS again, and match declarations against the CSS syntax lexer.
import * as csstree from "css-tree";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const props = ["color", "background-color", "margin", "padding", "font-size", "display", "transform", "transition", "width", "border-radius", "line-height", "grid-template-columns"];
function value(p: string): string {
  switch (p) {
    case "color": case "background-color": return rnd(3) == 0 ? "#" + (0x100000 + rnd(0xefffff)).toString(16) : rnd(2) == 0 ? "rgb(" + rnd(256) + " " + rnd(256) + " " + rnd(256) + " / ." + rnd(9) + ")" : "var(--" + word() + ", red)";
    case "display": return ["flex", "grid", "block", "none", "inline-wrong"][rnd(5)];
    case "transform": return "translate(" + rnd(100) + "px, " + rnd(50) + "%) rotate(" + rnd(360) + "deg) scale(1." + rnd(9) + ")";
    case "transition": return "opacity ." + rnd(9) + "s ease-in-out, transform 200ms cubic-bezier(.4, 0, .2, 1)";
    case "grid-template-columns": return "repeat(" + (1 + rnd(6)) + ", minmax(" + rnd(200) + "px, 1fr))";
    case "width": return "calc(100% - " + rnd(64) + "px * 2)";
    default: return rnd(64) + "px" + (rnd(3) == 0 ? " " + rnd(4) + "em" : "") + (rnd(9) == 0 ? " !important" : "");
  }
}
function rule(ind: string): string {
  let s = ind + "." + word() + (rnd(3) == 0 ? " > li:nth-child(2n + " + rnd(5) + "):not(." + word() + ")" : rnd(3) == 0 ? ", #" + word() + "::before, a[href^=\"https\" i]" : " ." + word() + ":hover") + " {\n";
  const n = 2 + rnd(7); for (let i = 0; i < n; i++) { const p = props[rnd(props.length)]; s += ind + "  " + p + ": " + value(p) + ";\n"; }
  return s + ind + "}\n";
}
function sheet(n: number): string {
  let s = "@charset \"utf-8\";\n@import url(\"" + word() + ".css\") screen and (min-width: 100px);\n:root {\n"; for (const w of words) s += "  --" + w + ": #" + (0x100 + rnd(0xeff)).toString(16) + ";\n"; s += "}\n";
  for (let i = 0; i < 80; i++) { const k = rnd(8);
    if (k == 0) s += "@media (min-width: " + (300 + rnd(900)) + "px) and (orientation: landscape) {\n" + rule("  ") + rule("  ") + "}\n";
    else if (k == 1) s += "@supports (display: grid) and (not (display: inline-grid)) {\n" + rule("  ") + "}\n";
    else if (k == 2) s += "@keyframes " + word() + n + " {\n  from { opacity: 0; }\n  50% { opacity: ." + rnd(9) + "; }\n  to { opacity: 1; }\n}\n/* " + word() + " */\n";
    else s += rule(""); }
  return s;
}
let h = 70, bytes = 0, nodes = 0, classes = 0, invalid = 0, removed = 0;
const kinds = new Map<string, number>();
for (let i = 0; i < 40; i++) {
  const css = sheet(i);
  const ast = csstree.parse(css, { positions: i % 4 == 0, filename: "s" + i + ".css" });
  csstree.walk(ast, (node: any) => { nodes++; kinds.set(node.type, (kinds.get(node.type) ?? 0) + 1); });
  csstree.walk(ast, { visit: "ClassSelector", enter(node: any) { classes++; node.name = "x-" + node.name; } });
  csstree.walk(ast, { visit: "Dimension", enter(node: any) { if (node.unit === "px") { node.value = String(Number(node.value) / 16); node.unit = "rem"; } } });
  csstree.walk(ast, { visit: "Rule", enter(node: any, item: any, list: any) { if (list && csstree.generate(node.prelude).includes("::before")) { list.remove(item); removed++; } } });
  csstree.walk(ast, { visit: "Declaration", enter(node: any) { const m = csstree.lexer.matchDeclaration(node); if (m.error) { invalid++; h = hash(h, node.property + ":" + String(m.error.message).split("\n")[0]); } } });
  const out = csstree.generate(ast); bytes += out.length; h = hash(h, out);
  if (i % 8 == 0) { const plain = csstree.toPlainObject(csstree.clone(ast)); h = hash(h, JSON.stringify(plain).length + ":" + csstree.generate(csstree.fromPlainObject(plain)).length + ":" + csstree.generate(csstree.parse(".a{b:c}", { context: "stylesheet" }), { sourceMap: false } as any)); }
  const sel = csstree.parse("ul > li:nth-child(2n+1):not(.x)::after, a[b~='c']", { context: "selectorList" }), val = csstree.parse("1px solid rgb(1 2 3 / 50%)", { context: "value" }); h = hash(h, csstree.generate(sel) + csstree.generate(val) + csstree.find(val, (n: any) => n.type === "Function")!.type);
}
console.log("bytes", bytes, "nodes", nodes, "classes", classes, "invalid", invalid, "removed", removed, "hash", h);
for (const k of [...kinds.keys()].sort()) console.log(k, kinds.get(k));
