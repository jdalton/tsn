// NOT TRAINED ON: micromark's development build imports `debug`, which loads `ms`, a library of the library table. v2 resolves
// micromark's default build, which does not, but the bundle Node and Bun run has it; kept out to stay on the safe side.
// micromark + mdast-util-from-markdown / to-markdown (+ GFM) + unified / remark-parse / remark-stringify: compile generated
// Markdown documents to HTML, parse them to mdast trees, walk and rewrite the trees and print them back as Markdown.
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toMarkdown } from "mdast-util-to-markdown";
import { gfmFromMarkdown, gfmToMarkdown } from "mdast-util-gfm";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const inl = () => { switch (rnd(9)) { case 0: return "*" + word() + "*"; case 1: return "**" + word() + " " + word() + "**"; case 2: return "`" + word() + "()`"; case 3: return "[" + word() + "](https://example.com/" + word() + " \"" + word() + "\")"; case 4: return "~~" + word() + "~~"; case 5: return "![" + word() + "](/img/" + word() + ".png)"; case 6: return "<span>" + word() + "</span>"; case 7: return "https://" + word() + ".example.org/" + rnd(99); default: return word(); } };
const para = () => { let s = ""; const n = 5 + rnd(25); for (let i = 0; i < n; i++) s += inl() + (rnd(12) == 0 ? "  \n" : " "); return s.trim(); };
function doc(): string { let s = "# " + word() + " " + word() + "\n\n"; const n = 6 + rnd(10); for (let i = 0; i < n; i++) { switch (rnd(9)) { case 0: s += "## " + para().slice(0, 40) + "\n\n"; break; case 1: { const k = 2 + rnd(5); for (let j = 0; j < k; j++) s += (rnd(2) ? "- " : "1. ") + (rnd(4) == 0 ? "[" + (rnd(2) ? "x" : " ") + "] " : "") + para().slice(0, 60) + "\n" + (rnd(4) == 0 ? "  - " + word() + "\n" : ""); s += "\n"; break; } case 2: s += "```" + ["js", "ts", ""][rnd(3)] + "\nconst " + word() + " = " + rnd(99) + ";\nif (a < b) { " + word() + "(); }\n```\n\n"; break; case 3: s += "> " + para() + "\n> \n> " + word() + "\n\n"; break; case 4: s += "| " + word() + " | " + word() + " | n |\n| :-- | :-: | --: |\n" + Array.from({ length: 2 + rnd(4) }, () => "| " + inl() + " | " + word() + " | " + rnd(999) + " |").join("\n") + "\n\n"; break; case 5: s += "---\n\n"; break; case 6: s += word() + " " + word() + "[^" + (i % 3) + "]\n\n[^" + (i % 3) + "]: " + para().slice(0, 50) + "\n\n"; break; default: s += para() + "\n\n"; } } return s; }
function walk(n: any, f: (n: any, d: number) => void, d = 0): void { f(n, d); if (n.children) for (const c of n.children) walk(c, f, d + 1); }
const proc = unified().use(remarkParse).use(() => (tree: any) => { walk(tree, n => { if (n.type == "heading" && n.depth < 6) n.depth++; if (n.type == "text") n.value = n.value.toUpperCase(); }); }).use(remarkStringify, { bullet: "*", emphasis: "_", fences: true, rule: "-" });
let h = 182, bytes = 0, nodes = 0, depth = 0;
for (let i = 0; i < 40; i++) {
  const src = doc(), html = micromark(src, { allowDangerousHtml: i % 2 == 0, extensions: [gfm()], htmlExtensions: [gfmHtml()] }), plain = micromark(src);
  const tree = fromMarkdown(src, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] }); const kinds: Record<string, number> = {};
  walk(tree, (n, d) => { nodes++; kinds[n.type] = (kinds[n.type] ?? 0) + 1; if (d > depth) depth = d; if (n.type == "link") n.url = n.url.replace("https://", "http://"); if (n.type == "code" && !n.lang) n.lang = "text"; });
  const back = toMarkdown(tree, { extensions: [gfmToMarkdown()], bullet: "+", listItemIndent: "one" }), again = fromMarkdown(back, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] }).children.length;
  const out = String(proc.processSync(src));
  bytes += html.length + plain.length + back.length + out.length; h = hash(hash(hash(h, html), back), out + Object.keys(kinds).sort().map(k => k + kinds[k]).join() + again + (tree.position?.end.line ?? 0));
}
console.log("bytes", bytes, "nodes", nodes, "depth", depth, "hash", h);
