// fast-xml-parser: build XML documents (attributes, nesting, CDATA, entities, comments, repeated tags), validate them, parse
// them with several option sets, and build XML again from the parsed objects.
import { XMLParser, XMLBuilder, XMLValidator } from "fast-xml-parser";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function doc(n: number): string {
  let s = '<?xml version="1.0" encoding="UTF-8"?>\n<catalog id="c' + n + '" xmlns:x="urn:x">\n<!-- generated ' + n + ' -->\n';
  for (let i = 0; i < 100; i++) {
    s += '  <item sku="' + word() + "-" + rnd(10000) + '" qty="' + rnd(50) + '" active="' + (rnd(2) == 0) + '">\n';
    s += "    <name>" + word() + " &amp; " + word() + "</name>\n    <price currency=\"EUR\">" + (rnd(100000) / 100) + "</price>\n";
    const t = rnd(5);
    for (let k = 0; k < t; k++) s += "    <tag>" + word() + "</tag>\n";
    if (rnd(3) == 0) s += "    <x:note><![CDATA[raw <b>" + word() + "</b> & text]]></x:note>\n";
    if (rnd(4) == 0) s += "    <dims><w>" + rnd(100) + "</w><h>" + rnd(100) + "</h><empty/></dims>\n";
    s += "    <desc>" + word() + " &lt;" + word() + "&gt; &quot;" + word() + "&quot; " + word() + "</desc>\n  </item>\n";
  }
  return s + "</catalog>\n";
}
const p1 = new XMLParser();
const p2 = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", parseAttributeValue: true, isArray: (name: string) => name === "tag" || name === "item" });
const p3 = new XMLParser({ ignoreAttributes: false, preserveOrder: true, commentPropName: "#comment", cdataPropName: "#cdata", removeNSPrefix: true });
const b2 = new XMLBuilder({ ignoreAttributes: false, attributeNamePrefix: "@_", format: true, suppressEmptyNode: true });
const b3 = new XMLBuilder({ ignoreAttributes: false, preserveOrder: true, commentPropName: "#comment", cdataPropName: "#cdata" });
let h = 1, items = 0, sum = 0, bytes = 0, valid = 0, invalid = 0;
for (let i = 0; i < 100; i++) {
  const xml = doc(i);
  if (XMLValidator.validate(xml) === true) valid++;
  const bad = XMLValidator.validate(xml.replace("</name>", "</nam>"));
  if (bad !== true) { invalid++; h = hash(h, bad.err.code + bad.err.line); }
  const a = p1.parse(xml);
  for (const it of a.catalog.item) { items++; sum += it.price; h = hash(h, it.name + it.desc); }
  const b = p2.parse(xml);
  for (const it of b.catalog.item) { sum += it["@_qty"] + (it.tag ? it.tag.length : 0); h = hash(h, it["@_sku"]); }
  const c = p3.parse(xml);
  const o2 = b2.build(b); bytes += o2.length; h = hash(h, o2);
  const o3 = b3.build(c); bytes += o3.length; h = hash(h, o3);
}
console.log("items", items, "sum", Math.round(sum * 100) / 100, "bytes", bytes, "valid", valid, "invalid", invalid, "hash", h);
