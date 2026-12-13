// prismjs: tokenize and highlight generated source snippets (JavaScript, CSS, markup, JSON-ish, C-like, with nested languages
// inside markup) to HTML, walk the token streams and run the hooks.
import Prism from "prismjs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function ex(d: number): string { switch (rnd(d > 3 ? 4 : 9)) { case 0: return String(rnd(1000) / 4); case 1: return word(); case 2: return "\"" + word() + " \\\"q\\\"\""; case 3: return "/" + word() + "[a-z]+/gi"; case 4: return "(" + ex(d + 1) + " + " + ex(d + 1) + ")"; case 5: return word() + "(" + ex(d + 1) + ", " + ex(d + 1) + ")"; case 6: return "`tpl ${" + ex(d + 1) + "} end`"; case 7: return "{ " + word() + ": " + ex(d + 1) + ", [" + ex(d + 1) + "]: null }"; default: return "async (" + word() + ") => " + ex(d + 1); } }
function js(): string { let s = "// " + word() + " " + word() + "\n"; const n = 4 + rnd(12); for (let i = 0; i < n; i++) s += ["const " + word() + " = " + ex(0) + ";", "if (" + ex(1) + " !== undefined) { return " + ex(1) + "; }", "/* block\n " + word() + " */ class " + word().toUpperCase() + " extends Base { static #x = " + rnd(9) + "; get v() { return this.#x ?? 0x" + rnd(255).toString(16) + "n; } }", "for (const [k, v] of Object.entries(" + word() + ")) console.log(k, v);", "export default function* " + word() + "() { yield* " + ex(1) + "; }"][rnd(5)] + "\n"; return s; }
function css(): string { let s = ""; const n = 3 + rnd(8); for (let i = 0; i < n; i++) s += "." + word() + " > #" + word() + ":hover::before, a[href^=\"http\"] { color: #" + (rnd(4096) + 4096).toString(16).slice(1) + "; margin: " + rnd(9) + "px -" + rnd(9) + "em !important; background: url(\"a.png\"); --v: calc(100% - " + rnd(9) + "px) }\n@media (min-width: " + rnd(999) + "px) { /* c */ }\n"; return s; }
function html(): string { let s = "<!DOCTYPE html>\n<!-- " + word() + " -->\n"; const n = 3 + rnd(8); for (let i = 0; i < n; i++) s += "<div class=\"" + word() + " " + word() + "\" data-x='" + rnd(99) + "' hidden><p>" + word() + " &amp; " + word() + "</p><img src=a.png alt=\"\"/></div>\n"; return s + "<style>" + css().slice(0, 200) + "</style><script>" + js().slice(0, 200) + "</script>"; }
let tokens = 0; Prism.hooks.add("wrap", (env: any) => { if (env.type === "keyword") env.attributes["data-kw"] = String(env.content.length); });
function count(ts: any[]): number { let n = 0; for (const t of ts) if (typeof t !== "string") { n++; if (Array.isArray(t.content)) n += count(t.content); } return n; }
let h = 134, bytes = 0;
for (let i = 0; i < 260; i++) {
  const a = js(), b = css(), c = html();
  const ha = Prism.highlight(a, Prism.languages.javascript, "javascript"), hb = Prism.highlight(b, Prism.languages.css, "css"), hc = Prism.highlight(c, Prism.languages.markup, "markup"), hd = Prism.highlight(a, Prism.languages.clike, "clike");
  bytes += ha.length + hb.length + hc.length + hd.length; h = hash(hash(hash(hash(h, ha), hb), hc), hd);
  tokens += count(Prism.tokenize(a, Prism.languages.javascript)) + count(Prism.tokenize(c, Prism.languages.html));
}
console.log("bytes", bytes, "tokens", tokens, "hash", h, Object.keys(Prism.languages).filter(k => typeof (Prism.languages as any)[k] === "object").sort().join(","));
