// postcss: parse generated style sheets (rules, nested at-rules, declarations, comments, important flags), walk and rewrite
// them with plugins (prefixing, unit conversion, rule removal, variable inlining) and stringify the result.
import postcss from "postcss";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const props = ["color", "background", "margin", "padding", "font-size", "display", "transform", "transition", "width", "border-radius", "user-select", "line-height"];
function value(p: string): string {
  switch (p) {
    case "color": case "background": return rnd(2) == 0 ? "#" + (0x100000 + rnd(0xefffff)).toString(16) : "var(--" + word() + ")";
    case "display": return ["flex", "grid", "block", "none"][rnd(4)];
    case "transform": return "translate(" + rnd(100) + "px, " + rnd(50) + "%) rotate(" + rnd(360) + "deg)";
    case "transition": return "all ." + rnd(9) + "s ease-in-out";
    case "user-select": return "none";
    default: return rnd(64) + "px" + (rnd(3) == 0 ? " " + rnd(4) + "rem" : "") + (rnd(9) == 0 ? " !important" : "");
  }
}
function rule(ind: string): string {
  let s = ind + "." + word() + (rnd(3) == 0 ? " > ." + word() + ":hover" : rnd(3) == 0 ? ", #" + word() + "::before" : "") + " {\n";
  const n = 2 + rnd(7);
  for (let i = 0; i < n; i++) { const p = props[rnd(props.length)]; s += ind + "  " + p + ": " + value(p) + ";\n"; if (rnd(12) == 0) s += ind + "  /* " + word() + " */\n"; }
  return s + ind + "}\n";
}
function sheet(n: number): string {
  let s = "@charset \"utf-8\";\n@import url(\"" + word() + ".css\") screen;\n:root {\n"; for (const w of words) s += "  --" + w + ": #" + (0x100 + rnd(0xeff)).toString(16) + ";\n"; s += "}\n";
  for (let i = 0; i < 80; i++) {
    const k = rnd(8);
    if (k == 0) s += "@media (min-width: " + (300 + rnd(900)) + "px) and (orientation: landscape) {\n" + rule("  ") + rule("  ") + "}\n";
    else if (k == 1) s += "@supports (display: grid) {\n  @media print {\n" + rule("    ") + "  }\n}\n";
    else if (k == 2) s += "@keyframes " + word() + n + " {\n  from { opacity: 0; }\n  50% { opacity: ." + rnd(9) + "; }\n  to { opacity: 1; }\n}\n";
    else s += rule("");
  }
  return s;
}
const prefixer = { postcssPlugin: "prefixer", Declaration(d: any) { if (d.prop == "user-select" || d.prop == "transform") d.cloneBefore({ prop: "-webkit-" + d.prop }); } };
const px2rem = { postcssPlugin: "px2rem", Declaration(d: any) { if (d.value.includes("px")) d.value = d.value.replace(/(\d+)px/g, (_m: string, n: string) => Number(n) / 16 + "rem"); } };
const inline = { postcssPlugin: "inline-vars", Once(root: any) { const vars = new Map<string, string>(); root.walkDecls(/^--/, (d: any) => { vars.set(d.prop, d.value); });
  root.walkDecls((d: any) => { if (d.value.startsWith("var(")) { const v = vars.get(d.value.slice(4, -1)); if (v) d.value = v; } }); } };
const strip = { postcssPlugin: "strip", Comment(c: any) { c.remove(); }, Rule(r: any) { if (r.selector.includes("::before")) r.remove(); }, AtRule: { supports(a: any) { a.replaceWith(a.nodes); } } };
const proc = postcss([prefixer, px2rem, inline, strip]);
let h = 39, bytes = 0, decls = 0, rules = 0, important = 0;
for (let i = 0; i < 120; i++) {
  const css = sheet(i);
  const root = postcss.parse(css, { from: "sheet" + i + ".css" });
  root.walkRules((r) => { rules++; h = hash(h, r.selector); });
  root.walkDecls((d) => { decls++; if (d.important) important++; });
  root.walkAtRules("media", (a) => { h = hash(h, a.params); });
  const out = proc.process(css, { from: undefined }).css;
  bytes += out.length + root.toString().length; h = hash(h, out);
  if (i % 10 == 0) { const r2 = postcss.root(); r2.append(postcss.rule({ selector: ".gen" + i }).append(postcss.decl({ prop: "color", value: "red" }), { prop: "top", value: i + "px" })); r2.prepend(postcss.atRule({ name: "layer", params: word() })); h = hash(h, r2.toString()); }
}
let errs = 0;
for (const bad of ["a { color: red", "a { b: c } }", "@media { a { ", "a { 'x }"]) { try { postcss.parse(bad); } catch (e: any) { errs++; h = hash(h, e.reason + e.line + ":" + e.column); } }
console.log("rules", rules, "decls", decls, "important", important, "bytes", bytes, "errs", errs, "hash", h);
