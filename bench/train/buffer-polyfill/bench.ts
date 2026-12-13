// buffer (the npm implementation of Node's Buffer on Uint8Array, with ieee754 and base64-js): allocation, typed reads
// and writes, string encodings, slicing, searching, comparison and concatenation over generated data.
import { Buffer as B } from "buffer/index.js";
import ieee754Ns from "ieee754";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const ieee: any = (ieee754Ns as any).read ? ieee754Ns : (ieee754Ns as any).default;
let h = 268, acc = 0;
for (let i = 0; i < 20000; i++) {
  const text = word() + " " + word() + (i % 5 == 0 ? " é中文😀 " : " ") + i, a = B.from(text, "utf8"), b = B.alloc(64, i & 255), c = B.allocUnsafe(48).fill(0);
  c.writeUInt32LE(rnd(2 ** 31) * 2, 0); c.writeInt16BE(-rnd(30000), 4); c.writeDoubleBE(rnd(1e9) / 7, 6); c.writeFloatLE(rnd(1000) / 3, 14); c.writeBigUInt64LE(BigInt(rnd(1e9)) * 1000003n, 18); c.writeIntBE(-rnd(8000000), 26, 3); c.writeUIntLE(rnd(2 ** 31), 29, 6); c.write(text.slice(0, 8), 36, "latin1"); ieee.write(c, i / 3, 44, true, 23, 4);
  let s = a.toString("hex").slice(0, 40) + "|" + a.toString("base64") + "|" + B.from(a.toString("base64"), "base64").toString("utf8").length + "|" + a.toString("utf16le").length + "|" + B.from(text, "utf16le").length + "|" + B.from(text, "latin1").toString("binary").length + "|" + B.byteLength(text) + "|" + a.toString("ascii", 0, 6);
  s += "|" + c.readUInt32LE(0) + ":" + c.readInt16BE(4) + ":" + c.readDoubleBE(6) + ":" + c.readFloatLE(14) + ":" + c.readBigUInt64LE(18) + ":" + c.readIntBE(26, 3) + ":" + c.readUIntLE(29, 6) + ":" + c.toString("latin1", 36, 44) + ":" + ieee.read(c, 44, true, 23, 4) + ":" + c.readUInt8(47);
  const cat = B.concat([a, b.subarray(0, 8), c.slice(0, 16)]), sw = B.from(c.subarray(0, 16)).swap32(), js = JSON.stringify(a.subarray(0, 4)); s += "|" + cat.length + ":" + cat.indexOf(" ") + ":" + cat.lastIndexOf(B.from([i & 255, i & 255])) + ":" + cat.includes(word()) + ":" + a.equals(B.from(text)) + ":" + B.compare(a, B.from(word())) + ":" + a.compare(cat, 0, a.length) + ":" + sw.toString("hex") + ":" + js + ":" + B.isBuffer(cat) + B.isEncoding("ucs2") + ":" + cat.readUInt16BE(cat.length - 2) + ":" + b.fill("ab", 4, 12).toString("latin1", 2, 14) + ":" + c.copy(b, 20, 0, 16) + ":" + b.toString("hex", 18, 30) + ":" + [...a.subarray(0, 3).entries()].join(";");
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
