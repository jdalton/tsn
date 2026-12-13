// Checksums: Adler-32, CRC-32 (using a Uint32Array lookup table), Fletcher-16, XOR.
function adler32(data: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of data) crc = CRC_TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function fletcher16(data: Uint8Array): number {
  let s1 = 0;
  let s2 = 0;
  for (const b of data) {
    s1 = (s1 + b) % 255;
    s2 = (s2 + s1) % 255;
  }
  return (s2 << 8) | s1;
}
function xorAll(data: Uint8Array): number {
  return data.reduce((x, b) => x ^ b, 0);
}
function hex(n: number, width: number): string {
  return n.toString(16).padStart(width, "0");
}
const enc = new TextEncoder();
for (const s of ["", "a", "abc", "Wikipedia", "The quick brown fox jumps over the lazy dog", "123456789"]) {
  const d = enc.encode(s);
  console.log(hex(adler32(d), 8), hex(crc32(d), 8), hex(fletcher16(d), 4), hex(xorAll(d), 2), s.length);
}
console.log(hex(CRC_TABLE[1], 8), hex(CRC_TABLE[255], 8), CRC_TABLE.length, CRC_TABLE.byteLength);
const big = new Uint8Array(10000);
for (let i = 0; i < big.length; i++) big[i] = (i * 31 + 7) & 0xff;
console.log(hex(adler32(big), 8), hex(crc32(big), 8), hex(crc32(big.subarray(100, 200)), 8));
// Computing in chunks equals computing at once (the stateful version).
function crc32Update(crc: number, data: Uint8Array): number {
  for (const b of data) crc = CRC_TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return crc >>> 0;
}
let state = 0xffffffff;
for (let off = 0; off < big.length; off += 777) state = crc32Update(state, big.subarray(off, off + 777));
console.log(hex((state ^ 0xffffffff) >>> 0, 8));
