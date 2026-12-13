// xml2js + xml-js: parse generated XML (attributes, nested lists, text, CDATA, comments, entities) into objects with several
// option sets, build XML back from objects, and convert between XML and the compact / non-compact JSON forms.
import xml2js from "xml2js";
import convert from "xml-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function node(d: number): string {
  const tag = ["item", "entry", "group", "meta", "ns:thing"][rnd(5)], attrs = " id=\"" + rnd(100000) + "\"" + (rnd(2) ? " name=\"" + word() + " &amp; " + word() + "\"" : "") + (rnd(3) == 0 ? " flag='true'" : "");
  if (d > 3 || rnd(3) == 0) return rnd(5) == 0 ? "<" + tag + attrs + "/>" : "<" + tag + attrs + ">" + (rnd(4) == 0 ? "<![CDATA[ raw <" + word() + "> & ]]>" : word() + " &lt;" + rnd(999) + "&gt; " + (rnd(3) == 0 ? "&#x4e2d;&#233;" : word())) + "</" + tag + ">";
  let s = "<" + tag + attrs + ">"; const n = 1 + rnd(5); for (let i = 0; i < n; i++) s += (rnd(6) == 0 ? "\n  <!-- " + word() + " -->" : "") + "\n  " + node(d + 1); return s + (rnd(4) == 0 ? " tail " + word() : "") + "\n</" + tag + ">";
}
const parsers = [new xml2js.Parser({ async: false }), new xml2js.Parser({ async: false, explicitArray: false, mergeAttrs: true, trim: true }), new xml2js.Parser({ async: false, explicitChildren: true, preserveChildrenOrder: true, charsAsChildren: true, attrkey: "@", charkey: "#", tagNameProcessors: [xml2js.processors.stripPrefix], valueProcessors: [xml2js.processors.parseNumbers, xml2js.processors.parseBooleans] })];
const builder = new xml2js.Builder({ headless: false, renderOpts: { pretty: true, indent: " ", newline: "\n" }, cdata: true, rootName: "root" });
let h = 102, bytes = 0, errs = 0;
for (let i = 0; i < 300; i++) {
  let xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<doc v=\"" + i + "\">" + node(0) + node(1) + "</doc>"; if (i % 25 == 0) xml = xml.replace("</doc>", "</dok>");
  let obj: any = null; parsers[i % 3].parseString(xml, (e: any, r: any) => { if (e) { errs++; h = hash(h, String(e.message).split("\n")[0]); } else obj = r; });
  if (obj) { const js = JSON.stringify(obj); bytes += js.length; h = hash(h, js); if (i % 3 == 0) { const out = builder.buildObject(obj); bytes += out.length; h = hash(h, out); } }
  if (i % 25 != 0) { const compact = convert.xml2js(xml, { compact: true, ignoreComment: i % 2 == 0, nativeType: true, alwaysArray: i % 4 == 0 }) as any, full = convert.xml2json(xml, { compact: false, spaces: 1, attributesKey: "$a", textFn: (v: string) => v.toUpperCase() });
    const back = convert.js2xml(compact, { compact: true, spaces: 2, fullTagEmptyElement: i % 2 == 1 }), back2 = convert.json2xml(full, { compact: false, attributesKey: "$a", indentCdata: true }); bytes += full.length + back.length + back2.length; h = hash(hash(h, back), back2); }
}
console.log("bytes", bytes, "errors", errs, "hash", h);
