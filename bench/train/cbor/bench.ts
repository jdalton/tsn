// cbor: encode generated records (ints, floats, strings, byte strings, arrays, maps, tags, bigints) and decode them back;
// diagnostic notation for a few.
import cbor from "cbor";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function val(d: number): any {
  switch (rnd(d > 2 ? 6 : 10)) {
    case 0: return rnd(1 << 20) - (1 << 19);
    case 1: return rnd(1000) / 8;
    case 2: return word() + "-" + rnd(100);
    case 3: return rnd(2) == 0;
    case 4: return null;
    case 5: return Buffer.from([rnd(256), rnd(256), rnd(256)]);
    case 6: { const a = []; for (let i = 0; i < rnd(6); i++) a.push(val(d + 1)); return a; }
    case 7: { const o: any = {}; for (let i = 0; i < rnd(6); i++) o[word()] = val(d + 1); return o; }
    case 8: return BigInt(rnd(1000)) ** 5n;
    default: { const m = new Map(); for (let i = 0; i < rnd(4); i++) m.set(rnd(50), val(d + 1)); return m; }
  }
}
let h = 9, bytes = 0, same = 0;
for (let i = 0; i < 6000; i++) {
  const v = val(0); const enc = cbor.encode(v); bytes += enc.length;
  const dec = cbor.decodeFirstSync(enc); const re = cbor.encode(dec);
  if (Buffer.compare(enc, re) == 0) same++;
  h = hash(h, enc.toString("hex"));
  if (i % 600 == 0) console.log(enc.length, enc.toString("hex").slice(0, 60));
}
console.log("bytes", bytes, "same", same, "hash", h);
