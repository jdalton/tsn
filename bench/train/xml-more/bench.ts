// saxes + ltx: a strict streaming XML parser with namespaces fed generated documents in chunks (events, positions,
// well-formedness errors), and a small XML element model (parse, query, build, serialise).
import { SaxesParser } from "saxes";
import * as ltxNs from "ltx";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const ltx: any = (ltxNs as any).parse ? ltxNs : (ltxNs as any).default;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function el(d: number): string { const t = (rnd(4) == 0 ? "x:" : "") + word(), n = d > 3 ? 0 : rnd(4); let a = ""; for (let i = rnd(3); i > 0; i--) a += " " + word() + i + "=\"" + esc(word() + (rnd(4) == 0 ? " <&> \"q\"".replace(/"/g, "&quot;") : "")) + "\""; if (n == 0 && rnd(3) == 0) return "<" + t + a + "/>"; let s = "<" + t + a + ">"; for (let i = 0; i < n; i++) s += rnd(3) == 0 ? esc(word() + " & " + word()) + "&#x41;&#66;" : rnd(7) == 0 ? "<![CDATA[ raw <b> " + word() + " ]]>" : rnd(9) == 0 ? "<!-- " + word() + " -->" : el(d + 1); return s + (n == 0 ? word() : "") + "</" + t + ">"; }
function docu(i: number): string { return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" + (i % 5 == 0 ? "<?pi " + word() + "?>" : "") + "<root xmlns=\"urn:d\" xmlns:x=\"urn:x\" id=\"r" + i + "\">\n" + Array.from({ length: 3 + rnd(6) }, () => el(0)).join("\n") + (i % 17 == 0 ? "<broken>" : "") + "</root>"; }
let h = 262, events = 0, errors = 0, out = 0;
for (let i = 0; i < 3600; i++) {
  const src = docu(i), p = new SaxesParser({ xmlns: true, position: true, fileName: "d" + i + ".xml" }); let s = "", depth = 0, maxd = 0;
  p.on("opentag", (t: any) => { events++; depth++; if (depth > maxd) maxd = depth; s += "<" + t.local + (t.uri ? t.uri.slice(-1) : "") + Object.keys(t.attributes).length + (t.isSelfClosing ? "/" : ""); });
  p.on("closetag", () => { events++; depth--; }); p.on("text", (t: string) => { events++; s += "t" + t.length; }); p.on("cdata", (t: string) => { s += "c" + t.length; }); p.on("comment", (t: string) => { s += "!" + t.length; }); p.on("processinginstruction", (t: any) => { s += "?" + t.target; }); p.on("xmldecl", (t: any) => { s += "v" + t.version + t.encoding; }); p.on("error", (e: Error) => { errors++; s += "E" + e.message.slice(0, 50); });
  for (let pos = 0; pos < src.length;) { const n = i % 3 == 0 ? src.length : 1 + rnd(40); p.write(src.slice(pos, pos + n)); pos += n; } p.close(); s += "|" + maxd + ":" + p.line + ":" + p.column;
  if (i % 17 != 0) { const root = ltx.parse(src), kids = root.getChildElements(), first = kids[0]; const b = new ltx.Element("list", { xmlns: "urn:l", n: String(i) }); for (const k of kids.slice(0, 4)) b.c("item", { name: k.getName(), a: Object.keys(k.attrs).length }).t(k.getText().slice(0, 20)).up(); b.c("raw").cnode(ltx.clone(first)); root.attr("seen", "1"); const txt = root.toString(), bt = b.root().toString(); out += txt.length + bt.length; s += "|" + kids.length + ":" + first.getName() + ":" + first.getNS() + ":" + root.getChildren("x:" + word()).length + ":" + root.getChildrenByAttr("alpha1", "beta").length + ":" + txt.length + ":" + bt + ":" + ltx.escapeXML("<" + word() + "&>") + ":" + (ltx.equal(first, ltx.clone(first)) ? 1 : 0); }
  h = hash(h, s);
}
console.log("events", events, "errors", errors, "out", out, "hash", h);
