// msgpackr + cbor-x: encode generated nested records (numbers, strings, binary, maps, dates, bigints, shared structures) and
// decode them back, with record-structure extension on and off, checking round-trips.
import { Packr, pack, unpack } from "msgpackr";
import { Encoder, encode as cenc, decode as cdec } from "cbor-x";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function rec(i: number): any { return { id: i, name: word() + " " + word(), score: rnd(100000) / 100, neg: -rnd(70000), big: rnd(2) ? 2 ** 40 + i : i, ok: i % 3 == 0, none: null, tags: [word(), word(), word()].slice(0, rnd(4)), pos: { x: rnd(1000) / 7, y: -rnd(1000), z: [1, 2, 3] }, bin: new Uint8Array([i & 255, rnd(256), rnd(256), 7]), when: new Date(1600000000000 + i * 86400000), text: i % 9 == 0 ? (word() + " é ü 日本 ").repeat(1 + rnd(12)) : "", m: new Map<string, number>([[word(), i], ["k", rnd(9)]]), n: i % 5 == 0 ? BigInt(i) * 1000000007n : undefined }; }
const packr = new Packr({ structuredClone: false, useRecords: true, mapsAsObjects: false }), plain = new Packr({ useRecords: false, variableMapSize: true }), enc = new Encoder({ useRecords: true, mapsAsObjects: false }), cplain = new Encoder({ useRecords: false, tagUint8Array: false });
let h = 167, bytes = 0, ok = 0, total = 0;
const sum = (u: Uint8Array) => { let s = 0; for (let i = 0; i < u.length; i += 7) s = (s + u[i] * (i + 1)) | 0; return s; };
const key = (o: any) => o.id + o.name + o.score + o.neg + o.big + o.tags.join() + o.pos.x + o.bin[1] + o.when.getTime() + o.text.length + (o.m instanceof Map ? o.m.get("k") : o.m.k) + (o.n ?? "");
for (let round = 0; round < 60; round++) {
  const list: any[] = []; for (let i = 0; i < 150; i++) list.push(rec(round * 150 + i));
  const a = packr.pack(list), b = plain.pack(list), c = enc.encode(list), d = cplain.encode(list), e = pack({ list: list.slice(0, 10), round }), f = cenc(list.slice(0, 10));
  bytes += a.length + b.length + c.length + d.length + e.length + f.length; h = hash(h, sum(a) + ":" + sum(b) + ":" + sum(c) + ":" + sum(d) + ":" + sum(e) + ":" + sum(f));
  const ra = packr.unpack(a), rb = plain.unpack(b), rc = enc.decode(c), rd = cplain.decode(d), re = unpack(e), rf = cdec(f);
  for (let i = 0; i < list.length; i++) { total += 4; const k = key(list[i]); if (key(ra[i]) === k) ok++; if (key(rb[i]) === k) ok++; if (key(rc[i]) === k) ok++; if (key(rd[i]) === k) ok++; }
  h = hash(h, re.list.length + ":" + rf.length + ":" + key(re.list[3]) + ":" + key(rf[4]));
}
console.log("bytes", bytes, "ok", ok, "of", total, "hash", h);
