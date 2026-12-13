// xmlbuilder2: build XML documents with the fluent API from generated data, serialise them (pretty and compact),
// parse XML and JSON back into documents, convert to objects, and walk / edit the DOM nodes.
import { create, convert, fragment } from "xmlbuilder2";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 281, out = 0;
for (let i = 0; i < 420; i++) {
  const root = create({ version: "1.0", encoding: "UTF-8" }).ele("catalog", { id: "c" + i, xmlns: "urn:cat" }).com(" " + word() + " ");
  for (let k = 0; k < 4 + rnd(8); k++) { const item = root.ele("item", { sku: "S" + rnd(1e5), qty: rnd(20) }); item.ele("name").txt(word() + " & " + word() + " <" + k + ">").up().ele("price", { currency: ["USD", "EUR"][rnd(2)] }).txt((rnd(100000) / 100).toFixed(2)).up(); if (rnd(2)) item.ele("desc").dat("raw <b>" + word() + "</b> ]] text").up(); const tags = item.ele("tags"); for (let t = 0; t < rnd(4); t++) tags.ele("tag").txt(word()); if (rnd(3) == 0) item.ele("urn:x", "x:extra", { "x:flag": "1" }).ins("pi", word() + "=" + k).up(); }
  root.ele({ meta: { "@generated": "true", owner: word(), list: { entry: [word(), word(), { "@n": i, "#": word() }] } } });
  const doc = root.doc(), pretty = doc.end({ prettyPrint: true, indent: " ".repeat(1 + i % 4), width: i % 2 ? 60 : 0 }), compact = doc.end({ headless: i % 3 == 0 }), obj: any = doc.end({ format: "object", group: i % 2 == 0 }), json = doc.end({ format: "json" });
  const again = create(compact), names: string[] = []; again.root().each((n: any) => { const node = n.node; if (node.nodeType == 1 && names.length < 12) names.push(node.localName + node.attributes.length); }, false, true); const first = again.root().first(), items = again.root().filter((n: any) => n.node.nodeName == "item"); if (items.length > 1) items[1].remove(); again.root().att("checked", "yes").removeAtt("id"); const edited = again.end();
  const fromObj = create({ root: { "@att": i, child: [{ "#text": word() }, { "@x": "1" }], "!": "c", "$": "cdata " + word() } }).end(), conv = convert({ format: "xml" }, { a: { b: [1, 2, { c: word() }] } } as any), frag = fragment().ele("p").txt(word()).up().ele("q").end();
  out += pretty.length + compact.length + json.length + edited.length; h = hash(h, pretty + "|" + compact.length + "|" + Object.keys(obj.catalog ?? obj).length + "|" + json.length + "|" + names.join(",") + "|" + first.node.nodeName + "|" + items.length + "|" + edited.length + "|" + fromObj + "|" + conv + "|" + frag);
}
console.log("out", out, "hash", h);
