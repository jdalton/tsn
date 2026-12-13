// he: encode generated text (ASCII, Latin-1, CJK, astral symbols, markup characters) to HTML entities with each option set,
// decode it back, decode hand-shaped entity soup (named, decimal, hex, missing semicolons) and escape / unescape.
import * as he from "he";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const extra = ["é", "ü", "ñ", "ß", "—", "“", "”", "©", "中", "文", "日本", "한", "😀", "𝒳", "<", ">", "&", "\"", "'", "`", "€", "→", " ", "Ω"];
function text(): string { let s = ""; const n = 10 + rnd(40); for (let i = 0; i < n; i++) s += (rnd(3) == 0 ? extra[rnd(extra.length)] : word()) + (rnd(4) == 0 ? "" : " "); return s; }
const soup = ["&amp;", "&lt;", "&gt;", "&quot;", "&#39;", "&#x1F600;", "&copy", "&eacute;", "&notin;", "&NotEqualTilde;", "&#128512;", "&amp", "&ampx", "&#xZ;", "&unknown;", "&hellip;", "&nbsp;", "&#0;", "&lt", "&Uuml;", "&frac12;", "&#x80;"];
let h = 21, bytes = 0, same = 0, errs = 0;
for (let i = 0; i < 6000; i++) {
  const t = text();
  const a = he.encode(t), b = he.encode(t, { useNamedReferences: true }), c = he.encode(t, { encodeEverything: i % 8 == 0, decimal: true }), d = he.encode(t, { allowUnsafeSymbols: true, useNamedReferences: true });
  bytes += a.length + b.length + c.length + d.length; h = hash(hash(hash(h, a), b), d);
  if (he.decode(a) === t && he.decode(b) === t && he.decode(c) === t) same++;
  const e = he.escape(t); if (he.unescape(e) === t) same++; h = hash(h, e);
  let s = ""; for (let k = 0; k < 12; k++) s += soup[rnd(soup.length)] + word();
  const dec = he.decode(s), att = he.decode(s + "&amp=1&lt2", { isAttributeValue: true });
  bytes += dec.length + att.length; h = hash(hash(h, dec), att);
  if (i % 16 == 0) { try { he.decode(s, { strict: true }); } catch (x: any) { errs++; h = hash(h, x.message); } }
}
console.log("bytes", bytes, "same", same, "errs", errs, "hash", h);
