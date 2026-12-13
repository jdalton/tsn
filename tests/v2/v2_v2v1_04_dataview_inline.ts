// w-v2v1 (v1 read DataView words inline; TSN_V2_DVINL=0 off): DataView's integer reads (getInt8 .. getUint32) are a load at the call site when the
// offset is an index in range and littleEndian a boolean or undefined (rt/tsn2_bytes.h tsn2p_dv_get); every other case —
// an offset out of range, negative, fractional, a string, a truthy non-boolean littleEndian, a view at an offset into its
// buffer, a detached-length view, float reads — is the generic path, as in Node.
const buf = new ArrayBuffer(16);
const u8 = new Uint8Array(buf);
for (let i = 0; i < 16; i++) u8[i] = (i * 37 + 200) & 255;
const dv = new DataView(buf);
let acc = 0;
for (let r = 0; r < 3; r++) {
  for (let i = 0; i + 4 <= 16; i += 4) {
    acc = (acc + dv.getUint32(i, false)) >>> 0;
    acc = (acc ^ dv.getUint32(i, true)) >>> 0;
    acc = (acc + dv.getInt32(i)) | 0;
  }
}
console.log(acc);
const parts: (number | string)[] = [];
for (let i = 0; i + 2 <= 16; i += 3) {
  parts.push(dv.getInt8(i), dv.getUint8(i), dv.getInt16(i, true), dv.getUint16(i), dv.getUint16(i, false));
}
console.log(parts.join(","));
// a view at an offset, shorter than its buffer
const sub = new DataView(buf, 5, 6);
const subs: number[] = [];
for (let i = 0; i < 6; i++) subs.push(sub.getUint8(i));
for (let i = 0; i + 2 <= 6; i += 2) subs.push(sub.getInt16(i, true));
console.log(subs.join(","), sub.getUint32(2), sub.getUint32(2, true));
// littleEndian of other values: ToBoolean
const les: any[] = [1, 0, "", "x", null, {}, NaN];
console.log(les.map((le) => dv.getUint32(4, le)).join(","));
// offsets that are not an index in range
const offs: any[] = [13, 16, -1, 1.5, "4", "a", null, undefined, true, 2 ** 53];
for (const o of offs) {
  try {
    console.log(String(o), dv.getUint32(o));
  } catch (e: any) {
    console.log(String(o), e instanceof RangeError, e.name);
  }
}
console.log(dv.getFloat32(0).toFixed(3), dv.getFloat64(8, true));
