// bencode: encode and decode generated nested dictionaries / lists / ints / byte strings (the torrent file format), round trip.
import bencode from "bencode";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function val(d: number): any { const r = rnd(d > 2 ? 3 : 6); if (r == 0) return rnd(1000000) - 500000; if (r == 1) { let s = ""; const n = rnd(30); for (let i = 0; i < n; i++) s += String.fromCharCode(97 + rnd(26)); return s; } if (r == 2) return new Uint8Array(Array.from({ length: rnd(20) }, () => rnd(256))); if (r == 3 || r == 4) return Array.from({ length: rnd(6) }, () => val(d + 1)); const o: any = {}; for (let i = rnd(6); i > 0; i--) o["k" + rnd(50)] = val(d + 1); return o; }
let h = 7, acc = 0, ok = 0;
for (let i = 0; i < 30000; i++) {
  const v = val(0), enc = bencode.encode(v); acc += enc.length;
  const dec = bencode.decode(enc); const enc2 = bencode.encode(dec);
  if (Buffer.compare(enc, enc2) == 0) ok++;
  h = hash(h, Buffer.from(enc).toString("latin1")); acc += bencode.encodingLength(v);
}
const buf = bencode.encode({ info: { name: "x", length: 5, pieces: new Uint8Array([1, 2, 3]) }, list: [1, "a", [2]] });
console.log("acc", acc, "ok", ok, "hash", h, Buffer.from(buf).toString("hex"));
