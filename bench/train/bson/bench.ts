// bson: serialize generated documents (nested objects, arrays, strings, doubles, int32 / Long, Decimal128, ObjectId from fixed
// bytes, Binary, dates, regexps, booleans, null) to BSON bytes and deserialize them; EJSON canonical / relaxed round trips.
import { BSON, EJSON, ObjectId, Long, Decimal128, Binary, Int32, Double, Timestamp, UUID, MinKey, MaxKey, BSONRegExp } from "bson";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function hex(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += (rnd(256) + 256).toString(16).slice(1); return s; }
function val(d: number): any {
  switch (rnd(d > 2 ? 12 : 15)) {
    case 0: return rnd(100000) - 50000;
    case 1: return rnd(1000000) / 64;
    case 2: return word() + " é中😀 " + word();
    case 3: return rnd(2) == 0;
    case 4: return null;
    case 5: return new Date(Date.UTC(2000 + rnd(30), rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(60), rnd(1000)));
    case 6: return new ObjectId(hex(12));
    case 7: return Long.fromString(String(rnd(1e9)) + String(rnd(1e9))).mul(rnd(2) ? 1 : -1);
    case 8: return Decimal128.fromString(rnd(100000) + "." + rnd(1000) + "E" + (rnd(20) - 10));
    case 9: return new Binary(Uint8Array.from({ length: rnd(40) }, () => rnd(256)), rnd(2) ? 0 : 0x80);
    case 10: return new BSONRegExp("^" + word() + ".*$", "im");
    case 11: return [new Int32(rnd(99)), new Double(rnd(99) + 0.5), new Timestamp({ t: rnd(1e9), i: rnd(100) }), new UUID(hex(16)), rnd(9) ? new MinKey() : new MaxKey()][rnd(5)];
    case 12: { const a: any[] = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push(val(d + 1)); return a; }
    default: { const o: any = {}; const n = 1 + rnd(6); for (let i = 0; i < n; i++) o[word() + i] = val(d + 1); return o; }
  }
}
function doc(i: number): any { const o: any = { _id: new ObjectId(hex(12)), seq: i, big: Long.fromNumber(2 ** 40 + i) }; const n = 3 + rnd(8); for (let k = 0; k < n; k++) o[word() + "_" + k] = val(0); return o; }
let h = 101, bytes = 0, same = 0;
for (let i = 0; i < 4000; i++) {
  const d = doc(i), buf = BSON.serialize(d); bytes += buf.length;
  let x = 0; for (let k = 0; k < buf.length; k += 5) x = (Math.imul(x, 31) + buf[k]) | 0; h = hash(h, String(x));
  const back = BSON.deserialize(buf, { promoteValues: i % 2 == 0, promoteLongs: i % 3 == 0, useBigInt64: false, bsonRegExp: true }), again = BSON.serialize(back);
  if (i % 2 == 1 && i % 3 != 0 && again.length == buf.length) same++;
  if (BSON.calculateObjectSize(d) == buf.length) same++;
  if (i % 4 == 0) { const canon = EJSON.stringify(d, { relaxed: false }), rel = EJSON.stringify(d, { relaxed: true }); bytes += canon.length + rel.length; h = hash(h, canon); const p = EJSON.parse(canon, { relaxed: false }); if (EJSON.stringify(p, { relaxed: false }) === canon) same++; h = hash(h, String(BSON.serialize(EJSON.parse(rel) as any).length)); }
  h = hash(h, d._id.toHexString() + d.big.toString() + (back._id as ObjectId).equals(d._id) + ObjectId.isValid(word()));
}
console.log("bytes", bytes, "same", same, "hash", h, Long.fromString("9223372036854775807").add(1).toString(), Decimal128.fromString("1.50E+3").toString());
