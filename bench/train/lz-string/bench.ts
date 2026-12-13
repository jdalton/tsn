// lz-string: compress generated JSON documents and text to UTF-16, base64, URI-component and Uint8Array encodings and
// decompress them back.
import LZString from "lz-string";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function doc(i: number): string {
  const rows: any[] = []; const n = 20 + rnd(80);
  for (let k = 0; k < n; k++) rows.push({ id: i * 1000 + k, name: word() + " " + word(), tags: [word(), word()], on: rnd(2) == 0, v: rnd(100000) / 100, note: rnd(4) == 0 ? "中文 é " + word() : null });
  return JSON.stringify({ kind: "page", page: i, rows });
}
let h = 47, inChars = 0, outUnits = 0, same = 0;
for (let i = 0; i < 150; i++) {
  const s = i % 10 == 9 ? word().repeat(2000) : doc(i); inChars += s.length;
  const a = LZString.compress(s), b = LZString.compressToUTF16(s), c = LZString.compressToBase64(s), d = LZString.compressToEncodedURIComponent(s), e = LZString.compressToUint8Array(s);
  outUnits += a.length + b.length + c.length + d.length + e.length; h = hash(h, c.slice(0, 80) + d.slice(-40) + e.length);
  if (LZString.decompress(a) === s) same++;
  if (LZString.decompressFromUTF16(b) === s) same++;
  if (LZString.decompressFromBase64(c) === s) same++;
  if (LZString.decompressFromEncodedURIComponent(d) === s) same++;
  if (LZString.decompressFromUint8Array(e) === s) same++;
}
console.log("in", inChars, "out", outUnits, "same", same, "hash", h, LZString.decompressFromBase64("") === "", LZString.compressToBase64("hello"));
