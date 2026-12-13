// clean-css: minify generated stylesheets at optimization levels 0, 1 and 2 (shorthand merging, colour and unit shortening,
// duplicate and overridden rules, media queries), with formatting and compatibility options.
import CleanCSSNs from "clean-css";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const col = () => "#" + (rnd(0xffffff) | 0x1000000).toString(16).slice(1), unit = () => rnd(40) + ["px", "em", "%", "rem"][rnd(4)];
const decl = () => ["color: " + col(), "margin: " + unit() + " " + unit() + " 0px 0px", "padding: 0 " + unit(), "background: url(\"img/" + word() + ".png\") no-repeat " + col(), "font: bold " + unit() + "/1.5 \"Helvetica Neue\", Arial, sans-serif", "border: 1px solid " + col(), "transform: translate(" + unit() + ", 0) rotate(" + rnd(360) + "deg)", "display: " + ["flex", "block", "none", "grid"][rnd(4)], "width: calc(100% - " + unit() + ")", "transition: all 0." + rnd(9) + "s ease-in-out", "font-weight: " + ["normal", "bold", "700"][rnd(3)], "margin-top: 0.50em", "color: rgb(" + rnd(256) + ", " + rnd(256) + ", " + rnd(256) + ")"][rnd(13)];
const selector = () => ["." + word(), "#" + word() + rnd(9), "a:hover", "ul > li." + word(), "." + word() + " ." + word(), "input[type=\"text\"]", "." + word() + "::before", "h" + (1 + rnd(4)) + ", h" + (1 + rnd(4)), "." + word() + ":nth-child(2n+1)"][rnd(9)];
const CleanCSS: any = (CleanCSSNs as any).default ?? CleanCSSNs;
function sheet(): string { let s = "@charset \"utf-8\";\n/* " + word() + " */\n/*! keep " + word() + " */\n:root { --main: " + col() + "; --gap: " + unit() + "; }\n"; const n = 25 + rnd(30), sels: string[] = []; for (let i = 0; i < n; i++) { const sel = rnd(4) == 0 && sels.length ? sels[rnd(sels.length)] : selector(); sels.push(sel); const body = Array.from({ length: 1 + rnd(6) }, decl).join(";\n  ") + (rnd(4) == 0 ? ";\n  margin-top: " + unit() + ";\n  margin-bottom: " + unit() + ";\n  margin-left: 0;\n  margin-right: 0" : "") + (rnd(5) == 0 ? ";\n  color: var(--main)" : ""); s += rnd(6) == 0 ? "@media screen and (max-width: " + (400 + rnd(3) * 200) + "px) {\n  " + sel + " {\n  " + body + ";\n  }\n}\n" : sel + " {\n  " + body + ";\n}\n"; if (rnd(15) == 0) s += "@font-face { font-family: \"" + word() + "\"; src: url(" + word() + ".woff2) format(\"woff2\"); }\n@keyframes " + word() + " { from { opacity: 0.0; } 50.0% { opacity: 0.50; } to { opacity: 1.0; } }\n"; } return s; }
const levels = [new CleanCSS({ level: 0 }), new CleanCSS({ level: 1 }), new CleanCSS({ level: 2 }), new CleanCSS({ level: { 1: { specialComments: 0, roundingPrecision: 2 }, 2: { mergeMedia: true, restructureRules: true, mergeSemantically: true } }, format: "keep-breaks", compatibility: "ie9" }), new CleanCSS({ format: "beautify", level: 1, sourceMap: false, inline: false })];
let h = 202, inB = 0, outB = 0, warn = 0;
for (let i = 0; i < 70; i++) {
  const src = sheet() + (i % 10 == 9 ? ".x { } .unknown { colr: red; width: 10px" : ""), o = levels[i % levels.length].minify(src);
  inB += src.length; outB += o.styles.length; warn += o.warnings.length + o.errors.length; h = hash(h, o.styles + ":" + o.stats.originalSize + ":" + o.stats.minifiedSize + ":" + o.stats.efficiency.toFixed(4) + ":" + o.warnings.length);
  if (i % 7 == 0) { const m = new CleanCSS({ level: 2 }).minify({ "a.css": { styles: src.slice(0, 2000) + "}" }, "b.css": { styles: "." + word() + " { color: red; color: blue }" } }); h = hash(h, m.styles.length + ":" + m.errors.length); }
}
console.log("in", inB, "out", outB, "warnings", warn, "hash", h);
