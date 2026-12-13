// Several views sharing one buffer: a write by one is visible to the others.
const buf = new ArrayBuffer(8);
const bytes = new Uint8Array(buf);
const words = new Uint16Array(buf);
const dwords = new Uint32Array(buf);
const floats = new Float32Array(buf);
const whole = new Float64Array(buf);

dwords[0] = 0x04030201;
console.log(bytes.join(" "), words[0].toString(16), words[1].toString(16));
bytes[7] = 0xff;
console.log(dwords[1].toString(16), words[3].toString(16));
floats[0] = 1;
console.log(bytes[0], bytes[1], bytes[2], bytes[3], dwords[0].toString(16));
whole[0] = -2;
console.log(bytes.join(" "), dwords[1].toString(16), floats[1]);

// A view with an offset.
const tail = new Uint8Array(buf, 4);
const mid = new Uint16Array(buf, 2, 2);
tail[0] = 0xaa;
mid[0] = 0xbbcc;
console.log(bytes.join(" "), mid.byteOffset, mid.length, mid.byteLength, tail.byteOffset, tail.length);
console.log(mid.buffer === buf, tail.buffer === bytes.buffer, mid.buffer.byteLength);

// Signed and unsigned views over the same bytes.
const signed = new Int8Array(buf);
bytes[0] = 200;
console.log(signed[0], bytes[0]);
signed[1] = -1;
console.log(bytes[1], words[0]);

// Looking at a float's bit pattern.
function floatBits(x: number): string {
  const f = new Float32Array(1);
  const u = new Uint32Array(f.buffer);
  f[0] = x;
  return u[0].toString(16).padStart(8, "0");
}
console.log(floatBits(1), floatBits(-2), floatBits(0.1), floatBits(Infinity), floatBits(0));
// This machine is little-endian.
const probe = new Uint16Array([1]);
console.log(new Uint8Array(probe.buffer)[0] === 1 ? "little" : "big");
