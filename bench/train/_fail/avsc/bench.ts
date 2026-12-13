// FAILS on v2: run: "EvalError: code generation from strings (Function / new Function) not supported yet" (avsc/lib/types.js:732, at load).
// avsc + flatbuffers: Avro schemas (records, unions, enums, arrays, maps, logical-free types) encoding and decoding
// generated records with schema resolution; and FlatBuffers built and read back through the Builder / ByteBuffer API.
import avroNs from "avsc";
import * as flatbuffers from "flatbuffers";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const avro: any = (avroNs as any).Type ? avroNs : (avroNs as any).default;
const type = avro.Type.forSchema({ type: "record", name: "Event", fields: [{ name: "id", type: "long" }, { name: "kind", type: { type: "enum", name: "Kind", symbols: ["A", "B", "C"] } }, { name: "name", type: "string" }, { name: "score", type: ["null", "double"], default: null }, { name: "tags", type: { type: "array", items: "string" } }, { name: "attrs", type: { type: "map", values: ["int", "string", "boolean"] } }, { name: "pos", type: { type: "record", name: "Pos", fields: [{ name: "x", type: "float" }, { name: "y", type: "float" }] } }, { name: "raw", type: "bytes" }, { name: "fix", type: { type: "fixed", name: "F4", size: 4 } }] });
const v2 = avro.Type.forSchema({ type: "record", name: "Event", fields: [{ name: "id", type: "long" }, { name: "name", type: "string" }, { name: "score", type: ["null", "double"], default: null }, { name: "added", type: "int", default: 7 }, { name: "tags", type: { type: "array", items: "string" } }] }), resolver = v2.createResolver(type);
function ev(i: number): any { return { id: i * 1000003, kind: "ABC"[rnd(3)], name: word() + " " + word(), score: rnd(3) ? rnd(1e6) / 7 : null, tags: Array.from({ length: rnd(5) }, () => word()), attrs: { [word()]: rnd(99), [word() + "2"]: word(), flag: rnd(2) == 0 }, pos: { x: rnd(1000) / 8, y: -rnd(1000) / 16 }, raw: Buffer.from(word()), fix: Buffer.from([1, 2, 3, i & 255]) }; }
const sum = (u: Uint8Array) => { let s = 0; for (let i = 0; i < u.length; i++) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
let h = 253, bytes = 0;
for (let i = 0; i < 26000; i++) {
  const e = ev(i), buf = type.toBuffer(e), back = type.fromBuffer(buf), old = v2.fromBuffer(buf, resolver); bytes += buf.length;
  let s = buf.length + ":" + sum(buf) + ":" + back.name + ":" + back.tags.length + ":" + (back.score === null ? "n" : back.score.toFixed(3)) + ":" + back.pos.x + ":" + old.added + ":" + old.name.length + ":" + type.isValid(e) + type.isValid({ ...e, kind: "Z" });
  if (i % 16 == 0) { s += ":" + type.toString(back).length + ":" + type.compare(e, ev(i + 1)) + ":" + type.clone(e, { wrapUnions: false }).tags.length + ":" + JSON.stringify(type.schema()).length + ":" + avro.Type.forValue({ a: 1, b: [word()], c: { d: true } }).fields.length; const errs: string[] = []; type.isValid({ ...e, id: "x", pos: { x: "a" } }, { errorHook: (p: string[]) => { errs.push(p.join(".")); } }); s += ":" + errs.join(","); }
  if (i % 4 == 0) { const b = new flatbuffers.Builder(64), name = b.createString(e.name), tagOffs = e.tags.map((t: string) => b.createString(t)); b.startVector(4, tagOffs.length, 4); for (let k = tagOffs.length - 1; k >= 0; k--) b.addOffset(tagOffs[k]); const tv = b.endVector(); b.startVector(1, 8, 1); for (let k = 7; k >= 0; k--) b.addInt8((i + k) & 127); const bv = b.endVector();
    b.startObject(5); b.addFieldInt32(0, i, 0); b.addFieldOffset(1, name, 0); b.addFieldFloat64(2, e.pos.x, 0); b.addFieldOffset(3, tv, 0); b.addFieldOffset(4, bv, 0); const root = b.endObject(); b.finish(root); const out = b.asUint8Array(); bytes += out.length;
    const bb = new flatbuffers.ByteBuffer(out), pos = bb.readInt32(bb.position()) + bb.position(), fld = (n: number) => bb.__offset(pos, 4 + n * 2), o1 = fld(1), o3 = fld(3), tvec = bb.__vector(pos + o3), tlen = bb.__vector_len(pos + o3); let tags = ""; for (let k = 0; k < tlen; k++) tags += bb.__string(bb.__indirect(tvec + k * 4)) + ","; s += "#" + out.length + ":" + sum(out) + ":" + bb.readInt32(pos + fld(0)) + ":" + bb.__string(pos + o1) + ":" + bb.readFloat64(pos + fld(2)) + ":" + tags + ":" + bb.readInt8(bb.__vector(pos + fld(4)) + 3); }
  h = hash(h, s);
}
console.log("bytes", bytes, "hash", h);
