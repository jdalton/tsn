// FAILS on v2: build: "a built-in module's namespace object used as a value not supported yet" (less/lib/less/index.js:56; see _min/ns-in-literal). (Node's bundle also fails in the tool: MODULE_NOT_FOUND from a dynamic require.)
// less: compile generated Less stylesheets (variables, mixins with guards, nesting, operations, colour functions, extend,
// loops through recursive mixins, maps, escaping) to CSS, plain and compressed.
import lessNs from "less";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const col = () => "#" + (rnd(0xffffff) | 0x1000000).toString(16).slice(1), unit = () => rnd(40) + ["px", "em", "%", "rem"][rnd(4)];
const decl = () => ["color: " + col(), "margin: " + unit() + " " + unit() + " 0px 0px", "padding: 0 " + unit(), "background: url(\"img/" + word() + ".png\") no-repeat " + col(), "font: bold " + unit() + "/1.5 \"Helvetica Neue\", Arial, sans-serif", "border: 1px solid " + col(), "transform: translate(" + unit() + ", 0) rotate(" + rnd(360) + "deg)", "display: " + ["flex", "block", "none", "grid"][rnd(4)], "width: calc(100% - " + unit() + ")", "transition: all 0." + rnd(9) + "s ease-in-out", "font-weight: " + ["normal", "bold", "700"][rnd(3)], "margin-top: 0.50em", "color: rgb(" + rnd(256) + ", " + rnd(256) + ", " + rnd(256) + ")"][rnd(13)];
const selector = () => ["." + word(), "#" + word() + rnd(9), "a:hover", "ul > li." + word(), "." + word() + " ." + word(), "input[type=\"text\"]", "." + word() + "::before", "h" + (1 + rnd(4)) + ", h" + (1 + rnd(4)), "." + word() + ":nth-child(2n+1)"][rnd(9)];
const less: any = (lessNs as any).default ?? lessNs;
function sheet(): string { let s = "@base: " + col() + ";\n@gap: " + (4 + rnd(20)) + "px;\n@cols: " + (2 + rnd(5)) + ";\n@theme: { primary: " + col() + "; pad: " + unit() + "; }\n.rounded(@r: 4px) { border-radius: @r; -webkit-border-radius: @r; }\n.tone(@c) when (lightness(@c) >= 50%) { color: black; }\n.tone(@c) when (lightness(@c) < 50%) { color: white; }\n.col-loop(@i) when (@i > 0) { .col-@{i} { width: (@i * 100% / @cols); } .col-loop(@i - 1); }\n.col-loop(@cols);\n.base-" + word() + " { " + decl() + "; }\n";
  const n = 8 + rnd(10); for (let i = 0; i < n; i++) { s += selector() + " {\n  " + decl() + ";\n  .rounded(" + rnd(12) + "px);\n  .tone(" + col() + ");\n  background-color: " + ["lighten", "darken", "saturate", "fade", "spin"][rnd(5)] + "(@base, " + rnd(40) + "%);\n  border-color: mix(@base, " + col() + ", " + rnd(100) + "%);\n  margin: (@gap * " + (1 + rnd(4)) + ") (@gap / 2) ~\"calc(100% - @{gap})\";\n  padding: @theme[pad];\n  &:hover { " + decl() + "; color: @theme[primary]; }\n  &-" + word() + " { " + decl() + "; .inner { " + decl() + "; &:extend(." + word() + " all); } }\n  @media (min-width: " + (300 + rnd(900)) + "px) { " + decl() + "; @media (orientation: landscape) { " + decl() + "; } }\n  width: percentage(" + rnd(100) / 100 + "); height: unit(" + rnd(50) + ", em); z-index: if((@cols > 3), 10, 20); content: e(\"'\\201C'\") %(\"%d/%s\", " + rnd(9) + ", \"" + word() + "\");\n}\n"; }
  return s + "@plugin-free: true;\n@selector: ~\"." + word() + "\";\n@{selector} { color: fade(@base, 50%); each(1 2 3, { .m-@{value} { margin: (@value * @gap); } }); }\n"; }
async function main() {
  let h = 201, bytes = 0, errs = 0;
  for (let i = 0; i < 60; i++) {
    const src = sheet() + (i % 20 == 19 ? ".broken { color: @undefined-var; }" : "");
    try { const out = await less.render(src, { compress: i % 3 == 0, math: i % 2 ? "always" : "parens-division", strictUnits: false, filename: "in.less" }); bytes += out.css.length; h = hash(h, out.css + out.imports.length); }
    catch (e: any) { errs++; h = hash(h, e.type + ":" + e.message + ":" + e.line); }
  }
  console.log("bytes", bytes, "errors", errs, "hash", h);
}
main();
