// DataView: reads and writes of various widths, big-endian (default) and little-endian.
const buf = new ArrayBuffer(24);
const dv = new DataView(buf);
const bytes = new Uint8Array(buf);
function show(): string {
  let s = "";
  for (const b of bytes) s += b.toString(16).padStart(2, "0");
  return s;
}
dv.setUint8(0, 0x12);
dv.setInt8(1, -2);
dv.setUint16(2, 0x1234);
dv.setUint16(4, 0x1234, true);
dv.setInt16(6, -2);
dv.setUint32(8, 0xdeadbeef);
dv.setUint32(12, 0xdeadbeef, true);
dv.setInt32(16, -3, false);
dv.setFloat32(20, 0.15625);
console.log(show());
console.log(dv.getUint8(0), dv.getInt8(1), dv.getUint8(1), dv.getUint16(2), dv.getUint16(2, true), dv.getUint16(4), dv.getUint16(4, true));
console.log(dv.getInt16(6), dv.getUint16(6), dv.getUint32(8).toString(16), dv.getUint32(8, true).toString(16), dv.getInt32(8), dv.getInt32(12, true));
console.log(dv.getInt32(16), dv.getUint32(16), dv.getFloat32(20), dv.getFloat32(20, true) === 0.15625);
dv.setFloat64(0, 1 / 3);
dv.setFloat64(8, 1 / 3, true);
console.log(show(), dv.getFloat64(0) === 1 / 3, dv.getFloat64(8, true) === 1 / 3, dv.getFloat64(8) === 1 / 3);
// Conversion on write is the same as typed arrays.
dv.setUint8(0, 257);
dv.setInt8(1, 200);
dv.setUint16(2, -1);
dv.setInt16(4, 70000);
dv.setUint32(8, -1);
dv.setInt32(12, 2 ** 31);
dv.setUint8(16, 1.9);
dv.setUint8(17, NaN);
console.log(dv.getUint8(0), dv.getInt8(1), dv.getUint16(2), dv.getInt16(4), dv.getUint32(8), dv.getInt32(12), dv.getUint8(16), dv.getUint8(17));
// The third argument can be a variable.
for (const little of [true, false]) {
  dv.setUint16(0, 0xabcd, little);
  console.log(little, bytes[0].toString(16), bytes[1].toString(16), dv.getUint16(0, little).toString(16), dv.getUint16(0, !little).toString(16));
}
// A DataView with offset and length.
const part = new DataView(buf, 4, 8);
part.setUint32(0, 0x01020304);
console.log(part.byteOffset, part.byteLength, bytes[4], bytes[7], part.buffer === buf);
function attempt(label: string, f: () => number): void {
  try {
    console.log(label, f());
  } catch (e) {
    console.log(label, e instanceof RangeError, (e as Error).message);
  }
}
attempt("get past end", () => part.getUint8(8));
attempt("get32 at 5", () => part.getUint32(5));
attempt("get32 at 4", () => part.getUint32(4));
attempt("negative", () => part.getUint8(-1));
attempt("set past end", () => { part.setUint16(7, 1); return 0; });
attempt("offset too big", () => new DataView(buf, 25).byteLength);
attempt("offset at end", () => new DataView(buf, 24).byteLength);
attempt("length too big", () => new DataView(buf, 20, 5).byteLength);
attempt("fraction", () => part.getUint8(1.9));
