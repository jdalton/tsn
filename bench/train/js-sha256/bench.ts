// js-sha256: SHA-256 / SHA-224 digests and HMACs of generated strings (ASCII, multi-byte) and byte arrays, one-shot and
// incremental, with hex / array / ArrayBuffer outputs; a hash chain and a small Merkle tree on top.
import { sha256, sha224 } from "js-sha256";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 51, acc = 0;
let chain = "genesis";
for (let i = 0; i < 60000; i++) chain = sha256(chain + i);
h = hash(h, chain);
for (let i = 0; i < 1800; i++) {
  const n = i % 20 == 0 ? 20000 + rnd(80000) : rnd(3000);
  const buf = new Uint8Array(n); for (let k = 0; k < n; k++) buf[k] = rnd(256);
  const one = sha256.hex(buf);
  const inc = sha256.create(); for (let p = 0; p < n; p += 1777) inc.update(buf.subarray(p, p + 1777));
  if (inc.hex() === one) acc++;
  let text = ""; const m = 5 + rnd(100); for (let k = 0; k < m; k++) text += word() + (rnd(4) == 0 ? " 中文é😀 " : " ");
  const arr = sha256.array(text), ab = new Uint8Array(sha256.arrayBuffer(text));
  acc += arr[0] + arr[31] + ab[7] + sha224.digest(text).length;
  const mac = sha256.hmac("key-" + (i % 17), text), mac2 = sha256.hmac.create(buf.subarray(0, 40)).update(text).update(buf).hex(), mac3 = sha224.hmac(word(), buf);
  h = hash(h, one.slice(0, 16) + sha224(text) + mac.slice(8, 24) + mac2.slice(0, 12) + mac3.slice(0, 8));
}
let level: string[] = []; for (let i = 0; i < 1024; i++) level.push(sha256("leaf" + i + word()));
while (level.length > 1) { const next: string[] = []; for (let i = 0; i < level.length; i += 2) next.push(sha256(level[i] + level[i + 1])); level = next; }
console.log("acc", acc, "root", level[0], "hash", h, sha256(""), sha224("abc"));
