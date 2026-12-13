// js-md5 + js-sha3 + spark-md5 + hash.js: hash generated strings and byte arrays (MD5, SHA-3 / Keccak / SHAKE, incremental
// MD5 over chunks, SHA-1 / SHA-2 family, RIPEMD-160 and HMACs) and compare the implementations where they overlap.
import md5Pkg from "js-md5";
import sha3Pkg from "js-sha3";
import SparkMD5 from "spark-md5";
import hashjs from "hash.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const md5: any = (md5Pkg as any).md5 ?? md5Pkg, { sha3_256, sha3_512, keccak256, shake128, sha3_224, keccak512, cshake128, kmac128 }: any = sha3Pkg;
function msg(): string { let s = ""; const n = 1 + rnd(150); for (let i = 0; i < n; i++) s += word() + (rnd(7) == 0 ? " é中😀 " : " "); return s; }
function bytes(n: number): number[] { const b: number[] = []; for (let i = 0; i < n; i++) b.push(rnd(256)); return b; }
let h = 148, same = 0;
for (let i = 0; i < 1000; i++) {
  const m = msg(), b = bytes(rnd(300));
  const a1 = md5(m), a2 = SparkMD5.hash(m), a3 = hashjs.sha256().update(m).digest("hex"); if (a1 === a2) same++;
  const sp = new SparkMD5(); for (const part of m.split(" ")) if (part.length) sp.append(part + " "); if (sp.end() === a2) same++;
  const sab = new SparkMD5.ArrayBuffer(); sab.append(new Uint8Array(b).buffer); if (sab.end() === md5(b)) same++;
  h = hash(h, a1 + md5.base64(m) + md5.hmac("key" + i, m) + a3 + hashjs.sha1().update(b).digest("hex") + hashjs.sha512().update(m).digest("hex").slice(0, 40) + hashjs.sha384().update(b).digest("hex").slice(0, 24) + hashjs.ripemd160().update(m).digest("hex") + hashjs.sha224().update(m).digest("hex").slice(0, 16) + hashjs.hmac(hashjs.sha256 as any, "k" + i).update(m).digest("hex"));
  h = hash(h, sha3_256(m) + sha3_512(b).slice(0, 40) + keccak256(m) + shake128(m, 256) + sha3_224(b) + keccak512.create().update(m).update(b).hex().slice(0, 32) + cshake128(m, 128, "fn", "custom") + kmac128("key", m, 128, "c") + sha3_256.array(m).length + md5.array(b)[0]);
}
console.log("same", same, "hash", h, md5(""), sha3_256(""), hashjs.sha256().update("abc").digest("hex").slice(0, 16));
