// Conversions between Buffer, Uint8Array and the other typed arrays, ArrayBuffer, DataView, TextEncoder / TextDecoder:
// views share memory where Node's do, copies are copies; results printed so they are compared with Node byte for byte.
import { createHash } from "node:crypto";

const enc = new TextEncoder();
const dec = new TextDecoder();
const u8 = enc.encode("héllo wörld 😀 abc");
const viewBuf = Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength); // a view: shares memory with u8
const copyBuf = Buffer.from(u8); // a copy
u8[0] = 72;
console.log(viewBuf[0], copyBuf[0], viewBuf.toString("utf8"), dec.decode(copyBuf));

// Buffer -> Uint8Array view and copy
const b = Buffer.from("0123456789abcdef", "hex");
const asU8: Uint8Array = b;
const u8view = new Uint8Array(b.buffer, b.byteOffset, b.length);
const u8copy = new Uint8Array(b);
const u8from = Uint8Array.from(b);
b[1] = 255;
console.log(asU8[1], u8view[1], u8copy[1], u8from[1], u8copy.length, b.byteLength);

// wider views over a Buffer's memory
const ab = new ArrayBuffer(16);
const whole = Buffer.from(ab);
const f32 = new Float32Array(ab);
const u32 = new Uint32Array(ab, 4, 2);
const dv = new DataView(ab);
f32[0] = 1.5;
u32[0] = 0xdeadbeef;
dv.setUint16(12, 0x1234, true);
console.log(whole.toString("hex"), dv.getUint32(4, true).toString(16), f32[1]);

// Buffer.concat over Uint8Arrays and Buffers, subarray views, TextDecoder over a subarray
const parts: Uint8Array[] = [enc.encode("ab"), Buffer.from("cd"), new Uint8Array([101, 102])];
const cat = Buffer.concat(parts);
const sub = cat.subarray(1, 4);
sub[0] = 66;
console.log(cat.toString(), sub.toString(), dec.decode(cat.subarray(2)), cat.length);

// typed array -> Buffer via its buffer (e.g. Uint16Array data written out), and back
const u16 = new Uint16Array([1, 256, 65535]);
const raw = Buffer.from(u16.buffer, u16.byteOffset, u16.byteLength);
console.log(raw.toString("hex"), raw.readUInt16LE(2), new Uint16Array(raw.buffer, raw.byteOffset, raw.length / 2)[2]);

// hashing all of them gives the same digest as the Buffer copy
const h = (x: Uint8Array): string => createHash("sha256").update(x).digest("hex").slice(0, 16);
console.log(h(cat), h(new Uint8Array(cat)), h(Buffer.from(cat)), h(cat.subarray(0)));

// encodeInto into a Buffer
const target = Buffer.alloc(8);
const r = enc.encodeInto("añb😀", target);
console.log(r.read, r.written, target.toString("hex"));
