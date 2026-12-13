// aes-js: AES-128/192/256 in CTR, CBC, CFB, OFB and ECB over generated blocks (encrypt, decrypt, compare), PKCS7 padding and
// the hex / UTF-8 helpers. (bcryptjs, first in the same workload, is 7.7x slower on v2 than on Node: bench/train/_slow/bcryptjs.)
import aesjs from "aes-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function bytes(n: number): Uint8Array { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = rnd(256); return b; }
function eq(a: Uint8Array, b: Uint8Array): boolean { if (a.length != b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] != b[i]) return false; return true; }
let h = 86, ok = 0, total = 0;
for (let i = 0; i < 5000; i++) {
  const key = bytes([16, 24, 32][i % 3]), iv = bytes(16), text = aesjs.utils.utf8.toBytes(word() + " é中 " + word() + " ".repeat(rnd(40))), data = aesjs.padding.pkcs7.pad(bytes(16 * (1 + rnd(60)) - 1 - rnd(15)));
  let enc: Uint8Array, dec: Uint8Array;
  switch (i % 5) {
    case 0: enc = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(5 + i)).encrypt(data); dec = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(5 + i)).decrypt(enc); break;
    case 1: enc = new aesjs.ModeOfOperation.cbc(key, iv).encrypt(data); dec = new aesjs.ModeOfOperation.cbc(key, iv).decrypt(enc); break;
    case 2: enc = new aesjs.ModeOfOperation.cfb(key, iv, 16).encrypt(data); dec = new aesjs.ModeOfOperation.cfb(key, iv, 16).decrypt(enc); break;
    case 3: enc = new aesjs.ModeOfOperation.ofb(key, iv).encrypt(data); dec = new aesjs.ModeOfOperation.ofb(key, iv).decrypt(enc); break;
    default: enc = new aesjs.ModeOfOperation.ecb(key).encrypt(data); dec = new aesjs.ModeOfOperation.ecb(key).decrypt(enc);
  }
  if (eq(dec, data)) ok++; total += enc.length;
  const t = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(iv)).encrypt(text);
  h = hash(h, aesjs.utils.hex.fromBytes(enc.subarray(0, 48)) + aesjs.utils.hex.fromBytes(t) + aesjs.utils.utf8.fromBytes(new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(iv)).decrypt(t)) + aesjs.padding.pkcs7.strip(dec).length);
}
console.log("ok", ok, "total", total, "hash", h);
