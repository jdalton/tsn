// css-what + cssom + css: parse generated selectors to token trees and stringify them; parse generated style sheets with
// two CSS object models (rules, media queries, keyframes, declarations), edit them and serialise them again.
import * as cssWhat from "css-what";
import cssomNs from "cssom";
import cssNs from "css";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const cw: any = (cssWhat as any).parse ? cssWhat : (cssWhat as any).default, CSSOM: any = (cssomNs as any).parse ? cssomNs : (cssomNs as any).default, css: any = (cssNs as any).parse ? cssNs : (cssNs as any).default;
const tags = ["div", "span", "a", "li", "p", "input", "section", "h1"], props = ["color", "margin", "padding-left", "font-size", "display", "transform", "background", "border-top-width", "z-index", "content"], vals = ["red", "#0af", "10px 2em", "calc(100% - 4px)", "none", "rotate(45deg) scale(1.2)", "url(\"a b.png\") no-repeat", "1px", "42", "'\\201C'", "rgba(0, 0, 0, .5) !important"];
function simple(): string { let s = rnd(4) ? tags[rnd(tags.length)] : rnd(2) ? "*" : ""; if (rnd(3) == 0) s += "#" + word() + rnd(9); for (let i = rnd(3); i > 0; i--) s += "." + word(); if (rnd(4) == 0) s += "[" + word() + ["", "=\"" + word() + "\"", "^='x'", "$=y i", "~=" + word(), "*=\"a b\""][rnd(6)] + "]"; if (rnd(4) == 0) s += [":hover", ":first-child", ":nth-child(2n+1)", ":not(." + word() + ")", "::before", ":is(a, b > c)", ":nth-last-of-type(odd)"][rnd(7)]; return s || "*"; }
function selector(): string { let s = simple(); for (let i = rnd(4); i > 0; i--) s += [" ", " > ", " + ", " ~ ", ", "][rnd(5)] + simple(); return s; }
function decls(): string { let s = ""; for (let i = 1 + rnd(6); i > 0; i--) s += "  " + props[rnd(props.length)] + ": " + vals[rnd(vals.length)] + ";\n"; return s; }
function sheet(): string { let s = "@charset \"utf-8\";\n/* " + word() + " */\n"; for (let i = 4 + rnd(10); i > 0; i--) { const k = rnd(9); s += k == 0 ? "@media (min-width: " + (300 + rnd(900)) + "px) and (orientation: landscape) {\n" + selector() + " {\n" + decls() + "}\n" + selector() + " {\n" + decls() + "}\n}\n" : k == 1 ? "@keyframes " + word() + " {\n  from { opacity: 0; }\n  " + (10 + rnd(80)) + "% { opacity: .5; " + decls().trim() + " }\n  to { opacity: 1; }\n}\n" : k == 2 ? "@font-face {\n  font-family: \"" + word() + "\";\n  src: url(" + word() + ".woff2) format(\"woff2\");\n}\n" : k == 3 ? "@import url(\"" + word() + ".css\") screen;\n" : selector() + " {\n" + decls() + "}\n"; } return s; }
let h = 261, toks = 0, rules = 0, out = 0;
for (let i = 0; i < 1800; i++) {
  let s = ""; for (let k = 0; k < 8; k++) { const sel = selector(), ast = cw.parse(sel); for (const g of ast) toks += g.length; s += ast.length + ":" + ast.map((g: any[]) => g.map(t => t.type[0] + (t.name ? t.name.length : "")).join("")).join("|") + ":" + cw.stringify(ast) + ";"; }
  const src = sheet(), om = CSSOM.parse(src), n = om.cssRules.length; rules += n; om.insertRule("." + word() + " { top: " + i + "px; }", 0); if (n > 2) om.deleteRule(2); let st = 0; for (let k = 0; k < om.cssRules.length; k++) { const r = om.cssRules[k]; if (r.style) { st += r.style.length; r.style.setProperty("outline", "1px solid", i % 2 ? "important" : ""); if (r.style.getPropertyValue("color")) r.style.removeProperty("color"); } else if (r.cssRules) st += r.cssRules.length * 100; } const o1 = om.toString();
  const ast = css.parse(src, { source: "g" + i + ".css" }), rs = ast.stylesheet.rules; let dc = 0; const walk = (list: any[]) => { for (const r of list) { if (r.declarations) for (const d of r.declarations) if (d.type == "declaration") { dc++; if (d.property == "margin") d.value = "0 auto"; } if (r.rules) walk(r.rules); if (r.keyframes) walk(r.keyframes); } }; walk(rs); const o2 = css.stringify(ast, { indent: " " }), o3 = css.stringify(ast, { compress: true });
  out += o1.length + o2.length + o3.length; h = hash(h, s + n + ":" + st + ":" + o1 + ":" + rs.length + ":" + rs.map((r: any) => r.type[0]).join("") + ":" + dc + ":" + o2.length + ":" + o3 + ":" + (rs[rs.length - 1].position ? rs[rs.length - 1].position.start.line : 0));
}
console.log("tokens", toks, "rules", rules, "out", out, "hash", h);
