// katex: typeset generated TeX formulas (fractions, roots, sums, matrices, accents, fonts, macros, colours) to HTML and to
// MathML, in inline and display mode; broken input goes through the error path.
import katex from "katex";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const sym = ["x", "y", "\\alpha", "\\beta", "n", "k", "\\theta", "\\infty", "42", "0.5", "\\pi", "z_i", "a^2", "\\hbar"];
function tex(d: number): string { if (d > 3 || rnd(5) == 0) return sym[rnd(sym.length)]; switch (rnd(18)) { case 0: return "\\frac{" + tex(d + 1) + "}{" + tex(d + 1) + "}"; case 1: return "\\sqrt" + (rnd(3) == 0 ? "[3]" : "") + "{" + tex(d + 1) + "}"; case 2: return "\\sum_{i=" + rnd(3) + "}^{n} " + tex(d + 1); case 3: return "\\int_{0}^{" + tex(d + 2) + "} " + tex(d + 1) + "\\,dx"; case 4: return "\\left(" + tex(d + 1) + "\\right)"; case 5: return tex(d + 1) + " + " + tex(d + 1); case 6: return tex(d + 1) + " \\cdot " + tex(d + 1); case 7: return "\\begin{pmatrix}" + tex(d + 2) + " & " + tex(d + 2) + " \\\\ " + tex(d + 2) + " & " + tex(d + 2) + "\\end{pmatrix}"; case 8: return "\\mathbf{" + word() + "}"; case 9: return "\\hat{" + sym[rnd(4)] + "} \\leq \\overline{" + tex(d + 2) + "}"; case 10: return "\\text{" + word() + " " + word() + "}"; case 11: return "\\color{" + ["red", "#0a0", "blue"][rnd(3)] + "}{" + tex(d + 1) + "}"; case 12: return "\\lim_{x \\to " + sym[rnd(8)] + "} " + tex(d + 1); case 13: return "{" + tex(d + 1) + "}^{" + tex(d + 2) + "}"; case 14: return "\\begin{cases}" + tex(d + 2) + " & \\text{if } x > 0 \\\\ " + tex(d + 2) + " & \\text{otherwise}\\end{cases}"; case 15: return "\\RR \\times \\mathcal{" + "ABCL"[rnd(4)] + "} \\rightarrow \\mathbb{C}"; case 16: return "\\underbrace{" + tex(d + 1) + "}_{" + word() + "}"; default: return "\\binom{" + tex(d + 2) + "}{" + tex(d + 2) + "} \\neq \\sin^2 " + sym[rnd(4)]; } }
let h = 184, bytes = 0, errs = 0;
const macros = { "\\RR": "\\mathbb{R}" };
for (let i = 0; i < 1300; i++) {
  let t = tex(0); if (i % 25 == 0) t += " \\frac{1}{"; if (i % 40 == 0) t += " \\notacommand{x}";
  const html = katex.renderToString(t, { throwOnError: false, displayMode: i % 2 == 0, output: "html", macros, strict: false, trust: false }), ml = katex.renderToString(t, { throwOnError: false, output: "mathml", macros, strict: "ignore" });
  try { katex.renderToString(t, { throwOnError: true, macros, output: "htmlAndMathml", leqno: i % 3 == 0, fleqn: i % 4 == 0, minRuleThickness: 0.05 }); } catch (e: any) { errs++; h = hash(h, String(e.message).slice(0, 60) + (e.position ?? "")); }
  bytes += html.length + ml.length; h = hash(hash(h, html), ml);
}
console.log("bytes", bytes, "errors", errs, "hash", h);
