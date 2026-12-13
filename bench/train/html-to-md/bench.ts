// @mixmark-io/domino + turndown: parse generated HTML into a DOM (the HTML5 tree builder in JavaScript), query and
// mutate it, serialise it, and convert it to Markdown.
import dominoNs from "@mixmark-io/domino";
import TurndownNs from "turndown";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const domino: any = (dominoNs as any).createDocument ? dominoNs : (dominoNs as any).default, Turndown: any = (TurndownNs as any).default ?? TurndownNs;
const sent = (n: number) => Array.from({ length: n }, () => word()).join(" ");
function inline(): string { const k = rnd(7); return k == 0 ? "<strong>" + sent(2) + "</strong>" : k == 1 ? "<em>" + word() + "</em>" : k == 2 ? "<a href=\"https://example.com/" + word() + "\" title=\"" + word() + "\">" + sent(2) + "</a>" : k == 3 ? "<code>" + word() + "(&lt;" + rnd(9) + "&gt;)</code>" : k == 4 ? "<img src=\"/" + word() + ".png\" alt=\"" + word() + "\">" : sent(3) + " &amp; " + word() + " * _x_ "; }
function block(d: number): string { const k = rnd(d > 1 ? 5 : 9); switch (k) { case 0: return "<h" + (1 + rnd(4)) + " id=\"" + word() + rnd(99) + "\">" + sent(3) + "</h" + (1 + rnd(4)) + ">"; case 1: case 2: return "<p class=\"" + word() + "\">" + inline() + " " + inline() + " " + inline() + "<br>" + sent(4) + "</p>"; case 3: return "<pre><code class=\"language-js\">const " + word() + " = " + rnd(99) + ";\nif (a &lt; b) { run(); }</code></pre>"; case 4: return "<hr><p>" + sent(5) + "<p>unclosed " + word(); case 5: return "<ul>" + Array.from({ length: 2 + rnd(4) }, () => "<li>" + inline() + (rnd(4) == 0 ? block(d + 1) : "")).join("") + "</ul>"; case 6: return "<ol start=\"" + (1 + rnd(5)) + "\">" + Array.from({ length: 2 + rnd(3) }, () => "<li><p>" + sent(3) + "</p></li>").join("") + "</ol>"; case 7: return "<blockquote>" + block(d + 1) + block(d + 1) + "</blockquote>"; default: return "<table><tr><th>" + word() + "<th>" + word() + "</tr>" + Array.from({ length: 2 + rnd(3) }, () => "<tr><td>" + rnd(999) + "<td><b>" + word() + "</b>").join("") + "</table><div><span>" + sent(2) + "</span><script>var x = '<p>';</script></div>"; } }
const td = [new Turndown(), new Turndown({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced", emDelimiter: "*", linkStyle: "referenced" })]; td[1].addRule("strike", { filter: ["del", "s"], replacement: (c: string) => "~~" + c + "~~" }); td[1].keep(["span"]);
let h = 244, nodes = 0, md = 0;
for (let i = 0; i < 300; i++) {
  const src = "<!doctype html><html><head><title>" + sent(2) + "</title></head><body>" + Array.from({ length: 6 + rnd(8) }, () => block(0)).join("\n") + "</body></html>", doc = domino.createDocument(src, true);
  const all = doc.querySelectorAll("*"), links = doc.querySelectorAll("a[href^='https']"), items = doc.querySelectorAll("ul > li, ol li p"), heads = doc.querySelectorAll("h1, h2, h3, h4"); nodes += all.length;
  for (let k = 0; k < links.length; k++) { links[k].setAttribute("rel", "nofollow"); if (k % 3 == 0) links[k].classList.add("ext"); }
  for (let k = 0; k < heads.length; k++) { const s = doc.createElement("s"); s.textContent = "#" + k; heads[k].appendChild(s); } if (items.length > 2) items[1].parentNode.removeChild(items[1]);
  const p0 = doc.querySelector("p"), out = doc.body.innerHTML, m0 = td[0].turndown(out), m1 = td[1].turndown(doc.body); md += m0.length + m1.length;
  h = hash(h, all.length + ":" + links.length + ":" + items.length + ":" + doc.title + ":" + (p0 ? p0.textContent.length + p0.className + p0.children.length + (p0.nextElementSibling ? p0.nextElementSibling.tagName : "") : "") + ":" + doc.getElementsByTagName("td").length + ":" + out.length + ":" + m0 + ":" + m1);
}
console.log("nodes", nodes, "markdown", md, "hash", h);
