// html-entities: encode generated text for HTML / XML (modes: specialChars, nonAscii, nonAsciiPrintable, extensive; numeric
// formats) and decode entity-rich text at each level and scope (body, attribute, strict).
import { encode, decode, decodeEntity } from "html-entities";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const extra = ["é", "ü", "ñ", "ß", "—", "“", "”", "©", "中", "文", "日本", "한", "😀", "𝒳", "<", ">", "&", "\"", "'", "`", "€", "→", " ", "Ω", "\u0007"];
function text(): string { let s = ""; const n = 10 + rnd(40); for (let i = 0; i < n; i++) s += (rnd(3) == 0 ? extra[rnd(extra.length)] : word()) + (rnd(4) == 0 ? "" : " "); return s; }
const soup = ["&amp;", "&lt;", "&gt;", "&quot;", "&#39;", "&#x1F600;", "&copy", "&eacute;", "&notin;", "&NotEqualTilde;", "&#128512;", "&amp", "&ampx", "&#xZ;", "&unknown;", "&hellip;", "&nbsp;", "&#0;", "&lt", "&Uuml;", "&frac12;", "&#x80;", "&apos;"];
const modes: any[] = ["specialChars", "nonAscii", "nonAsciiPrintable", "nonAsciiPrintableOnly", "extensive"], levels: any[] = ["all", "html5", "html4", "xml"], scopes: any[] = ["body", "attribute", "strict"];
let h = 73, bytes = 0, same = 0;
for (let i = 0; i < 12000; i++) {
  const t = text();
  for (let m = 0; m < modes.length; m++) { const e = encode(t, { mode: modes[m], level: levels[(i + m) % 4], numeric: i % 2 == 0 ? "decimal" : "hexadecimal" }); bytes += e.length; if (m != 3 && decode(e, { level: levels[(i + m) % 4] }) === t) same++; if ((i + m) % 4 == 0) h = hash(h, e); }
  let s = ""; for (let k = 0; k < 12; k++) s += soup[rnd(soup.length)] + word();
  for (let k = 0; k < 3; k++) { const d = decode(s + "&amp=1&lt2", { level: levels[(i + k) % 4], scope: scopes[k] }); bytes += d.length; h = hash(h, d); }
  h = hash(h, decodeEntity(soup[i % soup.length]));
}
console.log("bytes", bytes, "same", same, "hash", h);
