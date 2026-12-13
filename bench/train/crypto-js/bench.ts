// crypto-js: hash generated messages (MD5, SHA-1, SHA-256, SHA-512, SHA-3, RIPEMD-160), HMAC and PBKDF2, AES in CBC / CTR
// with explicit keys and IVs (encrypt and decrypt), TripleDES and RC4, and the Hex / Base64 / UTF-8 / Latin-1 encoders.
import CryptoJS from "crypto-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function msg(): string { let s = ""; const n = 5 + rnd(120); for (let i = 0; i < n; i++) s += word() + (rnd(7) == 0 ? " é中😀 " : " "); return s; }
function wa(n: number): any { const w: number[] = []; for (let i = 0; i < n; i += 4) w.push((rnd(65536) << 16 | rnd(65536)) | 0); return CryptoJS.lib.WordArray.create(w, n); }
let h = 84, bytes = 0, ok = 0;
for (let i = 0; i < 700; i++) {
  const m = msg();
  h = hash(h, CryptoJS.MD5(m).toString() + CryptoJS.SHA1(m).toString(CryptoJS.enc.Base64) + CryptoJS.SHA256(m).toString() + CryptoJS.SHA512(m).toString(CryptoJS.enc.Hex).slice(0, 40) + CryptoJS.SHA3(m, { outputLength: 256 }).toString() + CryptoJS.RIPEMD160(m).toString());
  h = hash(h, CryptoJS.HmacSHA256(m, "key" + i).toString() + CryptoJS.HmacSHA1(m, wa(20)).toString() + CryptoJS.HmacMD5(m, word()).toString(CryptoJS.enc.Base64));
  const key = wa(i % 2 == 0 ? 32 : 16), iv = wa(16);
  const ct = CryptoJS.AES.encrypt(m, key, { iv, mode: i % 3 == 0 ? CryptoJS.mode.CTR : CryptoJS.mode.CBC, padding: i % 3 == 0 ? CryptoJS.pad.NoPadding : CryptoJS.pad.Pkcs7 });
  const b64 = ct.ciphertext.toString(CryptoJS.enc.Base64); bytes += b64.length; h = hash(h, b64);
  const pt = CryptoJS.AES.decrypt(CryptoJS.lib.CipherParams.create({ ciphertext: CryptoJS.enc.Base64.parse(b64) }), key, { iv, mode: i % 3 == 0 ? CryptoJS.mode.CTR : CryptoJS.mode.CBC, padding: i % 3 == 0 ? CryptoJS.pad.NoPadding : CryptoJS.pad.Pkcs7 });
  if (pt.toString(CryptoJS.enc.Utf8) === m) ok++;
  if (i % 5 == 0) { const k3 = wa(24), iv8 = wa(8), d = CryptoJS.TripleDES.encrypt(m, k3, { iv: iv8 }); if (CryptoJS.TripleDES.decrypt(d, k3, { iv: iv8 }).toString(CryptoJS.enc.Utf8) === m) ok++; h = hash(h, d.ciphertext.toString() + CryptoJS.RC4.encrypt(m, wa(16)).ciphertext.toString(CryptoJS.enc.Base64)); }
  if (i % 50 == 0) h = hash(h, CryptoJS.PBKDF2(m.slice(0, 20), wa(16), { keySize: 8, iterations: 60, hasher: CryptoJS.algo.SHA256 }).toString());
  const u8 = CryptoJS.enc.Utf8.parse(m); h = hash(h, CryptoJS.enc.Latin1.stringify(CryptoJS.enc.Hex.parse(u8.toString().slice(0, 64))) + CryptoJS.enc.Base64url.stringify(u8).length + u8.clone().concat(iv).sigBytes);
}
const inc = CryptoJS.algo.SHA256.create(); for (let i = 0; i < 3000; i++) inc.update(word() + i); 
console.log("bytes", bytes, "ok", ok, "hash", h, inc.finalize().toString());
