// NOT TRAINED ON: markdown-it loads `entities`, a library of the library table.
// markdown-it: render generated Markdown documents (headings, emphasis, lists, code fences, tables, links, block quotes,
// HTML, entities) with the default, commonmark and full (linkify, typographer) configurations; parse to tokens too.
import MarkdownIt from "markdown-it";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function para(): string {
  let s = "";
  const n = 8 + rnd(25);
  for (let i = 0; i < n; i++) {
    const w = word();
    switch (rnd(12)) {
      case 0: s += "**" + w + "** "; break;
      case 1: s += "*" + w + " " + word() + "* "; break;
      case 2: s += "`" + w + "()` "; break;
      case 3: s += "[" + w + "](https://example.com/" + word() + "?q=" + rnd(100) + " \"" + word() + "\") "; break;
      case 4: s += "~~" + w + "~~ "; break;
      case 5: s += "www.example.org/" + w + " "; break;
      case 6: s += "&amp; &copy; \"" + w + "\" -- (c) ... "; break;
      case 7: s += "![" + w + "](/img/" + w + ".png) "; break;
      default: s += w + " ";
    }
  }
  return s.trim();
}
function doc(n: number): string {
  let s = "# Document " + n + "\n\n";
  for (let sec = 0; sec < 8; sec++) {
    s += "## " + word() + " " + word() + "\n\n" + para() + "\n\n";
    switch (rnd(6)) {
      case 0: for (let i = 0; i < 5; i++) s += "- " + para() + "\n" + (rnd(2) == 0 ? "  - nested " + word() + "\n" : ""); break;
      case 1: for (let i = 1; i < 6; i++) s += i + ". " + word() + " " + word() + "\n"; break;
      case 2: s += "```js\nfunction " + word() + "(a, b) {\n  return a < b && a > 0;\n}\n```\n"; break;
      case 3: s += "| " + word() + " | " + word() + " | n |\n|:--|:-:|--:|\n"; for (let i = 0; i < 5; i++) s += "| " + word() + " | *" + word() + "* | " + rnd(1000) + " |\n"; break;
      case 4: s += "> " + para() + "\n> \n> > " + word() + "\n"; break;
      default: s += "<div class=\"" + word() + "\">\n<b>" + word() + "</b>\n</div>\n\n---\n\n    indented " + word() + "\n";
    }
    s += "\n";
  }
  return s;
}
const md1 = new MarkdownIt();
const md2 = new MarkdownIt("commonmark");
const md3 = new MarkdownIt({ html: true, linkify: true, typographer: true, breaks: true });
let h = 9, bytes = 0, tokens = 0;
const kinds = new Map<string, number>();
for (let i = 0; i < 80; i++) {
  const src = doc(i);
  const a = md1.render(src), b = md2.render(src), c = md3.render(src);
  bytes += a.length + b.length + c.length; h = hash(hash(hash(h, a), b), c);
  for (const t of md1.parse(src, {})) { tokens++; kinds.set(t.type, (kinds.get(t.type) ?? 0) + 1); if (t.children) tokens += t.children.length; }
  h = hash(h, md3.renderInline(para()));
}
console.log("bytes", bytes, "tokens", tokens, "hash", h);
for (const k of [...kinds.keys()].sort()) console.log(k, kinds.get(k));
