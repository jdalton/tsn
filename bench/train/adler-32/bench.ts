// jssha + md5 + xxhashjs + crc + adler-32: digests, HMACs and checksums of generated messages, incremental and one-shot,
// cross-checked between the two ways of feeding them. (With sha.js as a second implementation: ../sha.js.)
import jsSHANs from "jssha";
import md5Ns from "md5";
import XXHNs from "xxhashjs";
import { crc32, crc16ccitt, crc8, crc24, crc16modbus, crc32mpeg2 } from "crc";
import * as ADLER32Ns from "adler-32";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const jsSHA: any = (jsSHANs as any).default ?? jsSHANs, md5: any = (md5Ns as any).default ?? md5Ns, XXH: any = (XXHNs as any).default ?? XXHNs, ADLER32: any = (ADLER32Ns as any).str ? ADLER32Ns : (ADLER32Ns as any).default;
function msg(): string { let s = ""; const n = 1 + rnd(120); for (let i = 0; i < n; i++) s += word() + (rnd(9) == 0 ? " é中 " : " "); return s; }
let h = 220, agree = 0, total = 0;
for (let i = 0; i < 1500; i++) {
  const m = msg(), key = word() + i, bytes = new TextEncoder().encode(m);
  const s256 = new jsSHA("SHA-256", "TEXT", { encoding: "UTF8" }); s256.update(m.slice(0, 10)); s256.update(m.slice(10)); const a = s256.getHash("HEX"), b = new jsSHA("SHA-256", "TEXT", { encoding: "UTF8" }).update(m).getHash("HEX"); total++; if (a === b) agree++;
  const s1 = new jsSHA("SHA-1", "TEXT", { encoding: "UTF8" }); s1.update(m); const c = s1.getHash("B64"), d = new jsSHA("SHA-1", "TEXT", { encoding: "UTF8" }).update(m.slice(0, 5)).update(m.slice(5)).getHash("B64"); total++; if (c === d) agree++;
  const s512 = new jsSHA("SHA-512", "UINT8ARRAY"); s512.update(bytes); const e = s512.getHash("HEX"), f = new jsSHA("SHA-512", "TEXT", { encoding: "UTF8" }).update(m).getHash("HEX"); total++; if (e === f) agree++;
  const hm = new jsSHA("SHA-384", "TEXT", { hmacKey: { value: key, format: "TEXT" } }); hm.update(m); const g = hm.getHash("HEX");
  let extra = ""; if (i % 5 == 0) { const s3 = new jsSHA("SHA3-256", "TEXT"); s3.update(m); const sk = new jsSHA("SHAKE128", "TEXT"); sk.update(m); const km = new jsSHA("KMAC128", "TEXT", { kmacKey: { value: key, format: "TEXT" }, customization: { value: "bench", format: "TEXT" } }); km.update(m); extra = s3.getHash("HEX") + sk.getHash("HEX", { outputLen: 96 }) + km.getHash("HEX", { outputLen: 64 }) + new jsSHA("SHA-224", "TEXT").update(m).getHash("HEX").slice(0, 16); }
  const x = md5(m) + md5(bytes, { encoding: "binary" }).slice(0, 8) + XXH.h32(m, 0xabcd).toString(16) + XXH.h64(m, i).toString(16) + XXH.h32(i).update(m.slice(0, 20)).update(m.slice(20)).digest().toString(36);
  const cr = crc32(m).toString(16) + crc16ccitt(m).toString(16) + crc8(m) + crc24(m).toString(16) + crc16modbus(bytes).toString(16) + crc32mpeg2(m).toString(16) + crc32(m.slice(5), crc32(m.slice(0, 5))).toString(16) + ADLER32.str(m) + ADLER32.buf(bytes, 1);
  h = hash(h, a.slice(0, 16) + c + e.slice(0, 16) + g.slice(0, 16) + extra + x + cr);
}
console.log("agree", agree, "of", total, "hash", h);
