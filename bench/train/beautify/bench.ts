// js-beautify: reformat generated minified JavaScript, CSS and HTML with several option sets (indentation, brace
// style, line wrapping, preserved newlines, inline elements).
import beautifyNs from "js-beautify";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const B: any = (beautifyNs as any).js ? beautifyNs : (beautifyNs as any).default;
const id = () => word() + rnd(40);
function ex(d: number): string { const k = rnd(d > 3 ? 4 : 10); switch (k) { case 0: return String(rnd(1000)); case 1: return id(); case 2: return "'" + word() + "'"; case 3: return "/" + word() + "\\d+/gi.test(" + id() + ")"; case 4: return ex(d + 1) + ["+", "*", "===", "&&", "||", ">>>"][rnd(6)] + ex(d + 1); case 5: return id() + "(" + ex(d + 1) + "," + ex(d + 1) + ")"; case 6: return "function(" + id() + "){return " + ex(d + 1) + "}"; case 7: return "{" + id() + ":" + ex(d + 1) + ",'" + word() + "-x':[" + ex(d + 1) + "," + ex(d + 1) + "]}"; case 8: return ex(d + 1) + "?" + ex(d + 1) + ":" + ex(d + 1); default: return "(" + id() + "=>" + ex(d + 1) + ")"; } }
function st(d: number): string { const k = rnd(d > 2 ? 3 : 8); switch (k) { case 0: return "var " + id() + "=" + ex(0) + ";"; case 1: return id() + "." + id() + "=" + ex(0) + ";"; case 2: return "return " + ex(0) + ";"; case 3: return "if(" + ex(1) + "){" + st(d + 1) + "}else if(" + ex(2) + "){" + st(d + 1) + "}else{" + st(d + 1) + "}"; case 4: return "for(var i=0;i<" + rnd(99) + ";i++){" + st(d + 1) + st(d + 1) + "}"; case 5: return "try{" + st(d + 1) + "}catch(e){" + st(d + 1) + "}finally{" + id() + "()}"; case 6: return "switch(" + id() + "){case " + rnd(9) + ":" + st(d + 1) + "break;default:" + st(d + 1) + "}"; default: return "/* " + word() + " */while(" + ex(2) + "){" + st(d + 1) + "}// " + word() + "\n"; } }
const js = () => { let s = ""; for (let i = 0; i < 4 + rnd(6); i++) s += "function " + id() + "(" + id() + "," + id() + "){" + st(0) + st(0) + st(0) + "}"; return s; };
const css = () => { let s = "@media (max-width:" + (300 + rnd(900)) + "px){"; for (let i = 0; i < 4 + rnd(8); i++) s += "." + word() + ">" + word() + ":hover,#" + id() + "{color:#" + (4096 + rnd(60000)).toString(16) + ";margin:" + rnd(20) + "px " + rnd(20) + "px;background:url(" + word() + ".png) no-repeat}"; return s + "}/* " + word() + " */a{b:c}"; };
const html = (d: number): string => { let s = ""; for (let i = 0; i < 2 + rnd(4); i++) { const k = rnd(d > 2 ? 3 : 7); s += k == 0 ? "<p class=\"" + word() + "\">" + word() + " <b>" + word() + "</b> <a href=\"/" + word() + "\">" + word() + "</a></p>" : k == 1 ? "<img src=\"" + word() + ".png\" alt=\"\">" : k == 2 ? "<!-- " + word() + " --><br>" + word() : k == 3 ? "<div id=\"" + id() + "\">" + html(d + 1) + "</div>" : k == 4 ? "<ul>" + "<li>" + word() + "</li>".repeat(1 + rnd(3)) + "</ul>" : k == 5 ? "<script>" + st(1) + "</script><style>" + "a{b:" + rnd(9) + "}" + "</style>" : "<pre>  keep\n   this </pre><textarea> x </textarea>"; } return s; };
let h = 272, out = 0;
for (let i = 0; i < 260; i++) {
  const a = B.js(js(), { indent_size: 2 + (i % 3) * 2, brace_style: ["collapse", "expand", "end-expand", "collapse,preserve-inline"][i % 4], space_in_paren: i % 5 == 0, wrap_line_length: i % 2 ? 80 : 0, break_chained_methods: i % 3 == 0, keep_array_indentation: i % 7 == 0, comma_first: i % 11 == 0, operator_position: ["before-newline", "after-newline", "preserve-newline"][i % 3], indent_with_tabs: i % 13 == 0, end_with_newline: true });
  const b = B.css(css(), { indent_size: 1 + i % 4, newline_between_rules: i % 2 == 0, selector_separator_newline: i % 3 == 0, space_around_combinator: i % 2 == 1 });
  const c = B.html("<!DOCTYPE html><html><head><title>" + word() + "</title></head><body>" + html(0) + "</body></html>", { indent_size: 2, wrap_line_length: 60 + i % 60, indent_inner_html: i % 2 == 0, unformatted: i % 3 ? ["b", "a"] : [], extra_liners: i % 4 ? [] : ["body", "div"], wrap_attributes: ["auto", "force", "force-aligned", "preserve"][i % 4], max_preserve_newlines: 1 });
  out += a.length + b.length + c.length; h = hash(h, a + b + c);
}
console.log("out", out, "hash", h);
