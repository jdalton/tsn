// google-protobuf: the wire format by hand with BinaryWriter / BinaryReader (varints, zigzag, fixed, doubles, strings, bytes, nested messages, packed fields), encode / decode / compare.
import jspb from "google-protobuf";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const { BinaryWriter, BinaryReader } = jspb as any;
function writeMsg(w: any, d: number): any { const rec: any = { i: rnd(1 << 30) - (1 << 29), s: "name" + rnd(1000) + "é", d: rnd(100000) / 7, sub: [] as any[], bytes: Array.from({ length: rnd(8) }, () => rnd(256)), packed: Array.from({ length: rnd(10) }, () => rnd(100000)) };
  w.writeInt32(1, rec.i); w.writeString(2, rec.s); w.writeDouble(3, rec.d); w.writeBytes(4, new Uint8Array(rec.bytes)); w.writePackedFixed32(5, rec.packed); w.writeSint64(7, rnd(1 << 20) - 500000); w.writeFixed32(8, rnd(1 << 30)); w.writeBool(9, rnd(2) == 0); w.writeFloat(10, rnd(1000) / 4);
  if (d < 2) for (let k = rnd(3); k > 0; k--) { const sw = new BinaryWriter(); rec.sub.push(writeMsg(sw, d + 1)); w.writeBytes(6, sw.getResultBuffer()); } return rec; }
function readMsg(buf: Uint8Array, out: string[]): void { const r = new BinaryReader(buf); while (r.nextField()) { if (r.isEndGroup()) break; switch (r.getFieldNumber()) { case 1: out.push("i" + r.readInt32()); break; case 2: out.push("s" + r.readString()); break; case 3: out.push("d" + r.readDouble()); break; case 4: out.push("b" + Array.from(r.readBytes() as Uint8Array).join(".")); break; case 5: out.push("p" + r.readPackedFixed32().join(".")); break; case 6: out.push("["); readMsg(r.readBytes(), out); out.push("]"); break; case 7: out.push("z" + r.readSint64()); break; case 8: out.push("f" + r.readFixed32()); break; case 9: out.push("B" + r.readBool()); break; case 10: out.push("F" + r.readFloat()); break; default: r.skipField(); } } }
let h = 1, acc = 0, nodes = 0;
for (let i = 0; i < 25000; i++) { const w = new BinaryWriter(); writeMsg(w, 0); const buf: Uint8Array = w.getResultBuffer(); acc += buf.length; const out: string[] = []; readMsg(buf, out); nodes += out.length; h = hash(h, out.join(",")); }
console.log("acc", acc, "nodes", nodes, "hash", h);
