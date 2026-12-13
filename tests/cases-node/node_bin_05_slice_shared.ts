// Buffer's slice is shared (unlike Uint8Array's slice); subarray is too; the result is still a Buffer
const b = Buffer.from("hello world");
const s = b.slice(0, 5);
const t = b.subarray(6);
s[0] = 0x48;
t[0] = 0x57;
console.log(b.toString(), s.toString(), t.toString(), s instanceof Buffer, t instanceof Buffer, Buffer.isBuffer(s));
console.log(s.length, t.length, s.buffer === b.buffer, t.buffer === b.buffer);
// Various ways to write start/end
console.log(b.slice().length, b.slice(3).toString(), b.slice(-5).toString(), b.slice(-5, -2).toString(), b.slice(3, 1).length, b.slice(-100, 100).length, b.slice(1.9, 3.9).toString(), b.slice(100).length);
console.log(b.subarray().length, b.subarray(3).toString(), b.subarray(-5).toString(), b.subarray(-5, -2).toString(), b.subarray(3, 1).length);
// When treated as a Uint8Array by type, slice is still Buffer's (shared)
const asU8: Uint8Array = b;
const shared = asU8.slice(0, 2);
shared[1] = 0x45;
console.log(b.toString(), shared instanceof Buffer, shared.length);
// A real Uint8Array's slice is a copy
const plain = new Uint8Array(b);
const copied = plain.slice(0, 2);
copied[0] = 0;
console.log(plain[0], copied[0], copied instanceof Buffer, plain instanceof Buffer);
// To get an independent copy: the effect of Buffer.from(buf) or Uint8Array.prototype.slice
const indep = Buffer.from(b.subarray(0, 5));
indep[0] = 0x58;
console.log(b.toString("utf8", 0, 5), indep.toString());
// Build other views over the same memory (offsets must use byteOffset)
const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
const u8 = new Uint8Array(b.buffer, b.byteOffset + 6, 5);
dv.setUint8(0, 0x68);
u8[0] = 0x77;
console.log(b.toString(), u8.length, dv.byteLength, dv.getUint8(1) === b[1]);
const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
console.log(ab.byteLength, new Uint8Array(ab)[0], Buffer.from(ab).toString() === b.toString());
// Slice of a slice
const inner = b.slice(2, 9).slice(1, 4);
inner.fill(0x2e);
console.log(b.toString(), inner.length);
// The result of map / filter is also a Buffer
const up = b.map((c) => (c >= 97 && c <= 122 ? c - 32 : c));
console.log(up.toString(), up instanceof Buffer, b.filter((c) => c !== 0x2e).toString());
