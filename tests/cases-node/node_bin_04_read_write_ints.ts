// readUInt8 / readUInt16LE / readInt32BE ... and the matching writes
const b = Buffer.from([0x01, 0x02, 0x03, 0x04, 0xff, 0xfe, 0xfd, 0xfc]);
console.log(b.readUInt8(0), b.readUInt8(4), b.readInt8(4), b.readUint8(7), b.readUInt8());
console.log(b.readUInt16LE(0), b.readUInt16BE(0), b.readInt16LE(4), b.readInt16BE(4), b.readUint16LE(6), b.readUInt16LE());
console.log(b.readUInt32LE(0), b.readUInt32BE(0), b.readInt32LE(4), b.readInt32BE(4), b.readUInt32LE(4), b.readUint32BE(4));
console.log(b.readFloatLE(0), b.readFloatBE(0), b.readDoubleLE(0), b.readDoubleBE(0));
const w = Buffer.alloc(16);
console.log(w.writeUInt8(255, 0), w.writeInt8(-2, 1), w.writeUInt16LE(0x1234, 2), w.writeUInt16BE(0x1234, 4), w.writeInt16LE(-2, 6), w.writeUInt32LE(0xdeadbeef, 8), w.writeInt32BE(-3, 12));
console.log(w.toString("hex"));
console.log(w.writeUInt8(7), w.writeUint16LE(0x0102), w[0], w[1]);
w.writeFloatLE(1.5, 0);
w.writeDoubleBE(-0.1, 8);
console.log(w.toString("hex"), w.readFloatLE(0), w.readDoubleBE(8));
// Decimals truncated; NaN written as 0
w.fill(0);
w.writeUInt8(1.9, 0);
w.writeUInt16LE(65534.9, 1);
w.writeUInt8(NaN, 3);
console.log(w.subarray(0, 4).join(","));
// Errors: offset out of range, not an integer; value out of range
function attempt(label: string, f: () => number): void {
  try {
    console.log(label, f());
  } catch (e) {
    const err = e as Error;
    console.log(label, err.name, "|", err.message, "|", e instanceof RangeError);
  }
}
const s = Buffer.from([1, 2, 3]);
attempt("read8 at 3", () => s.readUInt8(3));
attempt("read8 at -1", () => s.readUInt8(-1));
attempt("read16 at 2", () => s.readUInt16LE(2));
attempt("read16 at 1", () => s.readUInt16LE(1));
attempt("read32 at 0", () => s.readUInt32LE(0));
attempt("read8 at 1.5", () => s.readUInt8(1.5));
attempt("read8 at NaN", () => s.readUInt8(NaN));
attempt("read8 empty", () => Buffer.alloc(0).readUInt8(0));
attempt("write8 256", () => s.writeUInt8(256, 0));
attempt("write8 -1", () => s.writeUInt8(-1, 0));
attempt("writeInt8 128", () => s.writeInt8(128, 0));
attempt("writeInt8 -129", () => s.writeInt8(-129, 0));
attempt("write16 65536", () => s.writeUInt16BE(65536, 0));
attempt("writeInt16 -32769", () => s.writeInt16LE(-32769, 0));
attempt("write32 2^32", () => Buffer.alloc(4).writeUInt32LE(4294967296, 0));
attempt("writeInt32 2^31", () => Buffer.alloc(4).writeInt32LE(2147483648, 0));
attempt("write16 at 2", () => s.writeUInt16LE(1, 2));
attempt("write8 at 3", () => s.writeUInt8(1, 3));
attempt("write8 255.5", () => s.writeUInt8(255.5, 0));
attempt("write ok", () => s.writeUInt16LE(0xffff, 1));
console.log(s.join(","));
// String(e) carries Node's error code
try {
  s.readUInt8(9);
} catch (e) {
  console.log(String(e));
}
// Parse a little-endian record
const rec = Buffer.alloc(11);
rec.writeUInt16LE(0xcafe, 0);
rec.writeUInt32LE(123456, 2);
rec.writeInt32LE(-42, 6);
rec.writeUInt8(7, 10);
console.log(rec.readUInt16LE(0).toString(16), rec.readUInt32LE(2), rec.readInt32LE(6), rec.readUInt8(10), rec.toString("hex"));
