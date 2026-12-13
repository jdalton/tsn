// FAILS on v2: build: `require` used as a value (uglify-js/tools/node.js:4).
// uglify-js: minify generated JavaScript (functions, closures, conditionals, loops, dead branches, constant expressions)
// with compress + mangle, with beautified output, and with top-level and property mangling.
import UglifyJS from "uglify-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let uid = 0;
function expr(d: number): string { switch (rnd(d > 3 ? 4 : 9)) { case 0: return String(rnd(1000)); case 1: return word() + "_v"; case 2: return "\"" + word() + "\""; case 3: return "items.length"; case 4: return "(" + expr(d + 1) + " + " + expr(d + 1) + ")"; case 5: return "helper(" + expr(d + 1) + ", " + expr(d + 1) + ")"; case 6: return "(" + expr(d + 1) + " > " + rnd(50) + " ? " + expr(d + 1) + " : " + expr(d + 1) + ")"; case 7: return "(2 * 3 + " + rnd(9) + ")"; default: return "[" + expr(d + 1) + ", " + expr(d + 1) + "].map(function (x) { return x * " + (1 + rnd(9)) + "; })"; } }
function stmt(d: number): string { switch (rnd(d > 2 ? 4 : 8)) { case 0: return "var local" + (uid++) + " = " + expr(0) + ";"; case 1: return "total += " + expr(0) + ";"; case 2: return "if (false) { unreachable(" + rnd(9) + "); } else { total -= 1; }"; case 3: return "console.log(" + expr(1) + ");";
  case 4: return "for (var i" + (uid++) + " = 0; i" + (uid - 1) + " < " + (2 + rnd(20)) + "; i" + (uid - 1) + "++) { " + stmt(d + 1) + " " + stmt(d + 1) + " }"; case 5: return "if (" + expr(1) + " === " + expr(1) + ") { " + stmt(d + 1) + " } else { " + stmt(d + 1) + " }"; case 6: return "try { " + stmt(d + 1) + " } catch (err) { total = 0; }"; default: return "switch (" + expr(2) + ") { case 1: total++; break; case 2: " + stmt(d + 1) + " break; default: total--; }"; } }
function fn(i: number): string { let body = "var total = 0, alpha_v = 1, beta_v = 2, gamma_v = 3, delta_v = 4, epsilon_v = 5, zeta_v = 6, eta_v = 7, theta_v = 8, iota_v = 9, kappa_v = 10, lambda_v = 11, mu_v = 12, server_v = 13, client_v = 14, timeout_v = 15, retry_v = 16, path_v = 17, name_v = 18, value_v = 19, enabled_v = 20;\n"; const n = 3 + rnd(10); for (let k = 0; k < n; k++) body += "  " + stmt(0) + "\n"; return "function fn" + i + "(items, options) {\n" + body + "  return total;\n}\n"; }
function mod(i: number): string { let s = "var unusedTopLevel = " + rnd(99) + ";\nfunction helper(a, b) { return a + b; }\n"; const n = 2 + rnd(5); for (let k = 0; k < n; k++) s += fn(i * 10 + k); s += "function Store" + i + "(longParameterName) { this.value = longParameterName || " + rnd(9) + "; this.count = 0; }\nStore" + i + ".prototype.increment = function (byAmount) { this.count += byAmount === undefined ? 1 : byAmount; return this; };\nmodule.exports = { main: function () { return fn" + (i * 10) + "([1, 2, 3], {}); }, Store: Store" + i + " };\n"; return s; }
let h = 149, inB = 0, outB = 0, errs = 0;
for (let i = 0; i < 12; i++) {
  const src = mod(i); inB += src.length;
  const a = UglifyJS.minify(src, { compress: { passes: 2 }, mangle: true }), b = UglifyJS.minify(src, { compress: false, mangle: false, output: { beautify: true, comments: false, quote_style: 1 } }), c = UglifyJS.minify({ "a.js": src, "b.js": "var extra" + i + " = function () { return " + expr(0) + "; };" }, { toplevel: true, mangle: { properties: { regex: /^(value|count)$/ } } });
  if (a.error || b.error || c.error) { errs++; continue; }
  outB += a.code.length + b.code.length + c.code.length; h = hash(hash(hash(h, a.code), b.code), c.code);
  if (i % 10 == 0) { const e = UglifyJS.minify("function (" + i + " {"); if (e.error) { errs++; h = hash(h, (e.error as any).name + (e.error as any).line + ":" + (e.error as any).col); } }
}
console.log("in", inB, "out", outB, "errors", errs, "hash", h);
