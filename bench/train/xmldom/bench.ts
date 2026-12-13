// @xmldom/xmldom + xpath: parse generated XML documents (namespaces, attributes, CDATA, comments, entities) to a DOM, query
// it with XPath expressions, edit the tree through the DOM API and serialize it back.
import { DOMParser, XMLSerializer } from "@xmldom/xmldom";
import xpathNs from "xpath";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const xpath: any = (xpathNs as any).default ?? xpathNs;
function xml(n: number): string { let s = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!-- " + word() + " -->\n<catalog xmlns=\"urn:cat\" xmlns:m=\"urn:meta\" updated=\"2024-0" + (1 + rnd(9)) + "-1" + rnd(10) + "\">\n"; for (let i = 0; i < n; i++) { s += "  <book id=\"b" + i + "\" m:lang=\"" + ["en", "de", "fr"][rnd(3)] + "\"" + (rnd(4) == 0 ? " out-of-print=\"true\"" : "") + ">\n    <title>" + word() + " &amp; " + word() + (rnd(5) == 0 ? " &#x263A;" : "") + "</title>\n    <author>" + word() + " " + word() + "</author>\n    <price currency=\"" + ["USD", "EUR"][rnd(2)] + "\">" + (rnd(8000) / 100).toFixed(2) + "</price>\n    <m:tags>" + Array.from({ length: rnd(4) }, () => "<m:tag>" + word() + "</m:tag>").join("") + "</m:tags>\n" + (rnd(3) == 0 ? "    <notes><![CDATA[" + word() + " <b>" + word() + "</b> ]]></notes>\n" : "") + (rnd(6) == 0 ? "    <empty/>\n" : "") + "  </book>\n"; } return s + "</catalog>\n"; }
const sel = xpath.useNamespaces({ c: "urn:cat", m: "urn:meta" });
const exprs = ["//c:book[c:price > 40]/c:title/text()", "count(//c:book[@m:lang='de'])", "//c:book[position() mod 7 = 0]/@id", "sum(//c:price[@currency='EUR'])", "//m:tag[starts-with(., 'a') or contains(., 'ta')]", "//c:book[not(m:tags/m:tag)]/c:author", "string(//c:book[last()]/c:title)", "//c:book[@out-of-print]/following-sibling::c:book[1]/@id", "//c:author[string-length(.) > 10]/..", "normalize-space(/c:catalog/c:book[3])", "//c:notes/ancestor::c:book/@id", "//*[local-name()='tag'][2]"];
let h = 185, bytes = 0, found = 0;
const parser = new DOMParser(), ser = new XMLSerializer();
for (let i = 0; i < 11; i++) {
  const src = xml(70), doc: any = parser.parseFromString(src, "text/xml"), root = doc.documentElement;
  for (const e of exprs) { const r = sel(e, doc); if (Array.isArray(r)) { found += r.length; h = hash(h, r.slice(0, 6).map((n: any) => n.nodeValue ?? n.textContent).join("|")); } else h = hash(h, typeof r == "number" ? r.toFixed(2) : String(r)); }
  const books = root.getElementsByTagNameNS("urn:cat", "book");
  for (let k = 0; k < books.length; k++) { const b = books.item(k); if (k % 5 == 0) { const el = doc.createElementNS("urn:meta", "m:rank"); el.setAttribute("value", String(k)); el.appendChild(doc.createTextNode(word() + " <" + k + ">")); b.appendChild(el); } if (k % 9 == 0) b.removeAttribute("m:lang"); if (k % 11 == 0 && b.firstChild) b.removeChild(b.firstChild); if (k % 13 == 0) b.insertBefore(doc.createComment(" " + word() + " "), b.firstChild); if (b.hasAttribute("out-of-print")) b.setAttributeNS("urn:meta", "m:checked", "yes"); }
  const clone = root.cloneNode(true); clone.normalize(); const out = ser.serializeToString(doc), back: any = parser.parseFromString(out, "application/xml");
  bytes += out.length; h = hash(h, out.length + ":" + back.getElementsByTagName("m:rank").length + ":" + clone.childNodes.length + ":" + root.lookupNamespaceURI("m") + ":" + xpath.select1("string(//*[@value='5'])", back) + ":" + root.textContent.length + ":" + (doc.getElementById ? "" : "") + books.item(1).getAttributeNode("id").value);
  h = hash(h, out.slice(200, 600));
}
console.log("bytes", bytes, "found", found, "hash", h);
