// sax: stream generated XML / HTML-ish documents through the SAX parser in chunks (strict and loose modes, namespaces,
// CDATA, comments, entities, processing instructions), counting events and rebuilding an outline of the document.
import sax from "sax";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function doc(n: number): string {
  let s = '<?xml version="1.0"?>\n<!DOCTYPE feed>\n<feed xmlns="http://www.w3.org/2005/Atom" xmlns:m="urn:media" id="f' + n + '">\n';
  for (let i = 0; i < 150; i++) {
    s += '  <entry id="e' + i + '" lang="' + ["en", "de", "ja"][rnd(3)] + '">\n    <title type="text">' + word() + " &amp; " + word() + " &#x263A; &lt;" + word() + "&gt;</title>\n";
    const t = rnd(4); for (let k = 0; k < t; k++) s += '    <category term="' + word() + '" scheme=\'s' + k + "'/>\n";
    if (rnd(3) == 0) s += "    <content><![CDATA[<p>raw " + word() + " & stuff]]></content>\n";
    if (rnd(4) == 0) s += "    <!-- " + word() + " -->\n    <m:thumb m:w=\"" + rnd(900) + "\" m:h=\"" + rnd(600) + "\"/>\n";
    if (rnd(5) == 0) s += "    <?render mode=\"" + word() + "\"?>\n";
    s += "    <summary>" + word() + " " + word() + "\n      " + word() + "</summary>\n  </entry>\n";
  }
  return s + "</feed>\n";
}
let h = 40, opens = 0, closes = 0, texts = 0, attrs = 0, other = 0, errors = 0;
for (let i = 0; i < 150; i++) {
  const xml = doc(i);
  const strict = i % 3 != 2;
  const p = sax.parser(strict, { xmlns: i % 2 == 0, trim: i % 4 == 0, normalize: i % 4 == 1, lowercase: true, position: true });
  const stack: string[] = []; let depthSum = 0;
  p.onopentag = (node: any) => { opens++; stack.push(node.name); depthSum += stack.length; for (const k in node.attributes) { attrs++; const a = node.attributes[k]; h = hash(h, k + "=" + (typeof a === "string" ? a : a.value + a.prefix + a.uri.length)); } if (node.ns) other += Object.keys(node.ns).length; };
  p.onclosetag = (name: string) => { closes++; if (stack.pop() !== name) errors += 1000; };
  p.ontext = (t: string) => { texts++; h = hash(h, t); };
  p.oncdata = (t: string) => { other++; h = hash(h, t); };
  p.oncomment = (t: string) => { other++; h = hash(h, t); };
  p.onprocessinginstruction = (pi: any) => { other++; h = hash(h, pi.name + pi.body); };
  p.ondoctype = (d: string) => { other++; h = hash(h, d); };
  p.onerror = (e: Error) => { errors++; h = hash(h, e.message.split("\n")[0]); p.resume(); };
  const src = strict ? xml : xml.replace(/<\/summary>/g, "").replace(/&amp;/g, "&unknown;") + "<br><IMG SRC=x>";
  for (let pos = 0; pos < src.length; pos += 997) p.write(src.slice(pos, pos + 997));
  p.close();
  h = hash(h, depthSum + ":" + p.line + ":" + p.column);
}
console.log("opens", opens, "closes", closes, "texts", texts, "attrs", attrs, "other", other, "errors", errors, "hash", h);
