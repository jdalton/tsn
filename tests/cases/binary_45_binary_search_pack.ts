// Bitfield packing: squeezing several small integers into a 32-bit number, RGB565, IPv4 header checksum
function packRgb565(r: number, g: number, b: number): number {
  return ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
}
function unpackRgb565(v: number): number[] {
  return [((v >> 11) & 0x1f) << 3, ((v >> 5) & 0x3f) << 2, (v & 0x1f) << 3];
}
const pixels = new Uint16Array([packRgb565(255, 255, 255), packRgb565(255, 0, 0), packRgb565(0, 128, 0), packRgb565(10, 20, 30)]);
console.log([...pixels].map((p) => p.toString(16).padStart(4, "0")).join(" "));
for (const p of pixels) console.log(unpackRgb565(p).join(","));
// Date and time squeezed into 32 bits (FAT filesystem style)
function packTime(y: number, mo: number, d: number, h: number, mi: number, s: number): number {
  return (((y - 1980) << 25) | (mo << 21) | (d << 16) | (h << 11) | (mi << 5) | (s >> 1)) >>> 0;
}
function unpackTime(v: number): string {
  return `${(v >>> 25) + 1980}-${(v >>> 21) & 15}-${(v >>> 16) & 31} ${(v >>> 11) & 31}:${(v >>> 5) & 63}:${(v & 31) * 2}`;
}
const stamps = new Uint32Array([packTime(2026, 12, 3, 18, 37, 16), packTime(1980, 1, 1, 0, 0, 0), packTime(2107, 12, 31, 23, 59, 58)]);
console.log(stamps.join(" "), [...stamps].map(unpackTime).join(" | "));
// IPv4 header checksum: 16-bit one's complement sum
function ipChecksum(header: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i + 1 < header.length; i += 2) sum += (header[i] << 8) | header[i + 1];
  if (header.length % 2) sum += header[header.length - 1] << 8;
  while (sum >> 16) sum = (sum & 0xffff) + (sum >> 16);
  return ~sum & 0xffff;
}
const header = new Uint8Array([0x45, 0x00, 0x00, 0x73, 0x00, 0x00, 0x40, 0x00, 0x40, 0x11, 0x00, 0x00, 0xc0, 0xa8, 0x00, 0x01, 0xc0, 0xa8, 0x00, 0xc7]);
const sum = ipChecksum(header);
console.log(sum.toString(16));
header[10] = sum >> 8;
header[11] = sum & 0xff;
console.log(ipChecksum(header), ipChecksum(new Uint8Array([0xff])).toString(16), ipChecksum(new Uint8Array(0)).toString(16));
// Bit reader: reading a few bits at a time from a byte stream
class BitReader {
  private pos = 0;
  private data: Uint8Array;
  constructor(data: Uint8Array) {
    this.data = data;
  }
  read(bits: number): number {
    let v = 0;
    for (let i = 0; i < bits; i++) {
      const byte = this.data[this.pos >> 3];
      v = (v << 1) | ((byte >> (7 - (this.pos & 7))) & 1);
      this.pos++;
    }
    return v;
  }
  get bitsLeft(): number {
    return this.data.length * 8 - this.pos;
  }
}
const br = new BitReader(new Uint8Array([0b10110011, 0b01011100, 0xff]));
console.log(br.read(1), br.read(3), br.read(4), br.read(5), br.read(3), br.bitsLeft, br.read(8), br.bitsLeft);
// popcount and leading zeros
function popcount(data: Uint8Array): number {
  let n = 0;
  for (let b of data) for (; b; b &= b - 1) n++;
  return n;
}
console.log(popcount(new Uint8Array([0xff, 0x0f, 0x01, 0])), popcount(new Uint8Array(0)), Math.clz32(new Uint32Array([1 << 20])[0]));
